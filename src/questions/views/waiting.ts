import { maySee, type Seer } from '../../people/offers.ts';
import { HOUR, later } from '../../shared/domain/moment.ts';
import { isInCopy } from '../../shared/domain/went-back.ts';
import { isEndedByReturn, openFor, type Book, type Question } from '../domain/book.ts';
import { inOrder, isWhole } from '../domain/question.ts';
import type { Asked } from '../forms/wire.ts';

/** What the answers of this person say of a question: that it is out of sight, or until when it was put off. */
export type Own = { hides(item: Asked): boolean; later(item: Asked): string | null; /** When they gave the answer of this letter, or null when it is none of theirs. */ gave(mark: string): string | null };
type End = NonNullable<Question['ended']>;
/** How long the page is told of every question that ended. Of an older one it hears when it asks by name. */
const ENDED_MS = 24 * HOUR;

const endedAs = (asked: Asked, end: End, gave: Own['gave']) => ({ item: asked.item, print: asked.print, why: end.cites !== null ? 'answered-before' : isEndedByReturn(end) ? 'went-back' : end.quotes === null ? 'withdrawn' : 'settled', says: end.why, quotes: end.quotes, answered: end.cites === null ? null : gave(end.cites), at: end.at, device: null });
/** A question that waits for somebody by another name waits for the one person of the page. The print does not cover whom it waits for. */
const shownAs = (who: Seer, item: Asked) => ({ ...item, ...who.whole && item.for != null ? { for: who.name } : {} });

/** The question that the page asks about by its name, when it no longer waits: as it read, and how it ended, however long ago. `ended` is null where an answer ended it. */
export function overFor(who: Seer, book: Book, { hides, gave }: Own, name: unknown) {
  const one = typeof name === 'string' ? book.questions.get(name) : undefined;
  if (!one || !maySee(who, one.asked) || !isWhole(one.asked) || (one.ended === null && !hides(one.asked))) return null;
  return { item: { ...shownAs(who, one.asked), now: { later: null } }, ended: one.ended && endedAs(one.asked, one.ended, gave) };
}

/** The questions that this person may see and that nobody has answered. */
export function waitingFor(who: Seer, book: Book, { hides, later: until, gave }: Own, now: string) {
  const mine = openFor(who, book).map(({ asked }) => asked);
  const { whole = [], odd = [] } = Object.groupBy(mine, (one) => isWhole(one) ? 'whole' : 'odd');
  const ended = [...book.questions.values()].flatMap(({ asked, ended: end }) => end && end.at > later(now, -ENDED_MS) && maySee(who, asked) ? [endedAs(asked, end, gave)] : []);
  return {
    waits: inOrder(whole).filter((item) => !hides(item)).map((item) => { const at = until(item);
      return { ...shownAs(who, item), now: { later: at === null ? null : { person: null, until: at }, /** It may have been answered after the copy to which the desk went back. */ ...isInCopy(book.back, item.item) ? { copied: true } : {} } }; }),
    odd: odd.map(({ project, since }) => ({ why: 'print', project, at: since })), ended,
  };
}
