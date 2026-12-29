import { asAsked } from './handed.ts';
import type { Signed, Text } from '../../people/offers.ts';
import type { Asked } from '../../questions/offers.ts';
import { moved, posted, type Became, type Post } from '../../shared/domain/letter.ts';
import { answered as answeredCall, type Calls, type Once } from '../../shared/domain/once.ts';
import { isInCopy, LETTERS_ON, minutesOf, type WentBackLine } from '../../shared/domain/went-back.ts';
import { hasAnswered, held, isGone, isInDoubt, isUnsaid, KEY_ENDED, refusedAt, sentAt, takenBack, type First, type Way } from './state.ts';

/** An answer as a person gave it, with the question that they saw. */
export type Given = { id: string; person: string; question: Asked; text: Text; signed: Signed; about: number | null; /** The name of the answer whose place it takes. */ instead: string | null };
export type Answer = Given & { at: string; way: Way; before: Answer | null; opened: boolean };
export type Later = { person: string; item: string; title: string; at: string; until: string; /** The letter that tells whoever asked, where there is one. */ letter: { n: number; post: Post } | null };

/** In the place of an hour: until the person sits at a computer. */
export const UNTIL_THERE = 'computer';

type Named = { at: string; person: string; id: string };
export type Line =
  | { kind: 'given'; at: string; answer: Given; until: string }
  | { kind: 'refused'; at: string; answer: Given; code: string; first: First | null }
  | ({ kind: 'sent'; n: number } & Named)
  /** What became of its letter, or of the one that says that it was taken back. */
  | ({ kind: 'letter'; back: boolean } & Became & Named)
  | ({ kind: 'back'; n: number | null } & Named)
  /** Its key ended before a computer had fetched it. */
  | ({ kind: 'unsaid' } & Named)
  | ({ kind: 'late' } & Named) | ({ kind: 'opened' } & Named)
  | ({ kind: 'used'; once: Once; what: string } & Named)
  /** The same by a computer of another area. */
  | ({ kind: 'used-there'; area: string; once: Once; what: string } & Named)
  | ({ kind: 'done'; once: Once; known: boolean } & Named)
  /** A version before 0.1.20 passes over `settled`, and the question waits again there. */
  | ({ kind: 'replied'; once: Once; words: string; settled?: true } & Named)
  | { kind: 'later'; at: string; person: string; item: string; title: string; until: string }
  /** Whoever asked is told of it, and what became of that letter. */
  | { kind: 'later-told'; at: string; person: string; item: string; n: number }
  | ({ kind: 'later-letter'; person: string; item: string; n: number } & Became)
  | { kind: 'now'; at: string; person: string; item: string }
  /** What a person did at the desk of another area, from when each area had a desk of its own. Nobody writes it any more, and it says nothing of an answer here. */
  | { kind: 'note'; at: string; person: string; id: string; area: string; what: string }
  /** The doubt about the page on which it was signed is over, and what became of the letter that says so. */
  /** With `stands` the person has nothing more to say. A version before 0.1.20 reads this line as that doubt, and its letter says that the answer counts. */
  | ({ kind: 'clear'; n: number; stands?: true } & Named) | ({ kind: 'clear-letter' } & Became & Named)
  /** The desk went back to a copy, and all that stands before this line was in it. */
  | WentBackLine;

export type Book = { answers: readonly Answer[]; later: readonly Later[]; /** How many letters there were about each question. */ letters: ReadonlyMap<string, number>; calls: Calls<null>; /** Each time that this desk went back to a copy. */ backs: readonly WentBackLine[]; /** The answers that the last of these copies held, by their names. None of them orders anything any more. */ copied: ReadonlySet<string> };
export const EMPTY: Book = { answers: [], later: [], letters: new Map(), calls: new Map(), backs: [], copied: new Set() };

