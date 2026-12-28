import { answeredBy, isBefore, mayAnswer, maySee, wrongHour, type Book as People, type Seer } from '../../people/offers.ts';
import { isWhole, needsFinger, type Asked } from '../../questions/offers.ts';
import type { Kept } from '../../shared/acts/open-book.ts';
import { answersOf } from '../../shared/both/answers.js';
import { agreesTo } from '../../shared/both/signed.js';
import { later, SECOND } from '../../shared/domain/moment.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import { isInCopy } from '../../shared/domain/went-back.ts';
import { answerIn, hasLeft, lastTaken, nextLetter, sameIn, shortened, sizeOf, standingOf, waitingOf, wentBack, type Answer, type Book, type Given, type Line } from '../domain/book.ts';
import { isHandedIn, type HandedIn } from '../domain/handed.ts';
import { hasArrived, isHere, type First } from '../domain/state.ts';

export type Answers = Kept<Book, Line>;
/** What an answer is judged by. `question`: how this one reads now, or null when nobody asks it any more. `hasFiles` says whether the bytes that it names are here. */
export type Around = { people: People; question: Asked | null; now: string; hasFiles(all: readonly { sha256: string; bytes: number }[]): Promise<boolean>; /** So many bytes of one person's words may wait here at a time. */ most?: number | undefined; /** The disk takes nothing new. */ isFull?: boolean; /** Whether these files still go beside those of this person that wait here. */ takesFiles?(files: Given['text']['files']): boolean };

const WORDS_MOST = 5_000_000;
export const IN_HAND_MS = 10 * SECOND;

const isAbout = (question: Asked, { text }: HandedIn['proof']) => question.desk === text.desk && question.area === text.area && question.item === text.item && question.kind === text.kind && question.print === text.print && isWhole(question);
/** A consent names all that goes out by its sum, so another computer can tell what was agreed to without the question. */
const agreesRightly = (question: Asked, { pick, agreed }: Given['text']) => { const sent = agreesTo(question, pick); return agreed === (sent === null ? null : sumOf(sent)); };
const firstOf = ({ text, person }: Answer): First => ({ at: text.at, person, pick: text.pick });

/** Why an answer cannot go to its agent, or null. Whoever may not see the question hears that it is gone, as when it had never been there. */
function why(book: Book, who: Seer, { text }: Given, instead: Answer | null, question: Asked | null): { code: string; first: First | null } | null {
  if (question === null || !maySee(who, question)) return { code: 'gone', first: null };
  if (question.print !== text.print) return { code: 'changed', first: null };
  /** It may have been answered after the copy and done since, so nobody orders it once more under this number. */
  if (needsFinger(question) && isInCopy(wentBack(book), text.item)) return { code: 'went-back', first: null };
  const standing = standingOf(book, text);
  if (standing !== null && standing !== instead) return { code: 'answered', first: firstOf(standing) };
  if (instead === null) return null;
  if (instead.text.item !== text.item || instead.text.print !== text.print) return { code: 'changed', first: null };
  if (instead.way.use) return { code: 'used', first: null };
  return hasArrived(instead.way) ? null : { code: 'changed', first: null };
}

