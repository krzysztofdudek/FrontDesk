import { createCipheriv, createECDH, hkdfSync } from 'node:crypto';
import type { Device } from '../../domain/device.ts';

const [SALT, KEY, SIZE, TAG] = [16, 32, 4096, 16];
/** It stands behind the text and says that no other part follows. */
const LAST = Uint8Array.of(2);
/** The salt, the size, the length of the key and the key itself. */
const HEAD = SALT + 4 + 1 + 65;
/** No service takes more than one such part. */
export const LONGEST = SIZE - HEAD - LAST.length - TAG;

const part = (key: Uint8Array, salt: Uint8Array, info: Uint8Array | string, length: number) => Buffer.from(hkdfSync('sha256', key, salt, info, length));

/** The text, encrypted for this device alone (RFC 8291 and RFC 8188). `chance` gives as many random bytes as it is asked for: first the salt, then a key for this one text. */
export function seal(text: string, { keys }: Pick<Device, 'keys'>, chance: (count: number) => Uint8Array): Uint8Array {
  const [to, auth, salt, own] = [Buffer.from(keys.p256dh, 'base64url'), Buffer.from(keys.auth, 'base64url'), chance(SALT), createECDH('prime256v1')];
  own.setPrivateKey(chance(KEY));
  const from = own.getPublicKey();
  const secret = part(own.computeSecret(to), auth, Buffer.concat([Buffer.from('WebPush: info\0'), to, from]), 32);
  const cipher = createCipheriv('aes-128-gcm', part(secret, salt, 'Content-Encoding: aes128gcm\0', 16), part(secret, salt, 'Content-Encoding: nonce\0', 12));
  const size = Buffer.alloc(5);
  size.writeUInt32BE(SIZE);
  size[4] = from.length;
  return Buffer.concat([salt, size, from, cipher.update(text), cipher.update(LAST), cipher.final(), cipher.getAuthTag()]);
}
