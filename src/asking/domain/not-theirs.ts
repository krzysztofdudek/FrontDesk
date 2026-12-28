import { earliest } from '../../shared/domain/moment.ts';
import type { Line as Remembered } from './asked.ts';
import type { Judged } from './judged.ts';

/**
 * What became of an answer, or of words to the coordinator, that this computer did not take for the word of a person: by its mark and the sum of what was signed, never by a word of it.
 * `doubted`: it was not taken, for this reason. `good`: this computer has found it good since. `settled`: somebody found out what it was, and says so.
 */
export type Line = { at: string; desk: string; mark: string; signed: string } & ({ kind: 'doubted'; why: string } | { kind: 'good' } | { kind: 'settled'; words: string });
type Its = Pick<Line, 'desk' | 'mark' | 'signed'>;
/** `since`: when it was first not taken, whatever the reason was then. */
export type NotTaken = Its & { why: string; since: string };
type Stands = NotTaken & { now: Line['kind'] };

/** This computer remembers no such question, so the letter goes into no thread, whatever its signature is worth. */
export const NOT_ASKED = 'no-asker';

function stands(lines: readonly Line[]): readonly Stands[] {
  const all = new Map<string, Stands>();
  for (const line of lines) {
    const { at, desk, mark, signed, kind } = line;
    const name = JSON.stringify([desk, mark, signed]);
    const before = all.get(name);
    if (kind === 'doubted') all.set(name, { desk, mark, signed, why: line.why, since: before?.now === 'doubted' ? before.since : at, now: kind });
    else if (before) all.set(name, { ...before, now: kind });
  }
  return [...all.values()];
}
/** Only a genuine signature gets as far as a doubt about its page. */
const OF_THE_PAGE: readonly string[] = ['cannot-check', 'page-differs'];
/** When this computer first wrote down that a key which counts had signed this, whether it took it or not and whatever its mark was, or null when it never did. Any other line proves nothing: a desk can send the text ahead under a worthless signature. */
export function firstSeen(memory: readonly Remembered[], lines: readonly Line[], signed: string): string | null {
  const all = [...memory.filter((line) => line.kind === 'good' && line.answer === signed), ...lines.filter((line) => line.signed === signed && line.kind === 'doubted' && OF_THE_PAGE.includes(line.why))];
  return all.length === 0 ? null : all.map(({ at }) => at).reduce(earliest);
}
/** What nobody has found good or settled, the oldest first. */
export const notTaken = (lines: readonly Line[], desk: string): readonly NotTaken[] => stands(lines).filter((one) => one.desk === desk && one.now === 'doubted').toSorted((one, other) => one.since < other.since ? -1 : one.since > other.since ? 1 : 0);

/** The line to write down for what this computer makes of an answer now, or null when nothing is new. What was settled comes back only for another reason. One that is over at the desk asks for no act, so it begins no doubt. */
export function nextLine(lines: readonly Line[], its: Its, { why, ended, isEarlier }: Pick<Judged, 'why' | 'ended' | 'isEarlier'>, now: string): Line | null {
  const before = stands(lines).find((one) => one.desk === its.desk && one.mark === its.mark && one.signed === its.signed);
  const { desk, mark, signed } = its;
  const line = { at: now, desk, mark, signed };
  /** Whatever a later answer that is good here has overtaken was signed as well, and so was one to the words that stood here before a change. */
  if (why === null || (why === 'overtaken' && ended !== null) || (why === 'not-as-asked' && isEarlier)) return before?.now === 'doubted' ? { ...line, kind: 'good' } : null;
  if (ended !== null) return null;
  return before && before.why === why && before.now !== 'good' ? null : { ...line, kind: 'doubted', why };
}
