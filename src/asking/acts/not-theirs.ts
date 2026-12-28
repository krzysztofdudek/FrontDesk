import type { Journal } from '../../shared/ports/journal.ts';
import type { Judged } from '../domain/judged.ts';
import { NOT_ASKED, nextLine, notTaken, type Line, type NotTaken } from '../domain/not-theirs.ts';
import { readLine, writeLine } from '../forms/not-theirs.ts';
import { allIn } from './remember.ts';

/** Every line of it, or why nobody can tell. */
export const linesOf = (journal: Journal) => allIn(journal, readLine);
export type Weighed = Pick<Judged, 'mark' | 'sum' | 'why' | 'ended' | 'isEarlier'>;

/**
 * Writes down which of these this computer does not take for the word of a person, and which it does now. It writes only what is new. `desk`: as `computer.json` names it; without one no answer counts here, and that is
 * told of the whole computer. `isAskedHere`: false leaves alone what stands there because nobody here asked it.
 */
export async function keepsDoubted(journal: Journal, { desk, now }: { desk: string | null; now: string }, all: readonly Weighed[], isAskedHere: boolean): Promise<'written' | 'not remembered'> {
  if (desk === null) return 'written';
  const lines = await linesOf(journal);
  if (typeof lines === 'string') return 'not remembered';
  const unasked = isAskedHere ? [] : notTaken(lines, desk).filter(({ why }) => why === NOT_ASKED);
  for (const { mark, sum, why, ended, isEarlier } of all) {
    if (unasked.some((one) => one.mark === mark && one.signed === sum)) continue;
    const line = nextLine(lines, { desk, mark, signed: sum }, { why, ended, isEarlier }, now);
    if (line !== null && await journal.add(writeLine(line)) !== 'written') return 'not remembered';
  }
  return 'written';
}
/** What this computer still does not take, or why nobody can tell. */
export async function doubted(journal: Journal, desk: string | null): Promise<readonly NotTaken[] | 'damaged' | 'could not ask'> {
  const lines = await linesOf(journal);
  return typeof lines === 'string' ? lines : desk === null ? [] : notTaken(lines, desk);
}
/** Takes whatever has this mark off that list, with what somebody found out about it. 'nothing there': no such mark stands on it. */
export async function settle(journal: Journal, { desk, mark, words, now }: { desk: string | null; mark: string; words: string; now: string }): Promise<'settled' | 'nothing there' | 'not remembered'> {
  const all = await doubted(journal, desk);
  if (typeof all === 'string') return 'not remembered';
  const its = all.filter((one) => one.mark === mark);
  for (const one of its) {
    const line: Line = { kind: 'settled', at: now, desk: one.desk, mark, signed: one.signed, words };
    if (await journal.add(writeLine(line)) !== 'written') return 'not remembered';
  }
  return its.length > 0 ? 'settled' : 'nothing there';
}
