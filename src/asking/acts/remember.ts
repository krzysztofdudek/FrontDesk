import { sumOf } from '../../shared/domain/sum.ts';
import type { Chance } from '../../shared/ports/chance.ts';
import type { Journal } from '../../shared/ports/journal.ts';
import { askedFirst, holderOf, sumOfWords, usedFor, type Into, type Line, type Worded } from '../domain/asked.ts';
import { readLine, writeLine } from '../forms/asked.ts';
import { readInto, writeInto } from '../forms/brought.ts';
import { readWorded, writeWorded } from '../forms/worded.ts';
import type { Asked } from '../../questions/offers.ts';

export type Memory = { journal: Journal; chance: Chance; now(): string };
/** Another run of the program is at this very call, since then. */
export type Taken = { since: string };
export type Turn = { id: string; by: string; /** `heard`: the desk has said what became of it, so whoever types the same later means it anew. `left`: nobody knows, and the next one may go on at once. */ ends(how: 'heard' | 'left'): Promise<void> };

/** Every line of a journal here, or why nobody can tell. */
export async function allIn<T>(journal: Journal, reads: (line: string) => T | null): Promise<readonly T[] | 'damaged' | 'could not ask'> {
  const lines = await journal.lines();
  if (lines === 'could not ask') return lines;
  const read = lines === 'nothing there' ? [] : lines.map(reads);
  const known = read.filter((line) => line !== null);
  return known.length === read.length ? known : 'damaged';
}
/** What this computer remembers, or why it cannot tell. */
export const remembered = (journal: Journal) => allIn(journal, readLine);
/** Into which threads its letters went, or why it cannot tell. */
export const threadsIn = (journal: Journal) => allIn(journal, readInto);
export const noteThread = async (journal: Journal, line: Into): Promise<'written' | 'not remembered'> => await journal.add(writeInto(line)) === 'written' ? 'written' : 'not remembered';
/** Since when it asks which words, or why it cannot tell. */
export const wordedIn = (journal: Journal) => allIn(journal, readWorded);
/** Writes down in which words this question stands, once. One that a version before asked here has its hour from there. */
export async function noteWords(journal: Journal, lines: readonly Line[], question: Pick<Asked, 'desk' | 'item' | 'print' | 'shown'>, now: string): Promise<'written' | 'not remembered'> {
  const all = await wordedIn(journal);
  if (typeof all === 'string') return 'not remembered';
  const { desk, print, shown } = question;
  if (all.some((one) => one.desk === desk && one.print === print)) return 'written';
  return await journal.add(writeWorded({ at: askedFirst(lines, question, print) ?? now, desk, print, shown: sumOfWords(shown) })) === 'written' ? 'written' : 'not remembered';
}
export const note = async ({ journal }: Pick<Memory, 'journal'>, line: Line): Promise<'written' | 'not remembered'> => await journal.add(writeLine(line)) === 'written' ? 'written' : 'not remembered';

/**
 * Takes this call for one run of the program, before it goes out. Whoever types the same again after a cut or a silence gets the name of
 * the first one, and the desk counts it once. 'not remembered': the disk does not take it, or nobody can read what stands there, so nothing may go out.
 */
export async function take(memory: Memory, call: object): Promise<Turn | { taken: Taken } | 'not remembered'> {
  const [lines, sum] = [await remembered(memory.journal), sumOf(JSON.stringify(call))];
  if (typeof lines === 'string') return 'not remembered';
  const before = holderOf(lines, sum, memory.now());
  if (before.holder) return { taken: { since: before.holder.at } };
  const name = () => Array.from({ length: 24 }, () => memory.chance.below(36).toString(36)).join('');
  const [id, by] = [before.id ?? name(), name()];
  const write = (kind: 'sent' | 'left' | 'heard') => note(memory, { kind, at: memory.now(), sum, id, by });
  if (await write('sent') !== 'written') return 'not remembered';
  /** Of two at one moment the one whose line stands first goes on. */
  const after = await remembered(memory.journal);
  if (typeof after === 'string') return 'not remembered';
  const { holder } = holderOf(after, sum, memory.now());
  if (holder && holder.by !== by) return { taken: { since: holder.at } };
  /** When the end cannot be written, the call counts as cut: the next one waits a while and gets the same name. */
  return { id, by, async ends(how) { await write(how); } };
}
/** Writes down that an answer orders its act now. Only the run whose line stands first may act: a desk that forgot it, or lies, lets nobody act twice from here. */
export async function useUp(memory: Pick<Memory, 'journal'>, line: Extract<Line, { kind: 'used' }>): Promise<'used' | 'used before' | 'not remembered'> {
  if (await note(memory, line) !== 'written') return 'not remembered';
  const lines = await remembered(memory.journal);
  return typeof lines === 'string' ? 'not remembered' : usedFor(lines, line, line.answer, line.at)?.by === line.by ? 'used' : 'used before';
}
