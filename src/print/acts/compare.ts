import { isKnown, lastGood, unsureOf } from '../domain/memory.ts';
import type { Unsure } from '../domain/known.ts';
import { pageOf, printOf } from '../domain/page.ts';
import type { PageFiles } from '../ports/page-files.ts';
import type { ServedPage } from '../ports/served-page.ts';
import { look, type Own, type Seen } from './look.ts';
import type { Strange } from './unlike.ts';
import { writeDown, type Book, type Notes } from './write-down.ts';

/**
 * One round over these pages. A page that fits nothing known is looked at once more, because it may have changed in the middle.
 * `soon` names the pages that need that, also while they are silent. `patient` is false when that went on for long enough: then
 * what was found last counts. `strange` are the pages that were found to differ, as they came.
 */
export async function compare(ports: Notes & { servedPage: ServedPage; pageFiles: PageFiles }, book: Book, pages: readonly string[], { pages: known, network }: { pages: readonly string[]; network: string }, patient: boolean): Promise<{ book: Book; soon: readonly string[]; strange: readonly Strange[] }> {
  const [soon, strange]: [string[], Strange[]] = [[], []];
  for (const page of pages) {
    /** The hour before the look counts, for the page may change while it takes its time to answer. */
    const now = { at: ports.clock.now(), passed: ports.clock.passed() };
    const before = unsureOf(book.memory, page);
    const { memory } = book;
    /** One that showed another version last would look strange file by file. */
    const own = async (): Promise<Own> => {
      const files = await ports.pageFiles.read();
      const mine = files === 'could not ask' ? null : pageOf(files, network);
      return { page: mine && printOf(mine) === lastGood(memory, page) ? mine : null, isKnown: (print) => isKnown(memory, print) };
    };
    const seen = await look(ports, page, own, !before?.whole);
    const found = judged(before, seen, seen !== 'could not ask' && isKnown(book.memory, seen.print), patient);
    if (found === 'again') soon.push(page);
    if (typeof found !== 'string' && found.kind === 'unsure' && (found.whole || !before)) soon.push(page);
    if (typeof found !== 'string' && found.kind === 'differs' && seen !== 'could not ask' && seen.served && seen.print === found.print) strange.push({ page, print: found.print, served: seen.served });
    book = await writeDown(ports, book, known, [typeof found === 'string' ? { kind: 'clock', ...now } : { ...now, page, ...found }]);
  }
  return { book, soon, strange };
}

type Found = { kind: 'right'; print: string } | { kind: 'differs'; print: string; silent: boolean; held?: boolean } | ({ kind: 'unsure' } & Pick<Seen, 'print' | 'whole'>);

function judged(before: Unsure | null, seen: Seen | 'could not ask', isRight: boolean, patient: boolean): Found | 'again' | 'nothing' {
  if (seen !== 'could not ask' && seen.whole) {
    if (isRight) return { kind: 'right', print: seen.print };
    return before?.whole ? { kind: 'differs', print: seen.print, silent: false } : { kind: 'unsure', print: seen.print, whole: true };
  }
  /** A whole look that found another page is worth more than one that broke off. */
  if (before?.whole) return patient ? 'again' : { kind: 'differs', print: before.print, silent: false };
  if (seen === 'could not ask') return 'nothing';
  return before?.print === seen.print ? { kind: 'differs', print: seen.print, silent: true, ...seen.held === true && { held: true } } : { kind: 'unsure', print: seen.print, whole: false };
}
