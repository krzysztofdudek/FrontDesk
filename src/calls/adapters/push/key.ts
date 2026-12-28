import type { FileStore } from '../../../shared/ports/file-store.ts';
import { newCallKey, type CallKey } from './services.ts';

const FILE = 'calls.json';
const isHalf = (one: unknown, letters: number): one is string => typeof one === 'string' && one.length === letters && /^[\w-]+$/.test(one);

/** The key with which this desk calls, made at the very first start. `none`: it is gone though it should be here. */
export async function callKeyIn(secrets: Pick<FileStore, 'get' | 'put'>, { makes }: { makes: boolean }): Promise<CallKey | 'none' | 'could not ask'> {
  const found = await secrets.get(FILE);
  if (found === 'could not ask') return found;
  if (found === 'nothing there') {
    if (!makes) return 'none';
    const key = newCallKey();
    return await secrets.put(FILE, JSON.stringify(key)) === 'written' ? key : 'could not ask';
  }
  try {
    const { public: whole, private: half } = JSON.parse(found.text);
    return isHalf(whole, 87) && isHalf(half, 43) ? { public: whole, private: half } : 'could not ask';
  } catch (error) { if (error instanceof SyntaxError || error instanceof TypeError) return 'could not ask'; throw error; }
}
