import type { Once } from '../../shared/domain/once.ts';

/** A line of `people.jsonl`. Only `read` is written now. A version before wrote all the others too, and of them only the ends of keys say anything. */
export type Line =
  | { kind: 'read'; at: string; person: string; news: string }
  | { kind: 'end'; at: string; key: string; end: object }
  | { kind: 'digits'; at: string; person: string; sum: string; until: string; taken: readonly string[]; call: Once }
  | { kind: 'person' | 'key' | 'let-in' | 'wrong' | 'away' | 'compared' | 'thrown' | 'gone' | 'mine' | 'device' | 'expects' | 'second-key' | 'wrong-digits' | 'first-key'; at: string; readonly [name: string]: unknown };

/** `read`: of each piece of news who has read it, and when. `ended`: the keys that somebody has ended, under which nothing leaves the desk any more. */
export type Book = { read: ReadonlyMap<string, ReadonlyMap<string, string>>; ended: ReadonlySet<string> };
export const EMPTY: Book = { read: new Map(), ended: new Set() };

export function after(book: Book, line: Line): Book {
  switch (line.kind) {
    case 'read': return { ...book, read: new Map(book.read).set(line.news, new Map(book.read.get(line.news)).set(line.person, line.at)) };
    case 'end': return { ...book, ended: new Set([...book.ended, line.key]) };
    /** The keys for which a new first one was asked ended with that. */
    case 'digits': return { ...book, ended: new Set([...book.ended, ...line.taken]) };
    default: return book;
  }
}
export const isEnded = ({ ended }: Book, key: string): boolean => ended.has(key);
