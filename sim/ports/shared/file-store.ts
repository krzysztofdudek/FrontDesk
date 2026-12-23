import type { FileStore } from '../../../src/shared/ports/file-store.ts';
import { makeDisk, type Disk } from '../../things/disk.ts';

/** `program` stands for the one that asks. */
export const invented = (disk: Disk = makeDisk(), folder = 'store', program: object = {}): FileStore => ({
  async hold(name) {
    const path = `${folder}/${name}.lock`;
    if (disk.isShut(folder)) return 'could not ask';
    if (!disk.held.has(path)) disk.held.set(path, program);
    return disk.held.get(path) === program ? 'held' : 'held by another';
  },
  async put(name, text) {
    const path = `${folder}/${name}`;
    const beside = await disk.change(path, () => { disk.files.set(`${path}.new`, text); }, () => { disk.files.set(`${path}.new`, text.slice(0, text.length / 2)); });
    return beside === 'written' ? disk.change(path, () => { disk.files.set(path, text); disk.files.delete(`${path}.new`); }) : beside;
  },
  async get(name) { const text = disk.files.get(`${folder}/${name}`); return disk.isBlind(`${folder}/${name}`) || disk.isShut(folder) ? 'could not ask' : text === undefined ? 'nothing there' : { text }; },
});
