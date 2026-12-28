import { textOf } from '../../shared/both/bytes.js';

/** Two halves of a key. The browser never gives the private one out, to this page neither. */
export const makePair = () => crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']);
/**
 * What such a key can do. One lives only in this open tab: the finger signs its public half (passkey.js), and after that it signs
 * ordinary answers. Another one stays in the memory of the browser, and signs what this device asks for.
 */
export async function keyFrom(pair) {
  return {
    public: textOf(await crypto.subtle.exportKey('raw', pair.publicKey)),
    signatureOf: async (said) => textOf(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, new TextEncoder().encode(said))),
  };
}
