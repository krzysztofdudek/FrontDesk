import type { Folders } from '../../../src/copies/ports/folders.ts';
import { makeDisk, type Disk } from '../../things/disk.ts';
import { bytesIn, kept } from '../shared/file-store.ts';

/** The folders in `root` on an invented disk. Somebody has to make `root` there first. */
export function invented(disk: Disk = makeDisk(), root = 'copies'): Folders {
  const isClosed = (path: string) => disk.isShut(path) || disk.isBlind(path);
  const below = (folder: string) => [...new Set([...disk.files.keys(), ...disk.folders].filter((path) => path.startsWith(`${folder}/`)))];
  const isFolder = (path: string) => disk.folders.has(path) || below(path).length > 0;
  /** Everything of one folder at another place, or nowhere. */
  const moves = (from: string, to: string | null, all = [from, ...below(from)]) => {
    for (const path of all) {
      const text = disk.files.get(path);
      const goes = to === null ? null : `${to}${path.slice(from.length)}`;
      if (text !== undefined) { disk.files.delete(path); if (goes !== null) disk.files.set(goes, text); }
      if (disk.folders.delete(path) && goes !== null) disk.folders.add(goes);
    }
  };
  return {
    async stands() { return isClosed(root) ? 'could not ask' : !disk.isThere(root) ? 'nothing there' : below(root).length ? 'filled' : 'empty'; },
    async names() { return isClosed(root) ? 'could not ask' : !disk.isThere(root) ? 'nothing there' : [...new Set(below(root).map((path) => path.slice(root.length + 1).split('/')[0]!))].filter((name) => isFolder(`${root}/${name}`)); },
    async room() { return isClosed(root) || !disk.isThere(root) ? 'could not ask' : disk.full ? 0 : disk.free; },
    store(name) {
      const folder = `${root}/${name}`;
      const at = (file: string) => disk.isOut(root) ? undefined : disk.files.get(`${folder}/${file}`);
      const isClosedAt = (file: string) => isClosed(folder) || isClosed(`${folder}/${file}`);
      return {
        async put(file, what) {
          if (!disk.isThere(root)) return 'could not ask';
          const [path, text] = [`${folder}/${file}`, kept(what)];
          if (!disk.folders.has(folder)) { const made = await disk.change(folder, () => { disk.folders.add(folder); }); if (made !== 'written') return made; }
          const beside = await disk.change(path, () => { disk.files.set(`${path}.new`, text); }, () => { disk.files.set(`${path}.new`, text.slice(0, text.length / 2)); });
          if (beside !== 'written') return beside;
          return disk.isThere(root) ? disk.change(path, () => { disk.files.set(path, text); disk.files.delete(`${path}.new`); }) : 'could not ask';
        },
        async get(file) { const text = at(file); return isClosedAt(file) ? 'could not ask' : text === undefined ? 'nothing there' : { text }; },
        async bytes(file) { const text = at(file); return isClosedAt(file) ? 'could not ask' : text === undefined ? 'nothing there' : bytesIn(text); },
        async names() { return isClosed(folder) ? 'could not ask' : disk.isOut(root) ? [] : below(folder).map((path) => path.slice(folder.length + 1)); },
        async drop(file) { return disk.isOut(root) ? 'gone' : disk.drop(`${folder}/${file}`); },
      };
    },
    async rename(from, to) {
      if (!disk.isThere(root) || !isFolder(`${root}/${from}`)) return 'could not ask';
      if (isFolder(`${root}/${to}`) || disk.files.has(`${root}/${to}`)) return 'taken';
      const came = await disk.change(`${root}/${from}`, () => { moves(`${root}/${from}`, `${root}/${to}`); }, undefined, true);
      return came === 'written' ? 'renamed' : 'could not ask';
    },
    async drop(name) {
      const folder = `${root}/${name}`;
      if (disk.isOut(root)) return 'gone';
      const came = await disk.change(folder, () => { moves(folder, null); }, () => { const all = below(folder); moves(folder, null, all.slice(0, Math.ceil(all.length / 2))); }, true);
      return came === 'written' ? 'gone' : 'could not ask';
    },
  };
}
