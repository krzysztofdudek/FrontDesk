import { addLine, alone, folderOf, linesOf, replaceFile, setHalfAside } from '../../../careful/files.ts';
import type { Journal } from '../../ports/journal.ts';

/** With `left` it makes no folder, and writing into one that is not there fails. */
export function fileJournal(path: string, rest?: () => Promise<void>, folders: 'made' | 'left' = 'made'): Journal {
  /** Each writing holds the journal. Only then is what stands behind the last line end a cut one, and not a line that another program is writing. */
  async function write(how: () => Promise<'written' | 'no room'>): Promise<'written' | 'no room' | 'could not ask'> {
    try {
      if (folders === 'made') await folderOf(path);
      const done = await alone(path, async () => { await setHalfAside(path); return how(); }, rest);
      return done === 'taken' ? 'could not ask' : done;
    } catch { return 'could not ask'; }
  }
  return {
    add: (line) => write(() => addLine(path, line, folders)),
    async lines() { try { return await linesOf(path) ?? 'nothing there'; } catch { return 'could not ask'; } },
    keep: (lines) => write(() => replaceFile(path, lines.map((line) => `${line}\n`).join(''), folders)),
  };
}
