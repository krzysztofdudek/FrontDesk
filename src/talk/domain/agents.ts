import { earliest, later, MINUTE } from '../../shared/domain/moment.ts';
import { byMark, markIn, threadOf, type Book, type Line } from './book.ts';

/** A thread as the list of its computer has it. */
export type Row = { id: string; title: string; group: { id: string; name: string } | null; project: string | null; lead: boolean; child: boolean; closed: boolean; working: string | null; asks: boolean; talked: string | null };
type Written = { id: string; at: string; text: string };
export type Turn = {
  id: string; state: 'waits' | 'held' | 'cancelled' | 'works' | 'asks' | 'ended' | 'stopped'; since: string;
  said: readonly { id: string; at: string; by: 'page' | 'typed' | 'maya'; mark: string | null; text: string | null; answered?: boolean }[];
  last: Written | null; before: Written | null;
};
export type Read = { turns: readonly Turn[]; earlier: boolean; at: string; /** As the list had it when the turns came, which a closed thread stands in no more. */ title?: string | undefined };
/** What the computers have said of their threads. It is in memory alone. `talks`: those that let the page talk, each with the id that T3 gave it. */
export type Memory = { talks: ReadonlyMap<string, string>; lists: ReadonlyMap<string, { rows: readonly Row[]; at: string }>; reads: ReadonlyMap<string, Read> };
export const FORGOTTEN: Memory = { talks: new Map(), lists: new Map(), reads: new Map() };
export const keyOf = (on: string, thread: string) => JSON.stringify([on, thread]);

/** So many bytes of turns are kept, and the oldest go first. */
const KEPT_MOST = 20_000_000;
const sizeOf = (read: Read) => new TextEncoder().encode(JSON.stringify(read.turns)).length;

/** A computer that no longer says that it lets the page talk takes all that it said with it. */
export function listens(memory: Memory, on: string, environment: string | null): Memory {
  const talks = new Map(memory.talks);
  if (environment !== null) return { ...memory, talks: talks.set(on, environment) };
  talks.delete(on);
  const lists = new Map(memory.lists);
  lists.delete(on);
  return { talks, lists, reads: new Map([...memory.reads].filter(([key]) => (JSON.parse(key) as string[])[0] !== on)) };
}
export const listed = (memory: Memory, on: string, rows: readonly Row[], at: string): Memory => ({ ...memory, lists: new Map(memory.lists).set(on, { rows, at }) });
export function readIn(memory: Memory, key: string, read: Read, most = KEPT_MOST): Memory {
  const reads = new Map(memory.reads);
  reads.delete(key);
  reads.set(key, read);
  let size = [...reads.values()].reduce((sum, one) => sum + sizeOf(one), 0);
  for (const [old, one] of reads) { if (size <= most) break; reads.delete(old); size -= sizeOf(one); }
  return { ...memory, reads };
}
export const rowIn = (memory: Memory, on: string, thread: string) => memory.lists.get(on)?.rows.find(({ id }) => id === thread) ?? null;

/** Whether a computer may say what stands in this thread: it was in its list, words named it, or words went into it, which the disk says after a restart. */
export const isTheirThread = (memory: Memory, book: Book, on: string, thread: string, lead: { on: string; title: string } | null, area: string | null) =>
  rowIn(memory, on, thread) !== null || book.words.some((one) => one.area === area && one.to?.on === on && one.to.id === thread) || book.words.some((one) => { const its = one.area === area && one.post.state === 'ended' ? threadOf(one, lead) : null; return its?.on === on && its.thread === thread; });

/** The lines that say which of the words in these turns now have an end to their turn. */
export function heardIn(book: Book, turns: readonly Turn[], { on, thread, lead, now, area }: { on: string; thread: string; lead: string | null; now: string; area: string | null }): Line[] {
  const lines: Line[] = [];
  for (const turn of turns) {
    if (turn.state !== 'ended' && turn.state !== 'stopped' && turn.state !== 'cancelled') continue;
    for (const { by, mark: said, answered } of turn.said) {
      const mark = said === null ? null : markIn(said, area);
      const one = by === 'page' && mark !== null ? byMark(book, mark) : null;
      if (!one || mark === null || (one.to?.on ?? lead) !== on) continue;
      const [end, message] = [answered ? 'answered' as const : turn.state, turn.last?.id ?? null];
      if ([...book.heard, ...lines.filter((line) => line.kind === 'heard')].some((each) => each.mark === mark && each.end === end && each.message === message)) continue;
      lines.push({ kind: 'heard', at: earliest(turn.since, now), mark, message, end, thread, on });
    }
  }
  return lines;
}

const isThreadId = (one: string) => one.trim() !== '' && one.length <= 200;
/** So long the desk asks for the turns of words whose turn is not known to have ended. */
const ASKED_MS = 7 * 24 * 60 * MINUTE;
/** The threads of a computer whose turns the desk asks for: those open on a page, and those with words that have no known end. */
export function wanted(book: Book, open: readonly { on: string; thread: string }[], { on, lead, now, area }: { on: string; lead: { on: string; title: string } | null; now: string; area: string | null }): string[] {
  const unended = book.words.flatMap((one) => {
    if (one.area !== area) return [];
    const its = threadOf(one, lead) ?? (one.to === null && lead ? { on: lead.on, thread: null } : null);
    const isDone = one.post.state === 'taken-back' || one.post.lost !== null || book.heard.some((each) => each.mark === one.mark && each.end !== 'stopped');
    return its?.on !== on || its.thread === null || isDone || later(one.at, ASKED_MS) <= now ? [] : [its.thread];
  });
  /** A page may name anything, and a computer refuses the whole reply for one thread that no reply can carry. */
  return [...new Set([...open.filter((one) => one.on === on).map(({ thread }) => thread), ...unended])].filter(isThreadId).slice(0, 100);
}

/** How a thread stands for words, as its computer says beside what was said there. */
export type Standing = { is: 'open' | 'archived' } | { is: 'newer'; thread: string };
/** What the header of such a call says, spaces between: the thread, how it stands and, for `newer`, the thread that took its place. */
export function standingSaid(said: string | undefined): { thread: string; standing: Standing } | null {
  const [thread = '', is, newer = ''] = (said ?? '').split(' ');
  if (thread === '') return null;
  if (is === 'open' || is === 'archived') return { thread, standing: { is } };
  return is === 'newer' && newer !== '' ? { thread, standing: { is, thread: newer } } : null;
}
