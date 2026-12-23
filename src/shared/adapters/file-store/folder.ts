import { join } from 'node:path';
import { holdFile, replaceFile, textOf } from '../../../careful/files.ts';
import type { FileStore } from '../../ports/file-store.ts';

export function folderStore(folder: string): FileStore {
  const held = new Set<string>();
  return {
    /** The hold is on a file beside, which stays there: the file itself is another one after each writing. */
    async hold(name) { try { if (held.has(name) || await holdFile(join(folder, `${name}.lock`))) held.add(name); return held.has(name) ? 'held' : 'held by another'; } catch { return 'could not ask'; } },
    async put(name, text) { try { return await replaceFile(join(folder, name), text); } catch { return 'could not ask'; } },
    async get(name) { try { const text = await textOf(join(folder, name)); return text === null ? 'nothing there' : { text }; } catch { return 'could not ask'; } },
  };
}
