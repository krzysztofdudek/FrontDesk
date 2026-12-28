import { createPublicKey } from 'node:crypto';

/** What a browser gives out when a person lets it call them, as `PushSubscription.toJSON()` writes it: where to send, and with what to encrypt. */
export type Device = { endpoint: string; keys: { p256dh: string; auth: string } };

/** The services of the makers of the browsers. Apple gives every device a name below its own. */
const SERVICES = ['fcm.googleapis.com', 'updates.push.services.mozilla.com'];
const BELOW = '.push.apple.com';
const LONGEST = 1000;

const bytesOf = (text: unknown) => (typeof text === 'string' ? Buffer.from(text, 'base64url') : null);
function isPoint(text: unknown): boolean {
  const point = bytesOf(text);
  if (point?.length !== 65 || point[0] !== 4) return false;
  try {
    return createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: point.toString('base64url', 1, 33), y: point.toString('base64url', 33) } }).type === 'public';
  } catch (error) {
    if ((error as { code?: unknown }).code === 'ERR_CRYPTO_INVALID_JWK') return false;
    throw error;
  }
}
/** Whoever names a device says where this computer sends something. So it may only be a service that wakes phones, at its own door. */
function isAtService(endpoint: unknown): boolean {
  if (typeof endpoint !== 'string' || endpoint.length > LONGEST) return false;
  const at = URL.parse(endpoint);
  return at?.protocol === 'https:' && at.port === '' && at.username === '' && at.password === '' && (SERVICES.includes(at.hostname) || at.hostname.endsWith(BELOW));
}
export function isDevice(one: unknown): one is Device {
  const { endpoint, keys } = (one ?? {}) as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  return isAtService(endpoint) && isPoint(keys?.p256dh) && bytesOf(keys?.auth)?.length === 16;
}
