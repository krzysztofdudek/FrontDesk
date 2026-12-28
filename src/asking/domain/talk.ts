import type { CallOf } from '../../questions/offers.ts';
import { between, DAY, latest, later, MINUTE } from '../../shared/domain/moment.ts';
import { blackedOut } from './secrets.ts';
import { isFromThePage, isTyped, type Said } from './turn.ts';

/** Something that was written into a thread, under the name that the program gives it which keeps the threads. */
export type SaidThere = Said & { id: string; at: string; /** The names of the files with it. */ files: readonly string[] };
/** A turn that has ended, whole also when a restart or a used-up limit cut it in two. `isCut`: it did not come to its end by itself. `last`: the last thing that its agent wrote, or null. */
export type EndedTurn = { ended: string; isCut: boolean; said: readonly SaidThere[]; last: { id: string; at: string; text: string } | null };
/** What was said in the threads of one title. `running`: what has been said so far in each turn that goes on now. */
export type ThreadTalk = { turns: readonly EndedTurn[]; running: readonly (readonly Said[])[] };
type Brought = CallOf<'talk'>['said'][number];

/** So far back a talk is read, and so far back when the desk has nothing of it yet. */
const [FARTHEST, FIRST] = [7 * DAY, DAY];
/** The clocks of the two computers may be so far apart. What is read twice under its own name stands there once. */
const APART = 5 * MINUTE;
/** From when on the turns are read: where the talk of the desk ends. `read`: until when this program has brought everything. */
export const readFrom = (known: string | null, read: string | null, now: string): string =>
  known === null && read === null ? later(now, -FIRST) : latest(later(latest(known ?? '', read ?? ''), -APART), later(now, -FARTHEST));

/** After a restart it takes a moment until the turn goes on, and then it is not over. */
const GOES_ON = 2 * MINUTE;

/** The form of the call takes so much of one text, so many files with it, and so much of a name. */
type Most = { text: number; files: number; name: number };
const cut = (text: string, most: number) => text.length <= most ? text : `${text.slice(0, most - 1)}\u2026`.toWellFormed();
function shaped(by: Brought['by'], { id, at, text, files }: Omit<SaidThere, 'by'>, most: Most): Brought[] {
  const [said, names] = [cut(blackedOut(text).toWellFormed(), most.text), files.map((one) => cut(blackedOut(one).toWellFormed(), most.name)).filter((one) => one.trim() !== '').slice(0, most.files)];
  const isSilent = said.trim() === '';
  return isSilent && names.length === 0 ? [] : [{ id, by, at, text: isSilent ? null : said, files: names }];
}
/** Whether the person wrote in this turn, there or on the page. All others belong to agents alone. */
const isTheirs = (said: readonly Said[], brought: ReadonlySet<string>) => said.some((one) => isTyped(one) || isFromThePage(one, brought));
/** Whether the coordinator is working on what the person wrote. */
export const worksForThem = ({ running }: ThreadTalk, brought: ReadonlySet<string>): boolean => running.some((said) => isTheirs(said, brought));
/** What of these turns belongs into the talk: of each in which the person wrote, there or on the page, what they typed and the last thing its agent wrote. Nothing leaves here with a key or a password in it. */
export const talkOf = (turns: readonly EndedTurn[], brought: ReadonlySet<string>, now: string, most: Most): Brought[] => turns.flatMap(({ ended, isCut, said, last }) => {
  if (isCut && between(ended, now) < GOES_ON) return [];
  if (!isTheirs(said, brought)) return [];
  return [...said.filter(isTyped).flatMap((one) => shaped('typed', one, most)), ...last ? shaped('answered', { ...last, files: [] }, most) : []];
});
