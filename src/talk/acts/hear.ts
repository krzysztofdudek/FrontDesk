import { done, refuse, type Result } from '../../shared/domain/result.ts';
import type { Brought } from '../domain/book.ts';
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
