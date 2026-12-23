import { isKnown, unsureOf } from '../domain/memory.ts';
import type { Unsure } from '../domain/known.ts';
import type { ServedPage } from '../ports/served-page.ts';
import { look, type Seen } from './look.ts';
import { writeDown, type Book, type Notes } from './write-down.ts';

/**
 * One round over these pages. A page that fits nothing known is looked at once more, because it may have changed in the middle.
 * `soon` names the pages that need that, also while they are silent. `patient` is false when that went on for long enough: then
 * what was found last counts.
 */
export async function compare(ports: Notes & { servedPage: ServedPage }, book: Book, pages: readonly string[], known: readonly string[], patient: boolean): Promise<{ book: Book; soon: readonly string[] }> {
  const soon: string[] = [];
  for (const page of pages) {
    /** The hour before the look counts, for the page may change while it takes its time to answer. */
    const now = { at: ports.clock.now(), passed: ports.clock.passed() };
    const before = unsureOf(book.memory, page);
    const seen = await look(ports, page);
    const found = judged(before, seen, seen !== 'could not ask' && isKnown(book.memory, seen.print), patient);
    if (found === 'again') soon.push(page);
    if (typeof found !== 'string' && found.kind === 'unsure' && (found.whole || !before)) soon.push(page);
    book = await writeDown(ports, book, known, [typeof found === 'string' ? { kind: 'clock', ...now } : { ...now, page, ...found }]);
  }
  return { book, soon };
}

type Found = { kind: 'right'; print: string } | { kind: 'differs'; print: string; silent: boolean } | ({ kind: 'unsure' } & Seen);

function judged(before: Unsure | null, seen: Seen | 'could not ask', isRight: boolean, patient: boolean): Found | 'again' | 'nothing' {
  if (seen !== 'could not ask' && seen.whole) {
    if (isRight) return { kind: 'right', print: seen.print };
    return before?.whole ? { kind: 'differs', print: seen.print, silent: false } : { kind: 'unsure', ...seen };
  }
  /** A whole look that found another page is worth more than one that broke off. */
  if (before?.whole) return patient ? 'again' : { kind: 'differs', print: before.print, silent: false };
  if (seen === 'could not ask') return 'nothing';
  return before?.print === seen.print ? { kind: 'differs', print: seen.print, silent: true } : { kind: 'unsure', ...seen };
}
