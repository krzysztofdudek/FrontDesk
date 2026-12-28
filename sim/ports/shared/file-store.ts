import type { FileStore } from '../../../src/shared/ports/file-store.ts';
import { makeDisk, type Disk } from '../../things/disk.ts';

/** The disk holds texts, so bytes lie there with one letter for each. */
const kept = (what: string | Uint8Array) => typeof what === 'string' ? what : Array.from(what, (one) => String.fromCharCode(one)).join('');

/** `program` stands for the one that asks. */
export const invented = (disk: Disk = makeDisk(), folder = 'store', program: object = {}): FileStore => ({
  async hold(name) {
    const path = `${folder}/${name}.lock`;
    if (disk.isShut(folder)) return 'could not ask';
    if (!disk.held.has(path)) disk.held.set(path, program);
    return disk.held.get(path) === program ? 'held' : 'held by another';
  },
  async isHeld(name) { return disk.isShut(folder) ? 'could not ask' : disk.held.has(`${folder}/${name}.lock`); },
  async put(name, what) {
    const text = kept(what);
    const path = `${folder}/${name}`;
    const beside = await disk.change(path, () => { disk.files.set(`${path}.new`, text); }, () => { disk.files.set(`${path}.new`, text.slice(0, text.length / 2)); });
    return beside === 'written' ? disk.change(path, () => { disk.files.set(path, text); disk.files.delete(`${path}.new`); }) : beside;
  },
  async get(name) { const text = disk.files.get(`${folder}/${name}`); return disk.isBlind(`${folder}/${name}`) || disk.isShut(folder) ? 'could not ask' : text === undefined ? 'nothing there' : { text }; },
  async bytes(name) { const text = disk.files.get(`${folder}/${name}`); return disk.isBlind(`${folder}/${name}`) || disk.isShut(folder) ? 'could not ask' : text === undefined ? 'nothing there' : Uint8Array.from(text, (one) => one.charCodeAt(0)); },
  async names() { return disk.isBlind(folder) || disk.isShut(folder) ? 'could not ask' : [...disk.files.keys()].flatMap((path) => path.startsWith(`${folder}/`) ? [path.slice(folder.length + 1)] : []); },
  async drop(name) { return disk.drop(`${folder}/${name}`); },
  async room() { return disk.isShut(folder) ? 'could not ask' : disk.full ? 0 : disk.free; },
});
