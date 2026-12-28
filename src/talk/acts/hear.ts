import { done, refuse, type Result } from '../../shared/domain/result.ts';
import type { Brought, Line, Replied } from '../domain/book.ts';
import { heardIn, type Turn } from '../domain/agents.ts';
import { byMark, threadOf } from '../domain/book.ts';
import type { Talk } from './say.ts';

/** Takes what the carrier read in the thread of the coordinator, each thing once. A clock that runs ahead there would hide what comes later, so nothing is younger than now. */
export const hear = (talk: Talk, all: readonly Brought[], { now, isFull }: { now: string; isFull: boolean }): Promise<Result<null>> => talk.decide((book) => {
  const known = new Set(book.told.map(({ id }) => id));
  const more = all.filter(({ id }, n) => !known.has(id) && all.findIndex((one) => one.id === id) === n);
  return more.length > 0 && isFull ? refuse('no-room') : done(more.map(({ by, id, at, text, files }) => ({ kind: by, at: at > now ? now : at, id, text, files })));
});
/** The coordinator puts a text into the talk by itself, outside every turn. The same call puts it there once. */
export const tell = (talk: Talk, { id, text }: { id: string; text: string }, { now, isFull }: { now: string; isFull: boolean }): Promise<Result<null>> => talk.decide((book) => {
  const same = book.told.find((one) => one.id === id);
  return same ? same.text === text ? done([]) : refuse('other-call') : isFull ? refuse('no-room') : done([{ kind: 'told', at: now, id, text }]);
});

/** Writes down that the turns which got words have ended, each way once. `on`: the computer that says it, and `lead`: that of the coordinator. */
export const ends = (talk: Talk, turns: readonly Turn[], { on, thread, lead, now }: { on: string; thread: string; lead: string | null; now: string }): Promise<Result<null>> => talk.decide((book) => done(heardIn(book, turns, { on, thread, lead, now })));

const sumsOf = (files: Replied['files']) => files.map(({ sha256 }) => sha256).join(' ');

/** What an agent wrote to words after their turn, from the thread that got them or the one that took its place. The same call puts it there once. */
export const replied = (talk: Talk, { mark, words, files, thread, id }: { mark: string; words: string; files: Replied['files']; thread: { id: string; title: string } | undefined; id: string }, { on, lead, now, isFull, isOpen }: { on: string; lead: { on: string; title: string } | null; now: string; isFull: boolean; /** Whether the thread that got the words is still there. */ isOpen(thread: string): boolean }): Promise<Result<null>> => talk.decide((book): Result<readonly Line[]> => {
  const one = byMark(book, mark);
  const its = one && threadOf(one, lead);
  if (!one || !its || its.on !== on) return refuse('gone');
  if (!thread || (thread.id !== its.thread && (thread.title !== its.title || isOpen(its.thread)))) return refuse('not-yours');
  const same = book.replied.find((each) => each.id === id);
  if (same) return same.mark === mark && same.text === words && sumsOf(same.files) === sumsOf(files) ? done([]) : refuse('other-call');
  return isFull ? refuse('no-room') : done([{ kind: 'replied', at: now, id, mark, text: words, files }]);
});
