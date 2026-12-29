import type { Signed, Text } from '../../people/offers.ts';
import { isMoved, moved, posted, type Became, type Post } from '../../shared/domain/letter.ts';
import { between, MINUTE } from '../../shared/domain/moment.ts';
import { afterAlarm, type Alarm, type AlarmLine } from './alarm.ts';

/** The thread that words name, and the computer where it works. */
export type To = { id: string; title: string; on: string };
/** What a person wrote, with the signature under it, and how far the letter with it has come. `to` is null for words to the coordinator. `area`: that of the computer of the thread, or null for the area of the page. `mark`: the name of the letter, with the area behind it for another one. */
export type Words = { person: string; id: string; mark: string; area: string | null; text: Text; signed: Signed; at: string; to: To | null; post: Post };
/** That the turn which got words has ended. What the agent wrote stays in T3. */
export type Heard = { at: string; mark: string; message: string | null; end: 'ended' | 'stopped' | 'cancelled' | 'answered'; thread: string; on: string };
/** What an agent wrote to words after their turn. */
export type Replied = { at: string; id: string; mark: string; text: string; files: Text['files'] };
/** What came from the thread of the coordinator. `typed`: the person typed it there, and no key signed it. `answered`: the last message of a turn in which they wrote. `told`: the coordinator put it into the talk by itself. */
export type Told = { by: 'typed' | 'answered' | 'told'; id: string; at: string; text: string; files: readonly string[] };
export type Brought = Omit<Told, 'by'> & { by: 'typed' | 'answered' };
export type Line = AlarmLine
  | { kind: 'said'; at: string; id: string; person: string; text: Text; signed: Signed }
  | { kind: 'wrote'; at: string; id: string; person: string; text: Text; signed: Signed; to: To }
  | ({ kind: 'heard' } & Heard)
  | ({ kind: 'replied' } & Replied)
  /** Written before words went as letters. */
  | { kind: 'got'; at: string; person: string; id: string }
  /** Once written while a person could ask for them once more. Words to a thread of another area stand under this kind, for the version before reads it and passes over it. */
  | { kind: 'again'; at: string; person: string; id: string; apart?: { area: string; text: Text; signed: Signed; to: To } }
  | ({ kind: 'letter'; person: string; id: string } & Became)
  | { kind: 'told'; at: string; id: string; text: string }
  | { kind: 'typed' | 'answered'; at: string; id: string; text: string; files: readonly string[] };
export type Book = { words: readonly Words[]; told: readonly Told[]; heard: readonly Heard[]; replied: readonly Replied[]; /** What is wrong and what was, the oldest first. */ alarms: readonly Alarm[] };
/** The thread in which words stand or are to stand, or null where nothing says it yet. Words that moved stay in the talk where they were written. */
export function threadOf({ to, post }: Words, lead: { on: string; title: string } | null): { on: string; thread: string; title: string } | null {
  const there = post.thread && !isMoved(post) ? post.thread : null;
  if (to) return { on: to.on, thread: there?.id ?? to.id, title: there?.title ?? to.title };
  return lead && there ? { on: lead.on, thread: there.id, title: there.title } : null;
}
export const EMPTY: Book = { words: [], told: [], heard: [], replied: [], alarms: [] };

const change = (book: Book, { person, id }: { person: string; id: string }, how: (one: Words) => Partial<Words>): Book => ({ ...book, words: book.words.map((one) => one.person === person && one.id === id ? { ...one, ...how(one) } : one) });
/** A letter with words is counted in the area of its thread alone, or a gap would tell one area that another was written to. */
export const markIn = (mark: string, area: string | null) => area === null ? mark : `${mark} ${area}`;
/** What a computer of the area calls it. */
export const shownMark = (mark: string) => mark.split(' ')[0]!;
const wrote = (book: Book, one: Omit<Words, 'mark' | 'post'>): Book => ({ ...book, words: [...book.words, { ...one, mark: markIn(`W${book.words.filter(({ area }) => area === one.area).length + 1}`, one.area), post: posted(one.at) }] });
export function after(book: Book, line: Line): Book {
  switch (line.kind) {
    case 'said': case 'wrote': return wrote(book, { person: line.person, id: line.id, area: null, text: line.text, signed: line.signed, at: line.at, to: line.kind === 'wrote' ? line.to : null });
    case 'heard': { const { kind: _, ...heard } = line; return { ...book, heard: [...book.heard, heard] }; }
    case 'replied': { const { kind: _, ...replied } = line; return { ...book, replied: [...book.replied, replied] }; }
    case 'got': return change(book, line, ({ post }) => ({ post: { ...post, state: 'ended', at: line.at } }));
    case 'letter': return change(book, line, ({ post }) => ({ post: moved(post, line) }));
    case 'again': return line.apart ? wrote(book, { person: line.person, id: line.id, at: line.at, ...line.apart }) : book;
    case 'told': return { ...book, told: [...book.told, { by: 'told', id: line.id, at: line.at, text: line.text, files: [] }] };
    case 'typed': case 'answered': return { ...book, told: [...book.told, { by: line.kind, id: line.id, at: line.at, text: line.text, files: line.files }] };
    case 'alarm': case 'over': return { ...book, alarms: afterAlarm(book.alarms, line) };
  }
}
export const wordsIn = (book: Book, person: string, id: string) => book.words.find((one) => one.person === person && one.id === id) ?? null;
export const byMark = (book: Book, mark: string): Words | null => book.words.find((one) => one.mark === mark) ?? null;
/** Whether the coordinator still has to get them. What names a thread of its own never goes to the coordinator. */
export const isForCoordinator = ({ to, post }: Words) => to === null && post.state !== 'taken-back';
/** When it stood in the thread, or null. */
export const arrivedAt = ({ post }: Words) => post.state === 'ended' ? post.at : null;
/** Whether they lie here for so long that the page says what they wait for. Whoever comes for them later still brings them. */
export const waitsLong = (one: Words, now: string) => arrivedAt(one) === null && between(one.at, now) >= MINUTE;
/** The files of this person that no agent has yet. */
export const filesUnheard = (book: Book, isTheirs: (person: string) => boolean) => book.words.filter((one) => isTheirs(one.person) && one.post.state !== 'taken-back' && one.post.lost === null && arrivedAt(one) === null).flatMap(({ text }) => text.files);
/** The files of the words that a computer brings: those for a thread on it, of its area, and those for the coordinator where that works. */
export const filesFor = (book: Book, on: string, area: string | null, isCoordinators: boolean) => book.words.filter(({ to, area: its, post }) => post.state !== 'taken-back' && (to ? to.on === on && its === area : isCoordinators)).map(({ text }) => text.files);
/** The files that a person sent or an agent sent to their words: what their page may open. */
export function filesOfTalk(book: Book, isTheirs: (person: string) => boolean) {
  const theirs = new Map(book.words.flatMap((one) => isTheirs(one.person) ? [[one.mark, one] as const] : []));
  return [...[...theirs.values()].flatMap(({ text }) => text.files), ...book.replied.filter(({ mark }) => theirs.has(mark)).flatMap(({ files }) => files)];
}
/** Until when the thread of the coordinator has been read, or null when nothing came from there yet. */
export const readUntil = (book: Book): string | null => book.told.reduce<string | null>((last, { by, at }) => by !== 'told' && (last === null || at > last) ? at : last, null);
