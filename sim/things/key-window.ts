import { generateKeyPairSync, sign, type KeyObject } from 'node:crypto';
import { textOf } from '../../src/shared/both/bytes.js';
import { sumOf } from '../../src/shared/domain/sum.ts';

/** What a browser hands out when a key signed, and when one was made. */
export type Under = { key: string; proof: { authenticatorData: string; clientDataJSON: string; signature: string } };
export type Made = { id: string; public: string; authenticatorData: string; clientDataJSON: string; transports: string[] };
/** Keys are dear to make, so each is made once and stands ready for every invented house, under its name. Nobody outside a test ever trusts one. */
const made = new Map<string, Promise<CryptoKeyPair>>();
export function pairFor(name: string): Promise<CryptoKeyPair> {
  const pair = made.get(name) ?? make();
  made.set(name, pair);
  return pair;
}
/** The two halves as this thread works with them. The way of a browser goes over another thread, and on a busy computer whoever waits for that one stands still. */
const halves = new WeakMap<CryptoKeyPair, { privateKey: KeyObject; spki: Uint8Array; point: string }>();
const halvesOf = (pair: CryptoKeyPair) => { const both = halves.get(pair); if (!both) throw new Error('nobody made this key here'); return both; };
async function make(): Promise<CryptoKeyPair> {
  const [both, kind] = [generateKeyPairSync('ec', { namedCurve: 'P-256' }), { name: 'ECDSA', namedCurve: 'P-256' }];
  const pair = { privateKey: both.privateKey.toCryptoKey(kind, false, ['sign']), publicKey: both.publicKey.toCryptoKey(kind, true, ['verify']) } as CryptoKeyPair;
  const spki = new Uint8Array(both.publicKey.export({ type: 'spki', format: 'der' }));
  halves.set(pair, { privateKey: both.privateKey, spki, point: textOf(spki.subarray(-65)) });
  return pair;
}
/** ECDSA with SHA-256 as a browser gives it: r and s, 64 bytes. */
export const signedWith = (pair: CryptoKeyPair, what: Uint8Array) => new Uint8Array(sign('sha256', what, { key: halvesOf(pair).privateKey, dsaEncoding: 'ieee-p1363' }));
/** The public half, 65 bytes in base64url. */
export const publicOf = (pair: CryptoKeyPair) => halvesOf(pair).point;
type Held = { id: string; site: string; public: string; written: Uint8Array; pair: CryptoKeyPair };

const [PRESENT_AND_VERIFIED, CAN_BE_COPIED, IS_COPIED, HOLDS_KEY] = [1 | 4, 8, 16, 64];
/** The number by which Apple's keeper names itself. */
const KEEPERS = { Apple: 'fbfc3007154e4ecc8c0b6e020557d7bd', none: '0'.repeat(32) };
const POINT_AT = 27;
const text = (said: string) => new TextEncoder().encode(said);
const joined = (...parts: readonly (Uint8Array | readonly number[])[]) => Uint8Array.from(parts.flatMap((one) => [...one]));
const hex = (said: string) => Uint8Array.from(said.match(/../g) ?? [], (two) => Number.parseInt(two, 16));
const sum = (what: Uint8Array | string) => hex(sumOf(what));

/** A signature as a device writes it: two whole numbers in DER, each without noughts in front and never negative. */
function der(plain: Uint8Array): Uint8Array {
  const whole = (bytes: Uint8Array) => { const from = bytes.findIndex((one) => one !== 0); const cut = bytes.subarray(from); const own = (cut[0] ?? 0) > 127 ? joined([0], cut) : cut; return joined([2, own.length], own); };
  const both = joined(whole(plain.subarray(0, 32)), whole(plain.subarray(32)));
  return joined([48, both.length], both);
}

/** Where the keys of one person lie. Several devices can share one, as those of one account do. */
export type Ring = { name: string; keys: Held[]; keeper: keyof typeof KEEPERS };
/** Another name makes other keys. */
export const ring = (name: string, keeper: Ring['keeper'] = 'Apple'): Ring => ({ name, keys: [], keeper });

