import type { Seer } from '../../people/offers.ts';
import { openBook, type Kept } from '../../shared/acts/open-book.ts';
import { moved, type Became } from '../../shared/domain/letter.ts';
import { before, type Once } from '../../shared/domain/once.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import type { Thread } from '../../shared/domain/thread.ts';
import { isInCopy } from '../../shared/domain/went-back.ts';
import type { Journal } from '../../shared/ports/journal.ts';
import { after, EMPTY, keptFor, nextFor, openFor, questionFor, wordsOf, type Book, type Gives, type Line, type Question as Standing } from '../domain/book.ts';
import { isFinal, printed, printOf } from '../domain/question.ts';
import { readLine, writeLine } from '../forms/questions.ts';
import type { Asked, CallOf, Question } from '../forms/wire.ts';

export type Questions = Kept<Book, Line>;
/** What the desk may keep for one computer: so many open questions, so many bytes of words, and so many of files. */
export const MOST = { questions: 300, words: 5_000_000, files: 500_000_000 };
/** What a question is judged by. `desk` is the name of this one. The numbers of the area begin at `first` and end before `until`, where the row of another area begins. `runs` whoever runs the page, `people` those to whom the area is open, `tells` whether a coordinator hears of each question. */
export type Around = { desk: string; first: number; until: number | null; runs: string; people: ReadonlySet<string>; tells: boolean; now: string; /** Whether somebody has answered this wording. */ isAnswered(asked: Asked): boolean; /** The disk takes nothing new. */ isFull?: boolean; most?: typeof MOST | undefined };

function fits(who: Seer, book: Book, asked: Asked, instead: Asked | null, most: typeof MOST): Result<null> {
  const { questions, words, files } = keptFor(who, book);
  if (instead === null && questions >= most.questions) return refuse('full');
  if (words + wordsOf(asked) - (instead ? wordsOf(instead) : 0) > most.words) return refuse('full');
  for (const { sha256, bytes } of asked.shown.files) files.set(sha256, bytes);
  return [...files.values()].reduce((sum, bytes) => sum + bytes, 0) > most.files ? refuse('no-room') : done(null);
}
/** Whose lead asks, when it is not the lead of this project. */
const asksFor = (thread: Thread | null, project: string) => thread === null || thread.title.startsWith(project) ? null : thread.title;
/** What this thread asks already, word for word, and nobody has answered. */
const askedBefore = (who: Seer, book: Book, { id }: Thread, wanted: Asked) => openFor(who, book).find(({ asked, thread }) => thread?.id === id && asked.for === wanted.for && asked.print === printOf({ ...wanted, item: asked.item, since: asked.since }));
const isDue = ({ by }: Question, now: string) => by === null || by > now;

/** Decides by the book as it is when this call has its turn, and gives what the call is answered with. */
export async function once(questions: Questions, who: Seer, call: Once, how: (book: Book) => Result<Line & { once: Once }>): Promise<Result<Gives>> {
  if (call.on !== who.computer) return refuse('not-yours');
  const came = await questions.decide((book) => {
    const known = before(book.calls, call);
    if (!known.ok) return known;
    if (known.value) return done([]);
    const line = how(book);
    return line.ok ? done([line.value]) : line;
  });
  if (!came.ok) return came;
  const known = before(questions.book.calls, call);
  return known.ok ? known.value ? done(known.value.gives) : refuse('no-disk') : known;
}

/** Takes a question in. Its files are here already. */
export const ask = (questions: Questions, who: Seer, call: Once, { project, thread, for: person, question }: CallOf<'ask'>, { desk, first, until, runs, people, tells, now, isAnswered, isFull = false, most = MOST }: Around): Promise<Result<Gives>> => once(questions, who, call, (book) => {
  /** A text that names nobody waits for whoever runs the page, for somebody has to be able to sign it. */
  const signs = person ?? (question.kind === 'consent' ? runs : null);
  if (signs !== null && !people.has(signs)) return refuse('bad-call:for');
  if (!isDue(question, now)) return refuse('bad-call:question.by');
  const { area } = who;
  if (area === null) return refuse('not-yours');
  const item = nextFor(who, book, first);
  /** A number that is taken is refused with the same word as a row that is full, or this would tell of another area. */
  if (item === null || (until !== null && item >= until)) return refuse('full');
  const asked = printed({ desk, area, item: `${item}`, project, kind: question.kind, since: now, asks: asksFor(thread, project), for: signs, shown: question });
  const same = thread && askedBefore(who, book, thread, asked);
  if (same && !isAnswered(same.asked)) return done({ kind: 'same', at: now, once: call, item: same.asked.item });
  if (isFull) return refuse('no-room');
  const room = fits(who, book, asked, null, most);
  return room.ok ? done({ kind: 'asked', at: now, once: call, question: asked, thread, tells }) : room;
});
/** The same computer, and the thread that asked or one with its title: that one took its place. */
export const isAsker = ({ on, thread }: Standing, call: Once, by: Thread | null) => on === call.on && (thread === null ? by === null : by !== null && (by.id === thread.id || by.title === thread.title));
/** A new wording. `isHeld`: an answer to the one before is here that its agent has not seen. */
export const change = (questions: Questions, who: Seer, call: Once, { item, print, thread, question }: CallOf<'change'>, { now, isHeld, isFull = false, most = MOST }: Pick<Around, 'now' | 'most' | 'isFull'> & { isHeld(asked: Asked): boolean }): Promise<Result<Gives>> => once(questions, who, call, (book) => {
  const one = questionFor(who, book, `${item}`);
  if (!one || one.ended) return refuse('gone');
  if (!isAsker(one, call, thread)) return refuse('not-yours');
  if (one.asked.print !== print) return refuse('changed');
  if (isHeld(one.asked)) return refuse('answered');
  /** An answer to it orders nothing any more, whatever it asks for from now on. */
  if (isFinal({ ...one.asked, kind: question.kind, shown: question }) && isInCopy(book.back, item)) return refuse('went-back');
  if (!isDue(question, now)) return refuse('bad-call:question.by');
  if (isFull) return refuse('no-room');
  const { print: _, ...before } = one.asked;
  const asked = printed({ ...before, kind: question.kind, since: now, shown: question });
  const room = fits(who, book, asked, one.asked, most);
  return room.ok ? done({ kind: 'changed', at: now, once: call, question: asked }) : room;
});
/** What became of the letter that tells the coordinator of a question. */
export const carried = (questions: Questions, who: Seer, item: string, became: Became): Promise<Result<null>> =>
  questions.decide((book) => { const news = questionFor(who, book, item)?.news; return !news ? refuse('gone') : done(moved(news, became) === news ? [] : [{ kind: 'news', item, ...became }]); });

export const openQuestions = (journal: Journal): Promise<Result<Questions>> => openBook(journal, { empty: EMPTY, after, write: writeLine, read: readLine });
