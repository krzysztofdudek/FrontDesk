import type { Journal } from '../../../src/shared/ports/journal.ts';
import { makeDisk, type Disk } from '../../things/disk.ts';

export function invented(disk: Disk = makeDisk(), path = 'journal.jsonl'): Journal {
  const text = () => disk.files.get(path) ?? '';
  const put = (now: string) => () => { disk.files.set(path, now); };
  /** A line that was cut is set aside before anything is written. */
  async function whole() {
    const end = text().lastIndexOf('\n') + 1;
    if (end === text().length) return;
    disk.files.set(`${path}.half`, `${disk.files.get(`${path}.half`) ?? ''}${text().slice(end)}\n`);
    disk.files.set(path, text().slice(0, end));
  }
  return {
    async add(line) { await whole(); return disk.change(path, put(`${text()}${line}\n`), put(`${text()}${line.slice(0, line.length / 2)}`)); },
    async lines() { if (disk.isBlind(path) || disk.isShut(path)) return 'could not ask'; return !disk.files.has(path) ? 'nothing there' : text().split('\n').slice(0, -1); },
    async keep(lines) {
      await whole();
      const all = lines.map((line) => `${line}\n`).join('');
      const beside = await disk.change(path, () => {});
      return beside === 'written' ? disk.change(path, put(all)) : beside;
    },
  };
}
