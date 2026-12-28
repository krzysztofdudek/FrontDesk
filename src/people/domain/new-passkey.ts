import { createHash, createPublicKey } from 'node:crypto';
import { done, refuse, type Result } from '../../shared/domain/result.ts';

/** What a device gave when it made a key: the public half as the browser hands it out, and the two texts of the device. All of it in base64url. */
export type MadeKey = { id: string; public: string; authenticatorData: string; clientDataJSON: string };
/** What the device was asked, as the bytes it got, and where: the name the key belongs to and the pages it may be used on. */
export type Asked = { challenge: Uint8Array; site: string; pages: readonly string[] };

const [PRESENT, VERIFIED, HOLDS_KEY] = [1, 4, 64];
/** Where the length of the id stands: behind the name, the marks, the counter and the kind of the device. */
const LENGTH = 53;
const raw = (text: string) => Buffer.from(text, 'base64url');
const sized = (bytes: Uint8Array) => Buffer.concat([bytes.length < 256 ? Buffer.of(0x58, bytes.length) : Buffer.of(0x59, bytes.length >> 8, bytes.length & 255), bytes]);

/** The public key as a device writes it down (RFC 9052), which has one spelling only, or null for a kind that nobody here can check. */
function asTheDeviceWrites(der: Uint8Array): Buffer | null {
  let key;
  /** It can be of a kind that has no such spelling. */
  try { key = createPublicKey({ key: Buffer.from(der), format: 'der', type: 'spki' }).export({ format: 'jwk' }); } catch (error) {
    if (error instanceof Error) return null;
    throw error;
  }
  const { kty, crv, x = '', y = '', n = '', e = '' } = key;
  if (kty === 'EC' && crv === 'P-256') return Buffer.concat([Buffer.from('a5010203262001', 'hex'), Buffer.of(0x21), sized(raw(x)), Buffer.of(0x22), sized(raw(y))]);
  if (kty === 'RSA' && raw(n).length >= 256) return Buffer.concat([Buffer.from('a401030339010020', 'hex'), sized(raw(n)), Buffer.from('2143', 'hex'), raw(e)]);
  return null;
}
function saidIn(text: string): { type?: unknown; challenge?: unknown; origin?: unknown; crossOrigin?: unknown } | null {
  try { return JSON.parse(raw(text).toString()); } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

/**
 * Whether this key was made on this page, for what was asked, with a finger or a face. Nobody vouches for it by that: it only
 * keeps out what could never sign an answer later. The browser hands the id and the public half out beside what the device said, and both have to be in there.
 */
export function checkMade(made: MadeKey, { challenge, site, pages }: Asked): Result<{ id: string; public: string }> {
  const [said, device, id] = [saidIn(made.clientDataJSON), raw(made.authenticatorData), raw(made.id)];
  if (!said) return refuse('unreadable');
  if (said.type !== 'webauthn.create') return refuse('wrong-kind');
  if (said.challenge !== Buffer.from(challenge).toString('base64url')) return refuse('other-text');
  const own = said.crossOrigin === undefined || said.crossOrigin === false;
  if (typeof said.origin !== 'string' || !pages.includes(said.origin) || !own) return refuse('wrong-page');
  if (!device.subarray(0, 32).equals(createHash('sha256').update(site).digest())) return refuse('wrong-site');
  const marks = device[32] ?? 0;
  if ((marks & PRESENT) === 0 || (marks & VERIFIED) === 0) return refuse('not-verified');
  if ((marks & HOLDS_KEY) === 0 || device.length < LENGTH + 2) return refuse('unreadable');
  const written = asTheDeviceWrites(raw(made.public));
  if (!written) return refuse('refused-algorithm');
  const from = LENGTH + 2 + device.readUInt16BE(LENGTH);
  if (id.length === 0 || !device.subarray(LENGTH + 2, from).equals(id) || !device.subarray(from, from + written.length).equals(written)) return refuse('mismatch');
  return done({ id: made.id, public: made.public });
}
