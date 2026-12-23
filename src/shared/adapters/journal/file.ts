import { addLine, linesOf, replaceFile, setHalfAside } from '../../../careful/files.ts';
import type { Journal } from '../../ports/journal.ts';

export function fileJournal(path: string): Journal {
  let mended = false;
  async function mend() { if (!mended) await setHalfAside(path); mended = true; }
  return {
    async add(line) { try { await mend(); return await addLine(path, line); } catch { return 'could not ask'; } },
    async lines() { try { return await linesOf(path) ?? 'nothing there'; } catch { return 'could not ask'; } },
    async keep(lines) { try { await mend(); return await replaceFile(path, lines.map((line) => `${line}\n`).join('')); } catch { return 'could not ask'; } },
  };
}
