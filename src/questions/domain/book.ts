import { isThereFor, mayConfirm, type Seer } from '../../people/offers.ts';
import { answered, type Calls, type Once } from '../../shared/domain/once.ts';
import { moved, posted, type Became, type Post } from '../../shared/domain/letter.ts';
import type { Thread } from '../../shared/domain/thread.ts';
import type { WentBackLine } from '../../shared/domain/went-back.ts';
import type { Asked } from '../forms/wire.ts';

/** `cites`: the letter of the answer to an earlier question because of which it was closed. `post`: the letter that tells whoever asked, where somebody else ended it. */
export type End = { at: string; why: string | null; quotes: string | null; cites: string | null; post: Post | null };
/** A question with where it was asked. `ended`: nobody asks it any more. `news`: the letter that tells the coordinator of it, where there is one. */
export type Question = { asked: Asked; on: string; thread: Thread | null; ended: End | null; news: Post | null };
export type Line =
  | { kind: 'asked'; at: string; once: Once; question: Asked; thread: Thread | null; tells: boolean }
  /** The same thread asked the same once more, and heard of the question that it had. */
  | { kind: 'same'; at: string; once: Once; item: string }
  | { kind: 'changed'; at: string; once: Once; question: Asked }
  | { kind: 'withdrawn'; at: string; once: Once; item: string; why: string | null; quotes: string | null; /** A line from before a desk could say so has none of the three: whoever asked took it back, and nobody was told. */ cites?: string | null; tells?: boolean; /** Up to 0.1.5 a question could go to another desk, and one that did is over here. */ crossing?: boolean }
  /** What became of the letter that says that somebody else ended it. */
  | ({ kind: 'closing'; item: string } & Became)
  | ({ kind: 'news'; item: string } & Became)
  /** The desk went back to a copy, and all that stands before this line was in it. */
  | WentBackLine;
/** What a call was answered with: the question that it made. */
export type Gives = { item: string; print: string; since: string };
export type Book = { questions: ReadonlyMap<string, Question>; calls: Calls<Gives>; /** The highest number that was given out in each area. */ last: ReadonlyMap<string, number>; /** The last time that this desk went back to a copy, or null. */ back: WentBackLine | null };
export const EMPTY: Book = { questions: new Map(), calls: new Map(), last: new Map(), back: null };

const questionIn = (book: Book, item: string): Question | null => book.questions.get(item) ?? null;
/** The question of this number for whoever asks: null for one that is not there for them, as for one that never was. */
export function questionFor(who: Seer, book: Book, item: string): Question | null { const one = questionIn(book, item); return one && isThereFor(who, one.asked) ? one : null; }
/** The question of this number, of another area, for a computer that may carry out the consents there. */
export const consentFor = (who: Seer, book: Book, item: string): Question | null => { const one = questionIn(book, item); return one && mayConfirm(who, one.asked.area) ? one : null; };
/** The number of the next question of the area of this computer, whose row begins at `first`. Null when another area has it, for no number is given out twice. */
export function nextFor({ area }: Seer, book: Book, first: number): number | null {
  const next = Math.max((book.last.get(area ?? '') ?? 0) + 1, first);
  return questionIn(book, `${next}`) === null ? next : null;
}
/** Those for whoever asks that nobody has taken back. Whether one is answered, the answers know. */
export const openFor = (who: Seer, book: Book): readonly Question[] => [...book.questions.values()].filter(({ asked, ended }) => ended === null && isThereFor(who, asked));
/** Whether a return of the desk ended it. Nobody gave a reason, and no other line looks like that. */
export const isEndedByReturn = ({ why, quotes, cites, post }: End) => why === null && quotes === null && cites === null && post !== null;
/** The name of the letter that says that this one was closed, and the question that such a name means. */
export const closingOf = (item: string) => `C${item}`;
export const closedBy = (mark: string): string | null => /^C(\d+)$/.exec(mark)?.[1] ?? null;
/** The question about which a letter to its asker is, or null for one that goes to the coordinator. */
export const itemOf = (mark: string): string | null => closedBy(mark) ?? /^(\d+)\//.exec(mark)?.[1] ?? null;
export const isNews = (mark: string) => /^Q\d+$/.test(mark);
export const newsOf = (item: string) => `Q${item}`;

const change = (book: Book, item: string, how: (one: Question) => Question): Book => { const one = book.questions.get(item); return one ? { ...book, questions: new Map(book.questions).set(item, how(one)) } : book; };
const heard = (book: Book, once: Once, one: Gives | undefined): Book => one ? { ...book, calls: answered(book.calls, once, { item: one.item, print: one.print, since: one.since }) } : book;
export function after(book: Book, line: Line): Book {
  switch (line.kind) {
    case 'asked': {
      const { question, once, thread, at, tells } = line;
      return heard({ ...book, last: new Map(book.last).set(question.area, Math.max(book.last.get(question.area) ?? 0, Number(question.item))), questions: new Map(book.questions).set(question.item, { asked: question, on: once.on, thread, ended: null, news: tells === true ? posted(at) : null }) }, once, question);
    }
    case 'same': return heard(book, line.once, questionIn(book, line.item)?.asked);
    /** In the same place of the list, with the hour of its new wording. */
    case 'changed': return heard(change(book, line.question.item, (one) => ({ ...one, asked: line.question })), line.once, line.question);
    case 'withdrawn': return heard(change(book, line.item, (one) => ({ ...one, ended: { at: line.at, why: line.why, quotes: line.quotes, cites: line.cites ?? null, post: line.tells === true ? posted(line.at) : null } })), line.once, questionIn(book, line.item)?.asked);
    case 'closing': return change(book, line.item, (one) => ({ ...one, ended: one.ended && { ...one.ended, post: one.ended.post && moved(one.ended.post, line) } }));
    case 'news': return change(book, line.item, (one) => ({ ...one, news: one.news && moved(one.news, line) }));
    /** A call that comes again is a new one from here on. */
    case 'went-back': return { ...book, calls: new Map(), back: line };
  }
}

const weights = new WeakMap<object, number>();
/** How many bytes of words this is. What was once weighed stays as it is, so nothing is weighed twice. */
function weightOf(one: object): number {
  const known = weights.get(one) ?? new TextEncoder().encode(JSON.stringify(one)).length;
  weights.set(one, known);
  return known;
}
/** What this computer keeps here with its open questions: how many, how many bytes of words, and how many bytes of files, each file once. */
export function keptFor(who: Seer, book: Book) {
  const mine = openFor(who, book).filter((one) => one.on === who.computer);
  const files = new Map(mine.flatMap(({ asked }) => asked.shown.files.map(({ sha256, bytes }) => [sha256, bytes] as const)));
  return { questions: mine.length, words: mine.reduce((sum, { asked }) => sum + weightOf(asked), 0), files };
}
export const wordsOf = (asked: Asked) => weightOf(asked);
