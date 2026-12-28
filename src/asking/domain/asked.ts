import { between, MINUTE } from '../../shared/domain/moment.ts';

/**
 * What a computer remembers of its own calls, of the questions that it asked and of the answers that it saw.
 *
 * `sent`, `left`, `heard`: a call that changes something, by the sum of all that it says and the name under which it goes to the desk.
 * `by` is the run of the program that wrote the line. It writes `sent` before the call leaves, then `heard` once the desk has said what
 * became of it, or `left` when it gave up and nobody knows. `asked`: a question that went out from here, by the print that this computer
 * worked out itself, and the thread that asked. `good`: an answer that was found to be signed by a person, by the sum of what was signed,
 * when it was given, with a finger or in an open session, and on which page. It stays good here when the key ends later. `printed`: whoever typed `use` has read here what stands beside this answer. Only its sum stands there, never the words. `used`: such an answer was used up here for the one act that it orders, written before anybody hears a yes.
 * `brought`: a letter with an answer or with words of a person, before it goes into a thread, by its mark, the sum of what was signed, and the sum of the whole letter.
 */
export type Line = { at: string } & (
  | { kind: 'sent' | 'left' | 'heard'; sum: string; id: string; by: string }
  | { kind: 'asked'; desk: string; item: string; print: string; thread: { id: string; title: string } | null }
  | { kind: 'good'; desk: string; item: string; mark: string; answer: string; given: string; strength: 'finger' | 'session'; page: string }
  | { kind: 'brought'; desk: string; mark: string; signed: string; letter: string }
  | { kind: 'printed'; desk: string; item: string; mark: string; answer: string }
  | { kind: 'used'; desk: string; item: string; mark: string; answer: string; what: string; by: string });
/** Into which thread a letter went, beside the line `brought` of it. Version 0.1.0 wrote no such thing down. */
export type Into = { at: string; desk: string; mark: string; signed: string; letter: string; thread: string };
type Place = { desk: string; item: string };
type Call = Extract<Line, { sum: string }>;

/** No run of the program works longer than this on one call. After it the run was cut, and another one may go on. */
export const RUNS_MOST = 3 * MINUTE;
const mayStillRun = ({ at }: { at: string }, now: string) => Math.abs(between(at, now)) < RUNS_MOST;
/**
 * Whose turn it is with this very call: the first run that said so, until it ends or may no longer run. `id`: the name under which it
 * went out before, when nobody has heard what became of it. The desk counts one name once.
 */
export function holderOf(lines: readonly Line[], sum: string, now: string): { holder: Call | null; id: string | null } {
  let [holder, id] = [null as Call | null, null as string | null];
  for (const line of lines) {
    if (!('sum' in line) || line.sum !== sum) continue;
    if (line.kind === 'sent') { if (holder === null || !mayStillRun(holder, line.at)) [holder, id] = [line, line.id]; continue; }
    if (line.by === holder?.by) holder = null;
    if (line.kind === 'heard' && line.id === id) id = null;
  }
  return { holder: holder !== null && mayStillRun(holder, now) ? holder : null, id };
}

const at = <Kind extends 'asked' | 'printed' | 'used'>(lines: readonly Line[], kind: Kind, { desk, item }: Place) =>
  lines.filter((line): line is Extract<Line, { kind: Kind }> => line.kind === kind && 'desk' in line && line.desk === desk && line.item === item);
/** The print of the question that this computer asked under this number, as it was worded last. Null when somebody else asked it. */
export const askedAs = (lines: readonly Line[], place: Place): string | null => at(lines, 'asked', place).at(-1)?.print ?? null;
/** When this computer asked it in just these words for the first time, or null when it did not. */
export const askedFirst = (lines: readonly Line[], place: Place, print: string): string | null => at(lines, 'asked', place).find((line) => line.print === print)?.at ?? null;
/** Whether the question was asked from here by this very thread, or by a session without one when nobody has a thread. */
export const isAskerOf = (lines: readonly Line[], place: Place, mine: { id: string } | null): boolean => { const line = at(lines, 'asked', place).at(-1); return line !== undefined && line.thread?.id === mine?.id; };
/**
 * Whether this computer has seen a later answer to the same question: a letter, a line beside it or a use. The desk counts the answers of a question up, and no hour says which is the later one.
 * Only what stands behind the line that asked it as it reads now counts, for a desk that lost its folder begins to count anew.
 */
