import { done, refuse, type Result } from '../../shared/domain/result.ts';
import type { Clock } from '../../shared/ports/clock.ts';
import type { FileStore } from '../../shared/ports/file-store.ts';
import type { Journal, Written } from '../../shared/ports/journal.ts';
import { after, comparedIn, linesFor, type Line, type Memory } from '../domain/memory.ts';
import type { Again } from '../domain/doubt.ts';
import { DOUBTS, writeDoubts } from '../forms/doubts.ts';
import { writeLine } from '../forms/prints.ts';

export type Notes = { clock: Clock; journal: Journal; doubts: FileStore };
/** What this computer remembers. `lines` counts those of the journal; `behind` says that something is not in it yet. */
export type Book = { memory: Memory; lines: number; behind: boolean; trouble: Exclude<Written, 'written'> | null; again: Again | null };

/** A line for each look makes the journal grow; above this it is written anew with what still counts. */
const LINES_AT_MOST = 2000;

/** Only the journal. What finds no room stays in memory and is written the next time. */
export async function note({ clock, journal }: Pick<Notes, 'clock' | 'journal'>, book: Book, lines: readonly Line[]): Promise<Book> {
  const memory = lines.reduce(after, book.memory);
  if (book.behind || book.lines + lines.length > LINES_AT_MOST) {
    const all = linesFor(memory, clock.now());
    const came = await journal.keep(all.map(writeLine));
    return came === 'written' ? { ...book, memory, lines: all.length, behind: false, trouble: null } : { ...book, memory, behind: true, trouble: came };
  }
  for (const line of lines) {
    const came = await journal.add(writeLine(line));
    if (came !== 'written') return { ...book, memory, behind: true, trouble: came };
  }
  return { ...book, memory, lines: book.lines + lines.length, behind: false, trouble: null };
}
/** `doubts.json`, which is only made from the journal and so comes after it. */
export async function tell({ doubts }: Pick<Notes, 'doubts'>, book: Book, pages: readonly string[]): Promise<Book> {
  const put = await doubts.put(DOUBTS, writeDoubts(comparedIn(book.memory, pages), book.again));
  return put === 'written' ? book : { ...book, trouble: book.trouble ?? put };
}
export const writeDown = async (ports: Notes, book: Book, pages: readonly string[], lines: readonly Line[]) => tell(ports, await note(ports, book, lines), pages);

/** For whatever may not go on, or say "done", before the journal has it. */
export async function writeOrRefuse(ports: Notes, book: Book, pages: readonly string[], lines: readonly Line[]): Promise<Result<Book>> {
  const noted = await note(ports, book, lines);
  return noted.behind ? refuse(noted.trouble === 'no room' ? 'no-room' : 'no-journal') : done(await tell(ports, noted, pages));
}