const isOne = ({ person, id }: { person: string; id: string }) => (one: Answer) => one.person === person && one.id === id;
export const answerIn = (book: Book, person: string, id: string) => book.answers.find(isOne({ person, id })) ?? null;
/** An answer with those whose place it took. */
const chainOf = (one: Answer): readonly Answer[] => one.before ? [one, ...chainOf(one.before)] : [one];
const named = ({ id, person }: { id: string; person: string }) => `${id} ${person}`;
type Placed = { one: Answer; /** The one that came in its place, also when that never left the desk and gave the place back. */ next: Answer | null; /** The one that took its place for good. */ by: Answer | null };
/** Every answer, or every one to one question, each once. One stands here twice when it holds again: by itself, and behind the one that was to take its place. */
export function placedIn({ answers }: Book, item: string | null = null): readonly Placed[] {
  const all = new Map<string, Placed>();
  for (const last of answers) {
    if (item !== null && last.text.item !== item) continue;
    let next: Answer | null = null;
    for (const one of chainOf(last)) {
      const name = named(one);
      if (next !== null || !all.has(name)) all.set(name, { one, next, by: next && next.way.state !== 'refused' && !isGone(next.way) ? next : null });
      next = one;
    }
  }
  return [...all.values()];
}
export const everyAnswer = (book: Book): readonly Answer[] => placedIn(book).map(({ one }) => one);
/** An answer by the name that its page gave it, whoever gave it and whatever became of it. So it is known when it comes once more. */
export const answerNamed = (book: Book, id: string): Answer | null => placedIn(book).find(({ one }) => one.id === id)?.one ?? null;
/** The answer that stands at this wording of a question, whoever gave it. */
export const standingOf = (book: Book, { item, print }: { item: string; print: string }) => book.answers.findLast((one) => one.text.item === item && one.text.print === print && hasAnswered(one.way)) ?? null;
/** An answer by the name of its letter, or of a later one about it: that it was taken back, or that a doubt is over. `by` is the one that took its place. */
export function byMark(book: Book, mark: string): (Pick<Placed, 'one' | 'by'> & { about: 'answer' | 'back' | 'clear' }) | null {
  for (const { one, by } of placedIn(book, mark.split('/')[0])) {
    const { n, back, cleared } = one.way;
    const isIts = (its: number | null) => its !== null && mark === markOf(one, its);
    const about = isIts(n) ? 'answer' : isIts(back?.n ?? null) ? 'back' : isIts(cleared?.n ?? null) ? 'clear' : null;
    if (about) return { one, about, by };
  }
  return null;
}
/** Its act had begun when the person wanted it back, or something else in its place. They heard that it was too late, but whoever took it may never have heard the yes. */
export const isStopped = (book: Book, one: Answer): boolean => one.way.use !== null && (one.way.late || book.answers.some(({ text, way }) => way.state === 'refused' && way.code === 'used' && text.item === one.text.item && text.print === one.text.print));
export const markOf = ({ text }: Given, n: number) => `${text.item}/${n}`;
/** Where the letters to a question began anew after each return, also to one that had none yet: its thread may know of some that the desk has lost. */
const moveOf = (back: WentBackLine) => LETTERS_ON + minutesOf(back);
const lettersTo = ({ letters, backs }: Book, item: string) => letters.get(item) ?? backs.reduce((sum, back) => isInCopy(back, item) ? sum + moveOf(back) : sum, 0);
export const nextLetter = (book: Book, item: string) => lettersTo(book, item) + 1;
/** The last return, which says what is of the copy, or null. */
export const wentBack = ({ backs }: Book): WentBackLine | null => backs.at(-1) ?? null;
export const isOfTheCopy = (book: Book, one: Pick<Given, 'id' | 'person'>): boolean => book.copied.has(named(one));
/** Whether it orders something that can still be done by it once: words alone order nothing, a refusal neither, and what can be undone needs no such permission. */
export const orders = ({ text, question }: Given, isFinal: (one: Asked) => boolean) => text.pick !== null && isFinal(question) && !(question.kind === 'consent' && text.agreed === null);
/** What was put off, by the name of the letter that says so. */
export const laterByMark = (book: Book, mark: string): Later | null => book.later.find(({ item, letter }) => letter !== null && mark === `${item}/${letter.n}`) ?? null;
/** The answers whose agent was told to wait until it is clear what the page was. One in whose place another one stands is none of them. */
export const inDoubt = (book: Book): readonly Answer[] => placedIn(book).flatMap(({ one, next }) => next === null && isInDoubt(one.way) ? [one] : []);

