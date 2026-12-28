import type { Asked } from '../../questions/offers.ts';
import type { WentBackLine } from '../../shared/domain/went-back.ts';
import { after, nextLetter, orders, placedIn, type Answer, type Book, type Line } from './book.ts';
import { isClearing, isHere, isInDoubt } from './state.ts';

/** What a desk that goes back to a copy makes of the answers in it. `lines` come behind all that was copied. `back`: the questions whose answer had not reached its agent, `unused`: those whose answer ordered an act that nobody had begun. */
export type Returned = { book: Book; lines: readonly Line[]; back: readonly string[]; unused: readonly string[] };
/** `reads`: how a question reads now, or null when nobody asks it any more. `by`: the computer of the desk. */
type Around = { by: string; needsFinger(question: Asked): boolean; reads(item: string): string | null };

/**
 * Nobody knows what became of an answer after the copy. One that its agent never had is taken back, and its question waits again. One that its agent was told to wait for, or may have read, is taken back with a letter.
 * What can still be used after that counts as used, and nobody knows whether it was done.
 */
export function returned(copied: Book, line: WentBackLine, { by, needsFinger, reads }: Around): Returned {
  let book = after(copied, line);
  const lines: Line[] = [line];
  const writes = (...some: readonly Line[]) => { for (const one of some) { lines.push(one); book = after(book, one); } };
  const back: string[] = [];
  /** With one that never left the desk the one before it holds again, so they are looked at anew after each. */
  for (;;) {
    const one = book.answers.find(({ way }) => isHere(way) || (way.state === 'sent' && way.use === null && (way.post?.state === 'begun' || isInDoubt(way) || isClearing(way))));
    if (!one) break;
    writes({ kind: 'back', at: line.at, person: one.person, id: one.id, n: isHere(one.way) ? null : nextLetter(book, one.text.item) });
    back.push(one.text.item);
  }
  const isOpen = ({ one, by: other }: { one: Answer; by: Answer | null }) => other === null && one.way.state === 'sent' && one.way.use === null && orders(one, needsFinger) && reads(one.text.item) === one.text.print;
  const unused = placedIn(book).filter(isOpen).map(({ one }) => one);
  for (const { person, id, text: { item }, way: { n } } of unused) {
    const once = (what: string) => ({ on: by, id: `went-back-${what}-${line.at}-${item}-${n}`, sum: '' });
    writes({ kind: 'used', at: line.at, person, id, once: once('used'), what: line.kind }, { kind: 'done', at: line.at, person, id, once: once('done'), known: false });
  }
  return { book, lines, back: inOrder(back), unused: inOrder(unused.map(({ text }) => text.item)) };
}
const inOrder = (items: readonly string[]) => [...new Set(items)].toSorted((one, other) => Number(one) - Number(other));
