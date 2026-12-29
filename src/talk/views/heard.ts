import { hasRight, isOfArea, type Seer } from '../../people/offers.ts';
import { isMoved, wayOf } from '../../shared/domain/letter.ts';
import { arrivedAt, byMark, isForCoordinator, markIn, shownMark, type Book, type Words } from '../domain/book.ts';

/** The area to which the talk belongs, and the thread that coordinates it: its title, and the computer where it works. */
type Lead = { area: string; on: string; title: string };
/** Whether this is the computer where the coordinator works. What it hears no other one does. */
export const isWhereTheyTalk = (who: Seer, { area, on }: Lead) => isOfArea(who, area) && who.computer === on;

/** What people wrote to the coordinator, for a program on a computer of the area to which the talk belongs. */
export const wordsOf = (who: Seer, book: Book, to: Lead) => !hasRight(who, 'answers') || !isOfArea(who, to.area) ? [] :
  book.words.flatMap((one) => !isForCoordinator(one) ? [] : [{ moment: one.at, heard: { mark: shownMark(one.mark), person: one.person, at: one.at, question: null, to: { id: null, title: to.title }, proof: { text: one.text, signed: one.signed }, ended: null, use: null, replies: [] } }]);
/** The letters with words that have not arrived: those to the coordinator for its computer, and those to a thread for the computer where that works, of its area alone.
 * `area`: that of the computer, null for the area of the page, or undefined for one that brings no words to threads. `counts`: whether the key that signed them still does; what a key signed that has ended since stays here. */
export const wordLettersFor = (who: Seer, book: Book, lead: Lead | null, counts: (words: Words) => boolean, area: string | null | undefined) =>
  book.words.flatMap((one) => {
    const to = one.to ? one.area === area && who.computer === one.to.on && one.post.state !== 'taken-back' && !isMoved(one.post) ? { id: one.to.id, title: one.to.title } : null
      : lead && isWhereTheyTalk(who, lead) && isForCoordinator(one) ? { id: null, title: lead.title } : null;
    return !to || arrivedAt(one) !== null || !counts(one) ? [] : [{ kind: 'words' as const, mark: shownMark(one.mark), at: one.at, way: wayOf(one.post), to, person: one.person, proof: { text: one.text, signed: one.signed } }];
  });
/** These words, for whoever wants to read them once more where they go. */
export function oneOf(who: Seer, book: Book, lead: Lead | null, mark: string, area: string | null | undefined) {
  const one = area === undefined ? null : byMark(book, markIn(mark, area));
  const isTheirs = one && (one.to ? who.computer === one.to.on : lead !== null && isWhereTheyTalk(who, lead) && isForCoordinator(one));
  return one && isTheirs ? { mark, person: one.person, at: one.at, proof: { text: one.text, signed: one.signed } } : null;
}