/** Nobody needs more of it: it was taken back before its agent had it, or its person has seen why it did not count. */
export const hasLeft = ({ way, opened }: Answer) => isGone(way) || (opened && way.state === 'refused');
const NOTHING: Asked['shown'] = { kind: 'decision', short: '', text: '', context: '', details: null, options: [], agree: null, steps: [], does: null, files: [], links: [], weight: 0, stands: null, stands_short: null, meanwhile: null, without: null, permanent: true, permanent_says: null, by: null, was: null };
/** What stays of such a one: that it was here, so that the same is not taken once more. */
const emptied = <One extends Given>(one: One): One => ({ ...one, question: { ...one.question, since: one.text.at, asks: null, for: null, shown: NOTHING }, text: { ...one.text, words: null, files: [] } });
const leaves = (book: Book, name: { person: string; id: string }): Book => ({ ...book, answers: book.answers.map((one) => isOne(name)(one) && hasLeft(one) ? emptied(one) : one) });
/** The line as it has to stand on the disk from then on. */
export function shortened(line: Line, book: Book): Line {
  if (line.kind !== 'given' && line.kind !== 'refused') return line;
  const one = answerIn(book, line.answer.person, line.answer.id);
  return one && hasLeft(one) ? { ...line, answer: emptied(line.answer) } : line;
}

/** What was once weighed stays as it is, so nothing is weighed twice. */
const weights = new WeakMap<object, number>();
function weightOf(one: object): number {
  const known = weights.get(one) ?? new TextEncoder().encode(JSON.stringify(one)).length;
  weights.set(one, known);
  return known;
}
const isWaiting = (one: Answer) => !hasLeft(one) && (one.way.state === 'refused' || one.way.state === 'kept' || (one.way.state === 'sent' && one.way.post?.state !== 'ended'));
/** How many bytes of this person's words wait here: until their agent has them, or until the person has seen why it did not take them. */
export const waitingOf = (book: Book, person: string): number => book.answers.filter((one) => one.person === person && isWaiting(one)).reduce((sum, one) => sum + sizeOf(one), 0);
/** The files of this person that wait here with their words. */
export const filesWaitingFor = (book: Book, isTheirs: (person: string) => boolean) => book.answers.filter((one) => isTheirs(one.person) && isWaiting(one)).flatMap(({ text }) => text.files);
export const sizeOf = ({ question, text }: Given): number => weightOf(question) + weightOf(text);

/** Changes one answer, also where a later one stands in its place. */
function onWay(book: Book, name: { person: string; id: string }, move: (way: Way) => Way): Book {
  const change = (one: Answer): Answer => isOne(name)(one) ? { ...one, way: move(one.way) } : one.before ? { ...one, before: change(one.before) } : one;
  return { ...book, answers: book.answers.map(change) };
}
/** A later answer takes the place of the one before. When it never leaves the desk, that one stands there again. */
function placed(book: Book, line: Line & { answer: Given }, way: Way): Book {
  const { person, instead, text: { item } } = line.answer;
  const before = instead === null ? null : answerIn(book, person, instead) ?? book.answers.find((one) => one.id === instead) ?? null;
  return { ...book, answers: [...book.answers.filter((one) => one !== before), { ...line.answer, question: asAsked(line.answer.question), at: line.at, way, before, opened: false }], later: book.later.filter((one) => !isSame(one, { person, item })) };
}
function standsAgain(book: Book, line: { person: string; id: string }, next: Book): Book {
  const before = answerIn(book, line.person, line.id)?.before;
  return before && !answerIn(next, before.person, before.id) ? { ...next, answers: [...next.answers, before] } : next;
}
const isSame = (one: { person: string; item: string }, other: { person: string; item: string }) => one.person === other.person && one.item === other.item;
const counted = (book: Book, line: { person: string; id: string }, n: number | null): Book => { const one = everyAnswer(book).find(isOne(line)); return one && n !== null ? { ...book, letters: new Map(book.letters).set(one.text.item, n) } : book; };
const heard = (book: Book, once: Once): Book => ({ ...book, calls: answeredCall(book.calls, once, null) });

