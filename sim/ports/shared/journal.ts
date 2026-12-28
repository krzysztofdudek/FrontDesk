import type { Journal } from '../../../src/shared/ports/journal.ts';
import { makeDisk, type Disk } from '../../things/disk.ts';

export function invented(disk: Disk = makeDisk(), path = 'journal.jsonl'): Journal {
  const text = () => disk.files.get(path) ?? '';
  const put = (now: string) => () => { disk.files.set(path, now); };
  /** What stood there when the last line ended whole. As long as nobody has touched it, nobody has to look at it again. */
  let sound = '';
  /** A line that was cut is set aside before anything is written. */
  async function whole() {
    if (text() === sound || text().endsWith('\n')) return;
    const end = text().lastIndexOf('\n') + 1;
    disk.files.set(`${path}.half`, `${disk.files.get(`${path}.half`) ?? ''}${text().slice(end)}\n`);
    disk.files.set(path, text().slice(0, end));
  }
  return {
    async add(line) {
      await whole();
      const now = `${text()}${line}\n`;
      const came = await disk.change(path, put(now), put(`${text()}${line.slice(0, line.length / 2)}`));
      if (came === 'written') sound = now;
      return came;
    },
    async lines() { if (disk.isBlind(path) || disk.isShut(path)) return 'could not ask'; return !disk.files.has(path) ? 'nothing there' : text().split('\n').slice(0, -1); },
    async keep(lines) {
      await whole();
      const all = lines.map((line) => `${line}\n`).join('');
      const beside = await disk.change(path, () => {});
      return beside === 'written' ? disk.change(path, put(all)) : beside;
    },
  };
}