export function isOvertaken(lines: readonly Line[], place: Place, mark: string): boolean {
  const print = askedAs(lines, place);
  const from = lines.findIndex((line) => line.kind === 'asked' && line.desk === place.desk && line.item === place.item && line.print === print);
  const number = (one: string) => { const [item, n] = one.split('/'); return item === place.item ? Number(n) : 0; };
  return lines.slice(Math.max(from, 0)).some((line) => 'mark' in line && line.desk === place.desk && number(line.mark) > number(mark));
}
/** Whether the same words, of the same moment, came into a thread here under another mark. */
export const cameBefore = (lines: readonly Line[], { desk, mark }: { desk: string; mark: string }, signed: string): boolean => lines.some((line) => line.kind === 'brought' && line.desk === desk && line.signed === signed && line.mark !== mark);
/** The threads for which this computer wrote down the letter with this mark in which this was signed. Whether it stands there they say themselves. */
export const threadsOf = (lines: readonly Into[], { desk, mark }: { desk: string; mark: string }, signed: string): readonly string[] => lines.filter((line) => line.desk === desk && line.mark === mark && line.signed === signed).map(({ thread }) => thread);
/** Whether the letter with this mark in which this was signed is written down here without a thread, as version 0.1.0 did it. Then it may stand in any. */
export const isWithoutThread = (lines: readonly Line[], into: readonly Into[], { desk, mark }: { desk: string; mark: string }, signed: string): boolean =>
  lines.some((line) => line.kind === 'brought' && line.desk === desk && line.mark === mark && line.signed === signed && !into.some(({ letter }) => letter === line.letter));
/** Whether this very letter is written down for this very thread. */
export const isWrittenDown = (lines: readonly Into[], letter: string, thread: string): boolean => lines.some((line) => line.letter === letter && line.thread === thread);
/** What was signed in a letter that this computer has brought for this desk, by the sum of the whole letter, or null for any other text. */
export const signedIn = (lines: readonly Line[], desk: string, letter: string): string | null => lines.flatMap((line) => line.kind === 'brought' && line.desk === desk && line.letter === letter ? [line.signed] : [])[0] ?? null;
/** All letters of a person that this computer has brought, by the sum of each. */
export const broughtHere = (lines: readonly Line[]): ReadonlySet<string> => new Set(lines.flatMap((line) => line.kind === 'brought' ? [line.letter] : []));
/** Whether the words and files beside this very answer were printed here before. */
export const wasPrinted = (lines: readonly Line[], place: Place, answer: string): boolean => at(lines, 'printed', place).some((line) => line.answer === answer);
/** The name of the answer to this question that was used up here last. */
export const usedLast = (lines: readonly Line[], place: Place): string | null => at(lines, 'used', place).at(-1)?.mark ?? null;
/**
 * The act for which this answer was used up here, and whether the run that did it came to its end. Of two at one time the first one counts.
 * `cut`: it said yes to somebody, or it was cut just before, and nobody can tell which.
 */
export function usedFor(lines: readonly Line[], place: Place, answer: string, now: string) {
  const line = at(lines, 'used', place).find((one) => one.answer === answer);
  if (!line) return null;
  const isOver = lines.some((one) => one.kind === 'heard' && one.by === line.by);
  return { ...line, end: isOver ? 'over' as const : mayStillRun(line, now) ? 'runs' as const : 'cut' as const };
}
