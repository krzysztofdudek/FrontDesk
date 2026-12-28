import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { TestContext } from 'node:test';
import { serverFor } from './page.ts';

type Heard = { text: string; lives: number; urgent: boolean; topic: string | null; from: { aud: string; exp: number; sub: string }; key: string };
const part = (key: Uint8Array, salt: Uint8Array, info: Uint8Array | string, length: number) => Buffer.from(hkdfSync('sha256', key, salt, info, length));

/** A device as a browser makes it. It reads what was encrypted for it by the words of RFC 8291, with nothing of the code that wrote it. */
export function newDevice() {
  const [own, auth] = [createECDH('prime256v1'), randomBytes(16)];
  own.generateKeys();
  return {
    keys: { p256dh: own.getPublicKey('base64url'), auth: auth.toString('base64url') },
    read(body: Buffer): string {
      const [salt, from] = [body.subarray(0, 16), body.subarray(21, 21 + (body[20] ?? 0))];
      const secret = part(own.computeSecret(from), auth, Buffer.concat([Buffer.from('WebPush: info\0'), own.getPublicKey(), from]), 32);
      const cipher = createDecipheriv('aes-128-gcm', part(secret, salt, 'Content-Encoding: aes128gcm\0', 16), part(secret, salt, 'Content-Encoding: nonce\0', 12));
      cipher.setAuthTag(body.subarray(-16));
      const all = Buffer.concat([cipher.update(body.subarray(21 + from.length, -16)), cipher.final()]);
      return all.subarray(0, all.lastIndexOf(2)).toString();
    },
  };
}
export type NewDevice = ReturnType<typeof newDevice>;

/** Who calls, when the signature holds. */
function callerIn(said: string) {
  const [, text = '', signature = '', key = ''] = /^vapid t=(.+)\.([\w-]+), k=([\w-]+)$/.exec(said) ?? [];
  const point = Buffer.from(key, 'base64url');
  const good = verify('sha256', Buffer.from(text), { key: createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: point.toString('base64url', 1, 33), y: point.toString('base64url', 33) } }), dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url'));
  return good ? { from: JSON.parse(Buffer.from(text.split('.')[1] ?? '', 'base64url').toString()) as Heard['from'], key } : null;
}
async function bodyOf(request: IncomingMessage) {
  const parts: Buffer[] = [];
  for await (const one of request) parts.push(one as Buffer);
  return Buffer.concat(parts);
}

/** A service on this computer that wakes one device, and is as strict as the strictest real one. `status` is what it answers to a good call. */
export async function pushServiceFor(t: TestContext, device: NewDevice, status = 201) {
  const heard: Heard[] = [];
  const { page, close } = await serverFor(t, async (request, response) => {
    const { headers, method } = request;
    const [body, caller, topic] = [await bodyOf(request), callerIn(headers.authorization ?? ''), headers['topic'] as string | undefined ?? null];
    const good = method === 'POST' && caller && headers['content-encoding'] === 'aes128gcm' && body.length <= 4096 && (topic === null || (/^[\w-]{4,32}$/.test(topic) && topic.length % 4 === 0));
    if (good) heard.push({ text: device.read(body), lives: Number(headers['ttl']), urgent: headers['urgency'] === 'high', topic, ...caller });
    response.writeHead(good ? status : 400).end();
  });
  return { endpoint: `${page}/device`, origin: page, heard, close };
}
