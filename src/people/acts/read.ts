import type { Kept } from '../../shared/acts/open-book.ts';
import { done, type Result } from '../../shared/domain/result.ts';
import type { Book, Line } from '../domain/book.ts';
import type { Seer } from '../domain/may.ts';

export type People = Kept<Book, Line>;

export const read = (people: People, who: Seer, news: string, now: string): Promise<Result<null>> =>
  people.decide((book) => done(book.read.get(news)?.has(who.name ?? '') ? [] : [{ kind: 'read', at: now, person: who.name ?? '', news }]));
