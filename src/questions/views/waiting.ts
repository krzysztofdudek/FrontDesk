import { maySee, type Seer } from '../../people/offers.ts';
import { HOUR, later } from '../../shared/domain/moment.ts';
import { isInCopy } from '../../shared/domain/went-back.ts';
import { isEndedByReturn, openFor, type Book } from '../domain/book.ts';
import { inOrder, isWhole } from '../domain/question.ts';
import type { Asked } from '../forms/wire.ts';

/** What the answers of this person say of a question: that it is out of sight, or until when it was put off. */
export type Own = { hides(item: Asked): boolean; later(item: Asked): string | null; /** When they gave the answer of this letter, or null when it is none of theirs. */ gave(mark: string): string | null };
/** How long the page is told how a question ended that no longer waits. */
const ENDED_MS = 24 * HOUR;

/** The questions that this person may see and that nobody has answered. */
export function waitingFor(who: Seer, book: Book, { hides, later: until, gave }: Own, now: string) {
  const mine = openFor(who, book).map(({ asked }) => asked);
  const { whole = [], odd = [] } = Object.groupBy(mine, (one) => isWhole(one) ? 'whole' : 'odd');
  const ended = [...book.questions.values()].flatMap(({ asked, ended: end }) => end && end.at > later(now, -ENDED_MS) && maySee(who, asked) ? [{ item: asked.item, print: asked.print, why: end.cites !== null ? 'answered-before' : isEndedByReturn(end) ? 'went-back' : end.quotes === null ? 'withdrawn' : 'settled', says: end.why, quotes: end.quotes, answered: end.cites === null ? null : gave(end.cites), at: end.at, device: null }] : []);
  return {
    waits: inOrder(whole).filter((item) => !hides(item)).map((item) => { const at = until(item); /** A question that waits for somebody by another name waits for the one person of the page. The print does not cover whom it waits for. */
      return { ...item, ...who.whole && item.for != null ? { for: who.name } : {}, now: { later: at === null ? null : { person: null, until: at }, /** It may have been answered after the copy to which the desk went back. */ ...isInCopy(book.back, item.item) ? { copied: true } : {} } }; }),
    odd: odd.map(({ project, since }) => ({ why: 'print', project, at: since })), ended,
  };
}
