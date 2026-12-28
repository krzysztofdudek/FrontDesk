import type { Signed, Text } from '../../people/offers.ts';
import { moved, posted, type Became, type Post } from '../../shared/domain/letter.ts';
import { between, MINUTE } from '../../shared/domain/moment.ts';
import { afterAlarm, type Alarm, type AlarmLine } from './alarm.ts';

/** What a person wrote to the coordinator, with the signature under it, and how far the letter with it has come. */
export type Words = { person: string; id: string; text: Text; signed: Signed; at: string; post: Post };
/** What came from the thread of the coordinator. `typed`: the person typed it there, and no key signed it. `answered`: the last message of a turn in which they wrote. `told`: the coordinator put it into the talk by itself. */
export type Told = { by: 'typed' | 'answered' | 'told'; id: string; at: string; text: string; files: readonly string[] };
export type Brought = Omit<Told, 'by'> & { by: 'typed' | 'answered' };
export type Line = AlarmLine
  | { kind: 'said'; at: string; id: string; person: string; text: Text; signed: Signed }
  /** Written before words went as letters. */
  | { kind: 'got'; at: string; person: string; id: string }
  /** Written while a person could ask for them once more. It changed nothing. */
  | { kind: 'again'; at: string; person: string; id: string }
  | ({ kind: 'letter'; person: string; id: string } & Became)
  | { kind: 'told'; at: string; id: string; text: string }
  | { kind: 'typed' | 'answered'; at: string; id: string; text: string; files: readonly string[] };
export type Book = { words: readonly Words[]; told: readonly Told[]; /** What is wrong and what was, the oldest first. */ alarms: readonly Alarm[] };
export const EMPTY: Book = { words: [], told: [], alarms: [] };

const change = (book: Book, { person, id }: { person: string; id: string }, how: (one: Words) => Partial<Words>): Book => ({ ...book, words: book.words.map((one) => one.person === person && one.id === id ? { ...one, ...how(one) } : one) });
export function after(book: Book, line: Line): Book {
  switch (line.kind) {
    case 'said': return { ...book, words: [...book.words, { person: line.person, id: line.id, text: line.text, signed: line.signed, at: line.at, post: posted(line.at) }] };
    case 'got': return change(book, line, ({ post }) => ({ post: { ...post, state: 'ended', at: line.at } }));
    case 'letter': return change(book, line, ({ post }) => ({ post: moved(post, line) }));
    case 'again': return book;
    case 'told': return { ...book, told: [...book.told, { by: 'told', id: line.id, at: line.at, text: line.text, files: [] }] };
    case 'typed': case 'answered': return { ...book, told: [...book.told, { by: line.kind, id: line.id, at: line.at, text: line.text, files: line.files }] };
    case 'alarm': case 'over': return { ...book, alarms: afterAlarm(book.alarms, line) };
  }
}
export const wordsIn = (book: Book, person: string, id: string) => book.words.find((one) => one.person === person && one.id === id) ?? null;
/** The name of a letter with words counts them from the first. */
export const markOf = (n: number) => `W${n + 1}`;
export const byMark = (book: Book, mark: string): Words | null => book.words.find((_, n) => markOf(n) === mark) ?? null;
/** When it stood in the thread, or null. */
export const arrivedAt = ({ post }: Words) => post.state === 'ended' ? post.at : null;
/** Whether they lie here for so long that the page says what they wait for. Whoever comes for them later still brings them. */
export const waitsLong = (one: Words, now: string) => arrivedAt(one) === null && between(one.at, now) >= MINUTE;
/** The files of this person that the coordinator does not have yet. */
export const filesUnheard = (book: Book, isTheirs: (person: string) => boolean) => book.words.filter((one) => isTheirs(one.person) && arrivedAt(one) === null).flatMap(({ text }) => text.files);
/** Until when the thread of the coordinator has been read, or null when nothing came from there yet. */
export const readUntil = (book: Book): string | null => book.told.reduce<string | null>((last, { by, at }) => by !== 'told' && (last === null || at > last) ? at : last, null);
