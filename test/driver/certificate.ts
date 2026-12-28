import { generateKeyPairSync, sign } from 'node:crypto';

/** One value in the form that certificates are written in: its kind, its length and what it holds. */
function der(kind: number, ...parts: readonly Uint8Array[]): Buffer {
  const holds = Buffer.concat(parts);
  const { length } = holds;
  return Buffer.concat([Buffer.from(length < 128 ? [kind, length] : length < 256 ? [kind, 0x81, length] : [kind, 0x82, length >> 8, length & 255]), holds]);
}
const [LIST, SET, NUMBER, BITS, TEXT, HOUR, NAME] = [0x30, 0x31, 0x02, 0x03, 0x0c, 0x18, 0x06];
const hex = (text: string) => Buffer.from(text, 'hex');
/** How it is signed. A browser takes no Ed25519 in a certificate. */
const BY = { ed25519: { sum: null, named: der(LIST, der(NAME, hex('2b6570'))) }, p256: { sum: 'sha256', named: der(LIST, der(NAME, hex('2a8648ce3d040302'))) } };

/** A certificate for this computer, or for these names, that vouches for itself, with its key. Made for each run, so that no key lies in the repository. */
export function certificateOf(name: string, { names = [], by = 'ed25519' }: { names?: readonly string[]; by?: keyof typeof BY } = {}): { key: string; cert: string } {
  const { publicKey, privateKey } = by === 'p256' ? generateKeyPairSync('ec', { namedCurve: 'P-256' }) : generateKeyPairSync('ed25519');
  const { sum, named } = BY[by];
  const who = der(LIST, der(SET, der(LIST, der(NAME, hex('550403')), der(TEXT, Buffer.from(name)))));
  const holdsFor = der(LIST, ...['20200101000000Z', '20990101000000Z'].map((hour) => der(HOUR, Buffer.from(hour))));
  const thisComputer = der(LIST, der(NAME, hex('551d11')), der(0x04, der(LIST, ...names.length ? names.map((one) => der(0x82, Buffer.from(one))) : [der(0x87, Buffer.from([127, 0, 0, 1]))])));
  const mayVouch = der(LIST, der(NAME, hex('551d13')), der(0x04, der(LIST, der(0x01, hex('ff')))));
  const said = der(LIST, der(0xa0, der(NUMBER, hex('02'))), der(NUMBER, hex('01')), named, who, holdsFor, who, publicKey.export({ type: 'spki', format: 'der' }), der(0xa3, der(LIST, thisComputer, mayVouch)));
  const cert = der(LIST, said, named, der(BITS, hex('00'), sign(sum, said, privateKey)));
  return { key: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(), cert: `-----BEGIN CERTIFICATE-----\n${cert.toString('base64')}\n-----END CERTIFICATE-----\n` };
}