/** What is written down of an answer that came, nothing when it is here already. What the device should never have sent is refused. */
function judged(book: Book, who: Seer, { id, about, instead, question, proof }: HandedIn, around: Around): Result<readonly Line[]> {
  const { text } = proof;
  const same = sameIn(book, text);
  if (same) return same.person === who.name && same.id === id && (hasLeft(same) || JSON.stringify(same.text) === JSON.stringify(text)) ? done([]) : refuse('bad-call');
  const by = answeredBy(around.people, proof, around.now);
  if (!by.ok) return by.hours ? by : refuse('bad-signature');
  if (by.value.person !== who.name) return refuse('bad-signature');
  const fits = isAbout(question, proof) && agreesRightly(question, text) && (text.pick === null || answersOf(question)[text.pick - 1] !== undefined);
  if (!fits || answerIn(book, who.name, id) !== null) return refuse('bad-call');
  /** Words alone decide nothing, so a session is enough for them. */
  if (text.pick !== null && needsFinger(question) && by.value.strength !== 'finger') return refuse('bad-signature');
  const answer: Given = { id, person: who.name, question, text, signed: proof.signed, about, instead };
  if (around.isFull || around.takesFiles?.(text.files) === false) return refuse('no-room');
  if (waitingOf(book, who.name) + sizeOf(answer) > (around.most ?? WORDS_MOST)) return refuse('no-room');
  const replaced = instead === null ? null : answerIn(book, who.name, instead);
  const stops = why(book, who, answer, replaced, around.question);
  if (stops) return done([{ kind: 'refused', at: around.now, answer: { ...answer, instead: null }, ...stops }]);
  /** Whose it is stands outside the print, so the desk says it and not the page. */
  if (!mayAnswer(who, around.question ?? question)) return refuse('bad-call');
  const other = lastTaken(book, text.item);
  if (isBefore(text.at, question.since, around.now) || (other !== null && text.at < other)) return wrongHour(around.now, other);
  return done([{ kind: 'given', at: around.now, answer, until: later(around.now, IN_HAND_MS) }]);
}
/** Takes an answer and holds it for ten seconds. */
export async function give(answers: Answers, who: Seer, handed: unknown, around: Around): Promise<Result<null>> {
  if (!isHandedIn(handed)) return refuse('bad-call');
  const first = judged(answers.book, who, handed, around);
  if (!first.ok) return first;
  /** What was not taken keeps its files too, as far as they are here. */
  if (first.value.length && !await around.hasFiles(handed.proof.text.files) && first.value.some(({ kind }) => kind === 'given')) return refuse('no-file');
  return answers.decide((book) => judged(book, who, handed, around));
}

/** Its ten seconds are over, so it becomes a letter. What a key signed that has ended meanwhile never leaves the desk. */
export const send = (answers: Answers, { person, id }: { person: string; id: string }, { now, counts }: { now: string; counts: boolean }): Promise<Result<null>> => answers.decide((book) => {
  const one = answerIn(book, person, id);
  if (one?.way.state !== 'kept') return done([]);
  return done([counts ? { kind: 'sent', at: now, person, id, n: nextLetter(book, one.text.item) } : { kind: 'unsaid', at: now, person, id }]);
});
/** A letter that no computer has fetched stays here once its key has ended. */
export const keepBack = (answers: Answers, { person, id }: { person: string; id: string }, now: string): Promise<Result<null>> =>
  answers.decide((book) => { const one = answerIn(book, person, id); return done(one && isHere(one.way) ? [{ kind: 'unsaid', at: now, person, id }] : []); });

/** Whether something hangs on it still, so that its agent has to hear when it no longer holds. */
const holdsSomething = ({ question, way, text }: Answer) => text.pick !== null && needsFinger(question) && way.use === null;
/** Ends an answer. One whose agent has it already can be ended only while it orders an act that nobody has begun; for any other it is too late. */
export async function takeBack(answers: Answers, who: Seer, id: string, now: string): Promise<Result<null>> {
  const person = who.name ?? '';
  const came = await answers.decide((book) => {
    const one = answerIn(book, person, id);
    if (!one) return refuse('unknown-answer');
    if (one.way.state === 'taken-back') return done([]);
    if (isHere(one.way)) return done([{ kind: 'back', at: now, person, id, n: null }]);
    return done([one.way.state === 'sent' && holdsSomething(one) ? { kind: 'back', at: now, person, id, n: nextLetter(book, one.text.item) } : { kind: 'late', at: now, person, id }]);
  });
  if (came.ok) await sweep(answers);
  return came;
}
/** Takes what has left off the disk too. What finds no room for that goes with the next one that leaves. */
export const sweep = (answers: Answers): Promise<Result<null>> => answers.shorten(shortened);
