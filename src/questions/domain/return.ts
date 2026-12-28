import type { Seer } from '../../people/offers.ts';
import { minutesOf, QUESTIONS_ON, type WentBackLine } from '../../shared/domain/went-back.ts';
import { after, openFor, type Book, type Line } from './book.ts';
import { needsFinger } from './question.ts';
import type { Asked } from '../forms/wire.ts';

/** What a desk that goes back to a copy makes of the questions in it. `lines` come behind all that was copied, `closed` names those that nobody may answer any more, and `alone` those that wait on though the computer from which they came is gone. */
export type Returned = { lines: readonly Line[]; closed: readonly string[]; alone: readonly string[] };

/** An open question whose answer would order an act is closed: it may have been answered after the copy, and the act done. `whos`: one for each area, the computer of the desk by its name. */
export function returned(whos: readonly Seer[], copied: Book, line: WentBackLine, isDecided: (asked: Asked) => boolean): Returned {
  const open = whos.flatMap((who) => openFor(who, copied));
  const over = open.filter(({ asked }) => needsFinger(asked) && !isDecided(asked)).map(({ asked }) => asked.item);
  const by = whos[0]?.computer ?? '';
  return {
    lines: [line, ...over.map((item): Line => ({ kind: 'withdrawn', at: line.at, once: { on: by, id: `went-back-${line.at}-${item}`, sum: '' }, item, why: null, quotes: null, cites: null, tells: true }))],
    closed: inOrder(over), alone: inOrder(open.filter(({ asked, on }) => on === by && !over.includes(asked.item) && !isDecided(asked)).map(({ asked }) => asked.item)),
  };
}
const inOrder = (items: readonly string[]) => items.toSorted((one, other) => Number(one) - Number(other));
/** The highest number that was given out here in any area, by which everything of the copy is known. */
export const lastIn = (_whos: readonly Seer[], { last }: Book): number => Math.max(0, ...last.values());

/** The rows of two areas begin this far apart, as a rule. */
const ROW = 10_000;
/**
 * By how much the numbers of every area begin higher after a return. `firsts`: where they began. All go up by the same, so none gets into the row of another one. With several areas it is a round number and the minutes,
 * or the first new number of one would tell how much another one has asked.
 */
export function stepOf(firsts: readonly number[], line: WentBackLine): number {
  const least = Math.min(...firsts);
  const on = Math.max(line.last + 1, least) + QUESTIONS_ON - least;
  return (firsts.length === 1 ? on : Math.ceil(on / ROW) * ROW) + minutesOf(line);
}
