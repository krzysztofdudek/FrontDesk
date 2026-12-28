import { allOut, inVain, isAsAsked, LOOKS_AGAIN, type Open, type Out, type Vain } from '../domain/in-vain.ts';
import type { Own } from '../domain/judged.ts';
import { placeOf } from '../domain/letters.ts';
import { opening } from '../domain/turn.ts';
import type { Threads } from '../ports/threads.ts';
import { UNSURE, type Brought, type Went } from './bring.ts';

/** What a carrier knows of this since its start: what it has told, when it handed something in whose end nobody knows, and what it had left to tell when it asked the desk last, and when. */
export type Told = { told: Set<string>; handed: Map<string, number>; asked: { left: string; at: number } | null };
export const nothingTold = (): Told => ({ told: new Set(), handed: new Map(), asked: null });
type Telling = {
  threads: Pick<Threads, 'named' | 'holds' | 'write'>; own: Own;
  /** How the titles of threads end here that stay. */
  lasting: string | null;
  /** How long this computer has been running. */
  passed: number;
  /** The questions that nobody has decided, or null when the desk does not say. */
  open(): Promise<readonly Open[] | null>;
  says(letter: Brought): string;
};

/** Tells every agent whose question was open while the page was another one that no answer to it counts any more, before somebody gives one. This computer knows that by itself, and the desk says only which of them still wait. */
export async function tellsInVain({ threads, own, lasting, passed, open, says }: Telling, heard: Told): Promise<readonly Went[]> {
  const { memory, worded, desk } = own;
  if (typeof memory === 'string' || typeof worded === 'string' || desk === null) return [];
  const left = allOut(memory, worded, desk).flatMap((one) => { const vain = inVain(one.at, own); const key = vain && `${one.item} ${one.print} ${vain.until}`; return vain && key && one.thread && !heard.told.has(key) ? [{ key, vain, one, thread: one.thread }] : []; });
  const keys = left.map(({ key }) => key).join('\n');
  if (left.length === 0 || (heard.asked?.left === keys && passed - heard.asked.at < LOOKS_AGAIN)) return [];
  const waiting = await open();
  if (waiting === null) return [];
  const went: Went[] = [];
  for (const { key, vain, one, thread } of left) {
    const its = waiting.find(({ item }) => String(item) === one.item);
    /** Of words that were in doubt themselves the second letter about them tells. */
    if (!its || (its.answered_back && its.answered_back.at >= vain.since)) continue;
    const became = await tells(key, one, its, vain, thread);
    if (became === 'brought') heard.told.add(key);
    went.push(became);
  }
  /** What only has to wait for its thread is tried with the next round, and by then somebody may have answered. */
  heard.asked = went.some((one) => one !== 'brought' && one !== 'nowhere') ? null : { left: left.filter(({ key }) => !heard.told.has(key)).map(({ key }) => key).join('\n'), at: passed };
  return went;

  async function tells(key: string, { item, reads }: Out, its: Open, vain: Vain, thread: { id: string; title: string }): Promise<Went> {
    const [begins, handed] = [opening(item), heard.handed.get(key)];
    if (handed !== undefined && passed - handed < UNSURE) return 'later';
    /** Words of the desk go into a thread only when this computer asked just these. */
    const [bare, whole] = [null, { shown: its.shown }].map((question) => says({ kind: 'in-vain', opening: begins, item, reads, question, vain })) as [string, string];
    const text = typeof memory !== 'string' && isAsAsked(memory, its, own) === true ? whole : bare;
    /** A carrier that began anew knows of nothing that it told before. */
    const there = await threads.holds(null, begins);
    if (there === 'could not ask') return 'closed-threads';
    if (there.includes(bare) || there.includes(whole)) return 'brought';
    const named = await threads.named(thread);
    if (named === 'could not ask') return 'closed-threads';
    const place = placeOf(thread, named, lasting);
    if (place === null) return 'nowhere';
    if (place.asks) return 'later';
    const wrote = await threads.write(place.id, text);
    if (wrote === 'written') return 'brought';
    heard.handed.set(key, passed);
    return wrote === 'refused' ? 'not-taken' : 'later';
  }
}
