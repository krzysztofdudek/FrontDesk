import { hasRight, isOfArea, type Seer } from '../../people/offers.ts';
import { wayOf } from '../../shared/domain/letter.ts';
import { arrivedAt, byMark, isForCoordinator, markOf, type Book, type Words } from '../domain/book.ts';

/** The area to which the talk belongs, and the thread that coordinates it: its title, and the computer where it works. */
type Lead = { area: string; on: string; title: string };
/** Whether this is the computer where the coordinator works. What it hears no other one does. */
export const isWhereTheyTalk = (who: Seer, { area, on }: Lead) => isOfArea(who, area) && who.computer === on;

/** What people wrote to the coordinator, for a program on a computer of the area to which the talk belongs. */
export const wordsOf = (who: Seer, book: Book, to: Lead) => !hasRight(who, 'answers') || !isOfArea(who, to.area) ? [] :
  book.words.flatMap((one, n) => !isForCoordinator(one) ? [] : [{ moment: one.at, heard: { mark: markOf(n), person: one.person, at: one.at, question: null, to: { id: null, title: to.title }, proof: { text: one.text, signed: one.signed }, ended: null, use: null, replies: [] } }]);
/** The letters with words that have not arrived. `counts`: whether the key that signed them still does; what a key signed that has ended since stays here. */
export const wordLettersFor = (who: Seer, book: Book, to: Lead, counts: (words: Words) => boolean) => !isWhereTheyTalk(who, to) ? [] :
  book.words.flatMap((one, n) => !isForCoordinator(one) || arrivedAt(one) !== null || !counts(one) ? [] : [{ kind: 'words' as const, mark: markOf(n), at: one.at, way: wayOf(one.post), to: { id: null, title: to.title }, person: one.person, proof: { text: one.text, signed: one.signed } }]);
/** These words, for whoever wants to read them once more where the coordinator works. */
export function oneOf(who: Seer, book: Book, to: Lead, mark: string) {
  const one = isWhereTheyTalk(who, to) ? byMark(book, mark) : null;
  return one && isForCoordinator(one) ? { mark, person: one.person, at: one.at, proof: { text: one.text, signed: one.signed } } : null;
}
