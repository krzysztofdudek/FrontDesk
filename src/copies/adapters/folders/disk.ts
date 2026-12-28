import { join } from 'node:path';
import { bytesOf, dropFile, dropFolder, insideOf, namesIn, renameFolder, replaceFileInOne, roomIn, textOf } from '../../../careful/files.ts';
import type { Folders } from '../../ports/folders.ts';

export const foldersOnDisk = (root: string): Folders => ({
  async stands() { try { const all = await insideOf(root); return all === null ? 'nothing there' : all.length === 0 ? 'empty' : 'filled'; } catch { return 'could not ask'; } },
  async names() { try { const all = await insideOf(root); return all === null ? 'nothing there' : all.filter(({ isFolder }) => isFolder).map(({ name }) => name); } catch { return 'could not ask'; } },
  async room() { try { return await roomIn(root); } catch { return 'could not ask'; } },
  store: (folder) => ({
    async put(name, what) { try { return await replaceFileInOne(join(root, folder, name), what); } catch { return 'could not ask'; } },
    async get(name) { try { const text = await textOf(join(root, folder, name)); return text === null ? 'nothing there' : { text }; } catch { return 'could not ask'; } },
    async bytes(name) { try { return await bytesOf(join(root, folder, name)) ?? 'nothing there'; } catch { return 'could not ask'; } },
    async names() { try { return await namesIn(join(root, folder)); } catch { return 'could not ask'; } },
    async drop(name) { try { await dropFile(join(root, folder, name)); return 'gone'; } catch { return 'could not ask'; } },
  }),
  async rename(from, to) { try { return await renameFolder(join(root, from), join(root, to)); } catch { return 'could not ask'; } },
  async drop(name) { try { await dropFolder(join(root, name)); return 'gone'; } catch { return 'could not ask'; } },
});
