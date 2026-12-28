import type { FileStore } from '../../shared/ports/file-store.ts';
import type { WentBack } from '../../shared/domain/went-back.ts';
import type { Line } from '../domain/asked.ts';
import { LOOKS_AGAIN } from '../domain/in-vain.ts';
import { placeOf, type Listed } from '../domain/letters.ts';
import { lostOf, sinceTheCopy, type Around, type Lost } from '../domain/lost.ts';
import { opening } from '../domain/turn.ts';
import type { Threads } from '../ports/threads.ts';
import { heardBack, notesTold } from './believe.ts';
import { UNSURE, type Brought, type Went } from './bring.ts';
import { callDesk } from './call.ts';
import type { Reached } from './reach.ts';

/** What a carrier knows of this since its start: what each thread has lost, when it handed something in whose end nobody knows, and when it found no thread. */
export type ToldLost = { lost: Map<string, readonly Lost[]>; handed: Map<string, number>; nowhere: Map<string, number> };
export const nothingLost = (): ToldLost => ({ lost: new Map(), handed: new Map(), nowhere: new Map() });
type Here = { settings: Pick<FileStore, 'get' | 'put'>; to: Pick<Reached, 'send' | 'believes'>; memory: readonly Line[]; desk: string };
type Telling = Here & {
  threads: Pick<Threads, 'named' | 'holds' | 'write'>;
  /** How the titles of threads end here that stay. */
  lasting: string | null;
  /** How long this computer has been running. */
  passed: number;
  says(letter: Brought): string;
};

/** Null when the desk does not say it now. */
async function lostIn(to: Here['to'], all: readonly Around[], back: WentBack): Promise<readonly Lost[] | null> {
  const lost: Lost[] = [];
  for (const one of all) {
    const there = await callDesk(to, 'show', { item: Number(one.item) });
    if (!there.ok && !(there.not.is === 'refused' && there.not.refused.refused === 'gone')) return null;
    lost.push(...lostOf(one, there.ok ? there.value : null, back));
  }
  return lost;
}

/** Tells every thread of this computer once what the desk has lost of it with its last return, also days later: this computer knows it out of its own files. */
export async function tellsLost({ settings, to, memory, desk, threads, lasting, passed, says }: Telling, heard: ToldLost): Promise<readonly Went[]> {
  const back = await heardBack(settings, desk);
  if (back === null) return [];
  if (back === 'could not ask') return ['no-memory'];
  const byThread = new Map<string, { thread: { id: string; title: string }; all: Around[] }>();
  for (const one of sinceTheCopy(memory, desk, back)) {
    if (one.thread === null || back.told.includes(one.thread.id)) continue;
    byThread.set(one.thread.id, { thread: one.thread, all: [...byThread.get(one.thread.id)?.all ?? [], one] });
  }
  const [went, told] = [[] as Went[], [] as string[]];
  /** Two threads of which one took the place of the other hear it together. */
  const into = new Map<string, { place: Listed; from: string[]; lost: Lost[] }>();
  for (const [id, { thread, all }] of byThread) {
    const key = `${back.at} ${id}`;
    if (passed - (heard.nowhere.get(key) ?? -Infinity) < LOOKS_AGAIN) continue;
    const lost = heard.lost.get(key) ?? await lostIn(to, all, back);
    if (lost === null) { went.push('later'); continue; }
    heard.lost.set(key, lost);
    if (lost.length === 0) { told.push(id); continue; }
    const named = await threads.named(thread);
    if (named === 'could not ask') { went.push('closed-threads'); continue; }
    const place = placeOf(thread, named, lasting);
    if (place === null) { heard.nowhere.set(key, passed); went.push('nowhere'); continue; }
    const its = into.get(place.id) ?? { place, from: [], lost: [] };
    into.set(place.id, its);
    its.from.push(id);
    its.lost.push(...lost);
  }
  for (const { place, from, lost } of into.values()) {
    const became = await tells(place, says({ kind: 'went-back', opening: opening('back'), item: '', at: back.at, copy: back.copy, lost }));
    if (became === 'brought') told.push(...from);
    went.push(became);
  }
  return told.length > 0 && await notesTold(settings, desk, back.at, told) !== 'written' ? [...went, 'no-memory'] : went;

  async function tells(place: Listed, text: string): Promise<Went> {
    const first = text.split('\n')[0] as string;
    const there = await threads.holds(place.id, first);
    if (there === 'could not ask') return 'closed-threads';
    if (there.length > 0) return 'brought';
    const [key, handed] = [`${first} ${place.id}`, heard.handed.get(`${first} ${place.id}`)];
    if (place.asks || (handed !== undefined && passed - handed < UNSURE)) return 'later';
    const wrote = await threads.write(place.id, text);
    if (wrote === 'written') return 'brought';
    heard.handed.set(key, passed);
    return wrote === 'refused' ? 'not-taken' : 'later';
  }
}
/** The same of what was asked or used outside every thread, for whoever looks there, and once. Null when nothing is to be told, or the desk does not say it now. */
export async function lostOutside({ settings, to, memory, desk }: Here): Promise<(WentBack & { lost: readonly Lost[] }) | null> {
  const back = await heardBack(settings, desk);
  if (back === null || back === 'could not ask' || back.told.includes(null)) return null;
  const lost = await lostIn(to, sinceTheCopy(memory, desk, back).filter(({ thread }) => thread === null), back);
  if (lost === null || await notesTold(settings, desk, back.at, [null]) !== 'written' || lost.length === 0) return null;
  return { at: back.at, copy: back.copy, lost };
}
