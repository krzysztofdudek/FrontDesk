import { bytesOf, textOf } from '../../shared/both/bytes.js';

const [TO_SIGN, TO_MAKE] = [60_000, 120_000];
const [ES256, RS256] = [-7, -257];
const known = (keys) => keys.map((id) => ({ type: 'public-key', id: bytesOf(id) }));
const challengeOf = (said) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(said));

/** "No" and "too late after the touch" are one word in every browser. Whoever calls knows whether it had to wait for something first. */
const WORDS = { NotAllowedError: 'not-given', InvalidStateError: 'already-here' };
async function asked(window) {
  if (!globalThis.PublicKeyCredential) return { refused: 'no-passkeys' };
  try { return { given: await window() }; } catch (error) {
    const refused = WORDS[error.name];
    if (!refused) throw error;
    return { refused };
  }
}

/** Whether a key can be made here: `yes`, `no-lock` where a phone or a tablet has none, or `none` where the browser knows no keys. A computer can always ask a phone or a USB key. */
export async function canMake() {
  const { PublicKeyCredential: knows } = globalThis;
  if (!knows) return 'none';
  if (!matchMedia('(pointer: coarse)').matches || !knows.isUserVerifyingPlatformAuthenticatorAvailable) return 'yes';
  return await knows.isUserVerifyingPlatformAuthenticatorAvailable() ? 'yes' : 'no-lock';
}

/**
 * Asks for the finger or the face over exactly this text. Safari does so only straight after a touch, so between the touch
 * and this nothing may be fetched: the text, the hour of the desk in it and the names of the keys are there before.
 * `borrowed`: another device answered for this one.
 */
export async function signWithFinger(said, { site, keys }) {
  const challenge = await challengeOf(said);
  const { given, refused } = await asked(() => navigator.credentials.get({ publicKey: { challenge, rpId: site, allowCredentials: known(keys), userVerification: 'required', timeout: TO_SIGN } }));
  if (refused) return { refused };
  const { authenticatorData, clientDataJSON, signature } = given.response;
  return { signed: { key: given.id, proof: { authenticatorData: textOf(authenticatorData), clientDataJSON: textOf(clientDataJSON), signature: textOf(signature) } }, borrowed: given.authenticatorAttachment === 'cross-platform' };
}

/**
 * Makes a key for this person. `keys` are those they have, so that a device which holds one says so and makes no second one. Each key
 * belongs to an invented account of its own: a second key of one account under the same name would push the first one out of the device
 * without a word, and that one may still be the only one that counts somewhere.
 */
export async function makeKey(said, { site, name, keys }) {
  const challenge = await challengeOf(said);
  const { given, refused } = await asked(() => navigator.credentials.create({ publicKey: {
    challenge, rp: { id: site, name: 'Front Desk' }, user: { id: crypto.getRandomValues(new Uint8Array(16)), name, displayName: name },
    pubKeyCredParams: [ES256, RS256].map((alg) => ({ type: 'public-key', alg })), excludeCredentials: known(keys),
    authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' }, attestation: 'none', timeout: TO_MAKE,
  } }));
  if (refused) return { refused };
  const { response } = given;
  return { made: { id: given.id, public: textOf(response.getPublicKey()), authenticatorData: textOf(response.getAuthenticatorData()), clientDataJSON: textOf(response.clientDataJSON), transports: response.getTransports() } };
}
