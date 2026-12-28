import { join } from 'node:path';
import { bytesOf, dropFile, holdFile, isHeldFile, namesIn, replaceFile, roomAt, roomNear, textOf } from '../../../careful/files.ts';
import type { FileStore } from '../../ports/file-store.ts';

/** With `left` it makes no folder: writing into one that is not there fails, and nothing can be held there. */
export function folderStore(folder: string, folders: 'made' | 'left' = 'made'): FileStore {
  const held = new Set<string>();
  return {
    /** The hold is on a file beside, which stays there: the file itself is another one after each writing. */
    async hold(name) { try { if (held.has(name) || await holdFile(join(folder, `${name}.lock`), folders)) held.add(name); return held.has(name) ? 'held' : 'held by another'; } catch { return 'could not ask'; } },
    async isHeld(name) { try { return await isHeldFile(join(folder, `${name}.lock`)); } catch { return 'could not ask'; } },
    async put(name, what) { try { return await replaceFile(join(folder, name), what, folders); } catch { return 'could not ask'; } },
    async get(name) { try { const text = await textOf(join(folder, name)); return text === null ? 'nothing there' : { text }; } catch { return 'could not ask'; } },
    async bytes(name) { try { return await bytesOf(join(folder, name)) ?? 'nothing there'; } catch { return 'could not ask'; } },
    async names() { try { return await namesIn(folder); } catch { return 'could not ask'; } },
    async drop(name) { try { await dropFile(join(folder, name)); return 'gone'; } catch { return 'could not ask'; } },
    async room() { try { return await (folders === 'made' ? roomAt(folder) : roomNear(folder)); } catch { return 'could not ask'; } },
  };
}