/** The window of a device that asks for a face or a finger, on this page. */
export function keyWindow(held: Ring, page: string) {
  const said = (type: string, challenge: Uint8Array) => text(JSON.stringify({ type, challenge: textOf(challenge), origin: page, crossOrigin: false }));
  const front = (site: string, marks: number, place = held) => joined(sum(site), [PRESENT_AND_VERIFIED | (place.keeper === 'none' ? 0 : CAN_BE_COPIED | IS_COPIED) | marks], [0, 0, 0, 0]);
  /** A browser takes the name in the address when a page gives it none. */
  const own = new URL(page).hostname;
  const opened = {
    /** Every window that opened, with what stood behind it. */
    asked: [] as { said: string; keys: readonly string[] }[],
    /** What this browser says of itself before anybody has touched anything. */
    can: 'yes' as 'yes' | 'no-lock' | 'none',
    canMake: async () => opened.can,
    /** The person closes the window. */
    refuses: false,
    /** The browser makes no key and finds none for the name in this address, for whole networks share it. */
    isShared: false,
    /** Safari opens it once for each touch. */
    isStrict: false,
    /** Somebody has touched the page, and no window has opened since. */
    isTouched: false,
    /** The person chooses this other place for the next key. */
    elsewhere: null as Ring | null,
    signWithFinger(what: string, around: { site: string; keys: readonly string[] }) { return opened.signs(what, sum(what), around); },
    makeKey(what: string, around: { site: string; name?: string; keys: readonly string[] }) { return opened.makes(what, sum(what), around); },
    /** What a real browser asks: it hands over only the sum of what is signed. */
    async signs(what: string, challenge: Uint8Array, { site = own, keys }: { site?: string | undefined; keys: readonly string[] }): Promise<{ signed?: Under; refused?: string }> {
      opened.asked.push({ said: what, keys });
      if (opened.isShared) throw new DOMException('the name is a public suffix', 'SecurityError');
      const key = held.keys.find((one) => one.site === site && (keys.length === 0 || keys.includes(one.id)));
      const isLate = opened.isStrict && !opened.isTouched;
      opened.isTouched = false;
      if (opened.refuses || !key || isLate) return { refused: 'not-given' };
      const [data, client] = [front(site, 0), said('webauthn.get', challenge)];
      const plain = signedWith(key.pair, joined(data, sum(client)));
      return { signed: { key: key.id, proof: { authenticatorData: textOf(data), clientDataJSON: textOf(client), signature: textOf(der(plain)) } } };
    },
    async makes(what: string, challenge: Uint8Array, { site = own, keys }: { site?: string | undefined; keys: readonly string[] }): Promise<{ made?: Made; refused?: string }> {
      opened.asked.push({ said: what, keys });
      if (opened.isShared) throw new DOMException('the name is a public suffix', 'SecurityError');
      if (opened.refuses) return { refused: 'not-given' };
      const place = opened.elsewhere ?? held;
      if (place.keys.some(({ id }) => keys.includes(id))) return { refused: 'already-here' };
      const pair = await pairFor(`key ${place.keys.length + 1} of ${place.name}`);
      const { spki } = halvesOf(pair);
      const point = spki.subarray(POINT_AT);
      const written = joined(hex('a5010203262001215820'), point.subarray(0, 32), hex('225820'), point.subarray(32));
      const id = sum(`key ${place.keys.length + 1} of ${place.name}`);
      const key: Held = { id: textOf(id), site, public: textOf(spki), written, pair };
      place.keys.push(key);
      const data = joined(front(site, HOLDS_KEY, place), hex(KEEPERS[place.keeper]), [0, id.length], id, written);
      return { made: { id: key.id, public: key.public, authenticatorData: textOf(data), clientDataJSON: textOf(said('webauthn.create', challenge)), transports: ['internal'] } };
    },
  };
  return opened;
}
export type KeyWindow = ReturnType<typeof keyWindow>;