export function after(book: Book, line: Line): Book {
  switch (line.kind) {
    case 'given': return placed(book, line, held(line.until));
    case 'refused': return placed(book, line, refusedAt(line.code, line.first));
    case 'sent': return counted(onWay(book, line, (way) => sentAt(way, line.n, line.at)), line, line.n);
    case 'letter': return onWay(book, line, (way) => line.back ? { ...way, back: way.back && { ...way.back, post: moved(way.back.post, line) } } : { ...way, post: way.post && moved(way.post, line) });
    case 'back': {
      const next = counted(onWay(book, line, (way) => takenBack(way, line.at, line.n)), line, line.n);
      return line.n === null ? standsAgain(book, line, leaves(next, line)) : next;
    }
    case 'unsaid': return standsAgain(book, line, onWay(book, line, () => refusedAt(KEY_ENDED)));
    case 'late': return onWay(book, line, (way) => ({ ...way, late: true }));
    case 'opened': return leaves({ ...book, answers: book.answers.map((one) => isOne(line)(one) ? { ...one, opened: true } : one) }, line);
    case 'used': case 'used-there': return heard(onWay(book, line, (way) => ({ ...way, use: { at: line.at, on: line.once.on, area: line.kind === 'used' ? null : line.area, what: line.what, done: null } })), line.once);
    case 'done': return heard(onWay(book, line, (way) => ({ ...way, use: way.use && { ...way.use, done: { at: line.at, known: line.known, on: line.once.on } } })), line.once);
    case 'replied': return heard(onWay(book, line, (way) => ({ ...way, replies: [...way.replies, { at: line.at, words: line.words }], over: line.settled ? 'settled' : null, ...way.over !== null && !line.settled ? { cameBack: line.at } : {} })), line.once);
    case 'later': return { ...book, later: [...book.later.filter((one) => !isSame(one, line)), { person: line.person, item: line.item, title: line.title, at: line.at, until: line.until, letter: null }] };
    case 'later-told': return { ...book, later: book.later.map((one) => isSame(one, line) ? { ...one, letter: { n: line.n, post: posted(line.at) } } : one), letters: new Map(book.letters).set(line.item, line.n) };
    case 'later-letter': return { ...book, later: book.later.map((one) => isSame(one, line) && one.letter?.n === line.n ? { ...one, letter: { ...one.letter, post: moved(one.letter.post, line) } } : one) };
    case 'clear': return counted(onWay(book, line, (way) => ({ ...way, cleared: { n: line.n, post: posted(line.at) }, ...line.stands ? { over: 'closed' as const } : {} })), line, line.n);
    case 'clear-letter': return onWay(book, line, (way) => ({ ...way, cleared: way.cleared && { ...way.cleared, post: moved(way.cleared.post, line) } }));
    case 'now': return { ...book, later: book.later.filter((one) => !isSame(one, line)) };
    case 'note': return book;
    /** A call that comes again is a new one from here on, and never gets the yes of an earlier one. */
    case 'went-back': return { ...book, calls: new Map(), letters: new Map([...book.letters].map(([item, n]) => [item, n + moveOf(line)])), backs: [...book.backs, line], copied: new Set(everyAnswer(book).map(named)) };
  }
}
/** Whether an answer to this wording is here that its agent does not have yet. */
export const isHeld = (book: Book, asked: { item: string; print: string }) => { const one = standingOf(book, asked); return one !== null && one.way.post?.state !== 'ended'; };
/** Whether an answer to this wording stands in the way of whoever would end the question. Words that chose nothing do not, once its agent has them. */
export const isInTheWay = (book: Book, asked: { item: string; print: string }) => isHeld(book, asked) || (standingOf(book, asked)?.text.pick ?? null) !== null;
/** Whether somebody has decided this wording. Words alone decide nothing, unless nothing was left to answer. */
export const isDecided = (book: Book, asked: { item: string; print: string }) => { const one = endedBy(book, asked); return one !== null && (one.text.pick !== null || one.way.over !== null); };
/** The answer that ended this wording of a question: its ten seconds are over. */
export const endedBy = (book: Book, asked: { item: string; print: string }) => { const one = standingOf(book, asked); return one?.way.state === 'sent' ? one : null; };
export { isUnsaid };
