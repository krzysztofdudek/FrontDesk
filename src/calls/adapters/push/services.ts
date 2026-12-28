import { createECDH, createHash, createPrivateKey, sign } from 'node:crypto';
import { ask, type Limits } from '../../../careful/asks.ts';
import type { Chance } from '../../../shared/ports/chance.ts';
import type { Clock } from '../../../shared/ports/clock.ts';
import type { Push } from '../../ports/push.ts';
import { LONGEST, seal } from './seal.ts';

/** With this key the desk says who calls. Each device is subscribed to its public half, so with a new one every device has to subscribe again. */
export type CallKey = { public: string; private: string };
export function newCallKey(): CallKey {
  const made = createECDH('prime256v1');
  made.generateKeys();
  /** The private half comes shorter when it begins with a zero, and would then be read as no key. */
  return { public: made.getPublicKey('base64url'), private: Buffer.from(made.getPrivateKey('hex').padStart(64, '0'), 'hex').toString('base64url') };
}

const b64 = (of: string | Uint8Array) => Buffer.from(of).toString('base64url');
/** A service refuses more than a day. */
const GOOD_FOR = 12 * 3600;
/** Who calls (RFC 8292). `page` is the address of the page, by which a service can find whoever runs it. At an address without a certificate it finds nobody and may refuse the call, so that one is left out, as the RFC allows. */
function vouched(key: CallKey, endpoint: string, page: string, now: string): string {
  const point = Buffer.from(key.public, 'base64url');
  const said = [{ typ: 'JWT', alg: 'ES256' }, { aud: new URL(endpoint).origin, exp: Math.floor(Date.parse(now) / 1000) + GOOD_FOR, ...page.startsWith('https:') && { sub: page } }].map((one) => b64(JSON.stringify(one))).join('.');
  const own = createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', d: key.private, x: point.toString('base64url', 1, 33), y: point.toString('base64url', 33) } });
  return `vapid t=${said}.${b64(sign('sha256', Buffer.from(said), { key: own, dsaEncoding: 'ieee-p1363' }))}, k=${key.public}`;
}
/** Apple takes only a whole piece of base64 here and refuses five letters, which Google takes. */
const topicOf = (name: string) => createHash('sha256').update(name).digest('base64url').slice(0, 32);

const GONE = [404, 410];
/** The service has too much to do; it says nothing about this call. */
const LATER = [408, 429];

export const pushServices = ({ key, page, clock, chance, limits }: { key: CallKey; page: string; clock: Clock; chance: Chance; limits: Limits }): Push => ({
  async send(device, { text, lives, urgent, replaces }) {
    if (Buffer.byteLength(text) > LONGEST) return 'refused';
    try {
      const { status } = await ask(device.endpoint, {
        authorization: vouched(key, device.endpoint, page, clock.now()),
        'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream',
        ttl: `${lives}`, urgency: urgent ? 'high' : 'normal', ...(replaces === undefined ? {} : { topic: topicOf(replaces) }),
      }, limits, seal(text, device, (count) => Uint8Array.from({ length: count }, () => chance.below(256))));
      if (status >= 200 && status < 300) return 'sent';
      if (GONE.includes(status)) return 'gone';
      return status >= 400 && status < 500 && !LATER.includes(status) ? 'refused' : 'could not ask';
    } catch { return 'could not ask'; }
  },
});
