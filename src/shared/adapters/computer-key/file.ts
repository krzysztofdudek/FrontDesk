import { createPrivateKey, createPublicKey, generateKeyPairSync, sign, type KeyObject } from 'node:crypto';
import { stat } from 'node:fs/promises';
import { replaceFile, textOf } from '../../../careful/files.ts';
import type { ComputerKey, OpenKey } from '../../ports/computer-key.ts';

/** Every right of anybody but the owner. Windows has no such rights. */
const OTHERS = 0o077;
const isMissing = (error: unknown) => (error as { code?: unknown } | null)?.code === 'ENOENT';

function keyFrom(text: string): KeyObject | null {
  try {
    const key = createPrivateKey(text);
    return key.asymmetricKeyType === 'ec' && key.asymmetricKeyDetails?.namedCurve === 'prime256v1' ? key : null;
  } catch (error) {
    if (String((error as { code?: unknown }).code).startsWith('ERR_')) return null;
    throw error;
  }
}
/** The point stands at the end of what the key exports. */
const pointOf = (key: KeyObject) => createPublicKey(key).export({ format: 'der', type: 'spki' }).subarray(-65).toString('base64url');
const opened = (key: KeyObject): OpenKey => ({ public: pointOf(key), vouch: async (text) => sign('sha256', Buffer.from(text), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url') });

export const keyFile = (path: string): ComputerKey => ({
  async open() {
    try {
      const { mode } = await stat(path);
      if (process.platform !== 'win32' && (mode & OTHERS) !== 0) return 'open to others';
      const text = await textOf(path);
      if (text === null) return 'nothing there';
      const key = keyFrom(text);
      return key ? opened(key) : 'no key';
    } catch (error) { return isMissing(error) ? 'nothing there' : 'could not ask'; }
  },
  async make() {
    try {
      if (await textOf(path) !== null) return 'there already';
      return await replaceFile(path, generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'pem', type: 'pkcs8' }) as string);
    } catch { return 'could not ask'; }
  },
});
