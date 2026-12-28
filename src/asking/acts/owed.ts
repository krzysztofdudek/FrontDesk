import { DAY, latest } from '../../shared/domain/moment.ts';
import type { FileStore } from '../../shared/ports/file-store.ts';
import type { Journal } from '../../shared/ports/journal.ts';
import { broughtHere } from '../domain/asked.ts';
import { listable } from '../domain/listed.ts';
import { wordsIn, type Said } from '../domain/turn.ts';
import { LISTED, readListed, type Note } from '../forms/talks.ts';
import type { Threads } from '../ports/threads.ts';
import { noteTalk, remembered, talksIn, threadsIn } from './remember.ts';

type Owing = { asked: Journal; brought: Journal; talks: Journal; now(): string };
export type Owed = { mark: string; letter: string };
/** So long words are still named after the memory of an agent was cut short, and so many of them at most. */
const [KEPT, MOST] = [7 * DAY, 3];

/** Words among these messages that this computer brought and that have no later answer, the oldest first, each mark once. */
async function unanswered({ asked, talks }: Owing, said: readonly Said[], but: readonly Note['delivery'][]): Promise<Owed[]> {
  const [memory, notes] = [await remembered(asked), await talksIn(talks)];
  if (typeof memory === 'string' || notes === 'could not ask') return [];
  const done = new Set(notes.filter(({ delivery }) => but.includes(delivery)).map(({ mark }) => mark));
  const found = wordsIn(said, broughtHere(memory)).filter(({ mark }) => !done.has(mark));
  return [...new Map(found.map((one) => [one.mark, one])).values()];
}

/** Words whose work has come back in the turn that ends now. Each mark is given once, and only when that could be written down. */
export async function remindsOf(owing: Owing, said: readonly Said[], thread: string): Promise<Owed[]> {
  const due: Owed[] = [];
  for (const one of await unanswered(owing, said, ['replied', 'reminded'])) {
    if (await noteTalk(owing.talks, { at: owing.now(), mark: one.mark, thread, turn: null, delivery: 'reminded' }) === 'written') due.push(one);
  }
  return due;
}

/** The latest marks of this thread that had work and still have no later answer. */
export async function openWords(owing: Owing, threads: Pick<Threads, 'gaveAway'>, thread: string): Promise<string[]> {
  const since = new Date(Date.parse(owing.now()) - KEPT).toISOString();
  const into = await threadsIn(owing.brought);
  if (typeof into === 'string') return [];
  const recent = new Set(into.filter((one) => one.thread === thread && latest(one.at, since) === one.at).map(({ mark }) => mark));
  if (recent.size === 0) return [];
  const said = await threads.gaveAway(thread, since);
  if (said === 'could not ask') return [];
  return (await unanswered(owing, said, ['replied'])).map(({ mark }) => mark).filter((mark) => recent.has(mark)).slice(-MOST);
}

/** Writes down that the agent has written a later answer to this mark. */
export const noteReplied = (owing: Owing, mark: string, thread: string) => noteTalk(owing.talks, { at: owing.now(), mark, thread, turn: null, delivery: 'replied' });

/** How many threads here the page could show now, and when the carrier last read them for it. */
export async function shownHere({ threads, settings, now }: { threads: Pick<Threads, 'facts'>; settings: Pick<FileStore, 'get'>; now(): string }): Promise<{ open: number | null; read: string | null }> {
  const [facts, lies] = [await threads.facts(null), await settings.get(LISTED)];
  return { open: facts === 'could not ask' ? null : listable(facts, now()).length, read: typeof lies === 'string' ? null : readListed(lies.text) };
}
