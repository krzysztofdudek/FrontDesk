import { generateKeyPairSync, sign } from 'node:crypto';

/** One value in the form that certificates are written in: its kind, its length and what it holds. */
function der(kind: number, ...parts: readonly Uint8Array[]): Buffer {
  const holds = Buffer.concat(parts);
  const { length } = holds;
  return Buffer.concat([Buffer.from(length < 128 ? [kind, length] : length < 256 ? [kind, 0x81, length] : [kind, 0x82, length >> 8, length & 255]), holds]);
}
const [LIST, SET, NUMBER, BITS, TEXT, HOUR, NAME] = [0x30, 0x31, 0x02, 0x03, 0x0c, 0x18, 0x06];
const hex = (text: string) => Buffer.from(text, 'hex');
const ED25519 = der(LIST, der(NAME, hex('2b6570')));

/** A certificate for this computer that vouches for itself, with its key. Made for each run, so that no key lies in the repository. */
export function certificateOf(name: string): { key: string; cert: string } {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const who = der(LIST, der(SET, der(LIST, der(NAME, hex('550403')), der(TEXT, Buffer.from(name)))));
  const holdsFor = der(LIST, ...['20200101000000Z', '20990101000000Z'].map((hour) => der(HOUR, Buffer.from(hour))));
  const thisComputer = der(LIST, der(NAME, hex('551d11')), der(0x04, der(LIST, der(0x87, Buffer.from([127, 0, 0, 1])))));
  const mayVouch = der(LIST, der(NAME, hex('551d13')), der(0x04, der(LIST, der(0x01, hex('ff')))));
  const said = der(LIST, der(0xa0, der(NUMBER, hex('02'))), der(NUMBER, hex('01')), ED25519, who, holdsFor, who, publicKey.export({ type: 'spki', format: 'der' }), der(0xa3, der(LIST, thisComputer, mayVouch)));
  const cert = der(LIST, said, ED25519, der(BITS, hex('00'), sign(null, said, privateKey)));
  return { key: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(), cert: `-----BEGIN CERTIFICATE-----\n${cert.toString('base64')}\n-----END CERTIFICATE-----\n` };
}
