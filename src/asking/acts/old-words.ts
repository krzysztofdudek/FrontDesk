import type { Journal } from '../../shared/ports/journal.ts';
import { allOut, isAsAsked, LOOKS_AGAIN, type Open } from '../domain/in-vain.ts';
import type { Own } from '../domain/judged.ts';
import { noteWords } from './remember.ts';

/** Which questions had no words here when a carrier asked the desk last, and when that was. */
export type Wordless = { asked: { left: string; at: number } | null };
export const nothingAsked = (): Wordless => ({ asked: null });

/**
 * Writes down in which words a question of a version before stands, while the desk still shows them as they were asked: that version kept only the print. Without them a changed desk could
 * have the same words asked once more, and they would count as asked for the first time then. `passed`: how long this computer has been running.
 */
export async function keepsOldWords(journal: Journal, { own, passed, open }: { own: Own; passed: number; open(): Promise<readonly Open[] | null> }, heard: Wordless): Promise<'written' | 'not remembered'> {
  const { memory, worded, desk, now } = own;
  if (typeof memory === 'string' || typeof worded === 'string' || desk === null) return 'written';
  const known = new Set(worded.flatMap((one) => one.desk === desk ? [one.print] : []));
  const without = allOut(memory, worded, desk).filter(({ print }) => !known.has(print));
  const [prints, kept] = [() => without.flatMap(({ print }) => kept.has(print) ? [] : [print]).join('\n'), new Set<string>()];
  const left = prints();
  if (without.length === 0 || (heard.asked?.left === left && passed - heard.asked.at < LOOKS_AGAIN)) return 'written';
  const waiting = await open();
  if (waiting === null) return 'written';
  for (const { item, print } of without) {
    const its = waiting.find((one) => String(one.item) === item);
    if (!its || isAsAsked(memory, its, own) !== true) continue;
    if (await noteWords(journal, memory, { desk, item, print, shown: its.shown }, now) !== 'written') return 'not remembered';
    kept.add(print);
  }
  heard.asked = { left: prints(), at: passed };
  return 'written';
}
