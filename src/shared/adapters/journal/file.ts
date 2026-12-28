import { addLine, linesOf, replaceFile, setHalfAside } from '../../../careful/files.ts';
import type { Journal } from '../../ports/journal.ts';

export function fileJournal(path: string): Journal {
  let mended = false;
  async function mend() { if (!mended) await setHalfAside(path); mended = true; }
  /** After a failure nobody knows how much of the line is there, so the next writing looks again. */
  return {
    async add(line) { try { await mend(); return await addLine(path, line); } catch { mended = false; return 'could not ask'; } },
    async lines() { try { return await linesOf(path) ?? 'nothing there'; } catch { return 'could not ask'; } },
    async keep(lines) { try { await mend(); return await replaceFile(path, lines.map((line) => `${line}\n`).join('')); } catch { mended = false; return 'could not ask'; } },
  };
}
