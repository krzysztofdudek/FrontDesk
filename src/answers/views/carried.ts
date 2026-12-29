import { hasRight, isComputer, isOfArea, mayConfirm, type Seer } from '../../people/offers.ts';
import type { Answer as Told, Heard, Kept as Question, Letter, ReplyTo } from '../../questions/offers.ts';
import { answersOf } from '../../shared/both/answers.js';
import { wayOf } from '../../shared/domain/letter.ts';
import { latest } from '../../shared/domain/moment.ts';
import { isInCopy, saysOf } from '../../shared/domain/went-back.ts';
import { byMark, isOfTheCopy, isStopped, markOf, placedIn, UNTIL_THERE, wentBack, type Answer, type Book } from '../domain/book.ts';
import { isClearing, isGone } from '../domain/state.ts';

/** What goes with an answer that the copy held, wherever it goes. */
const copiedOf = (book: Book, one: Answer) => isOfTheCopy(book, one) ? saysOf(wentBack(book)) : {};
/** An answer as a computer gets it, with the signature under it. `by` took its place. One that was taken back before its agent had it is no answer any more, and nothing of it is left to show. */
function toldOf(book: Book, one: Answer, next: Answer | null): Told | null {
  const { way, person, at, question, text, signed } = one;
  if (way.n === null || isGone(way)) return null;
  const replaced = next?.way.state === 'sent' ? { at: next.way.out ?? next.at, why: 'replaced' } as const : null;
  const use = way.use && { at: way.use.at, on: way.use.area ?? way.use.on, what: way.use.area === null ? way.use.what : null, late: isStopped(book, one), done: way.use.done && { ...way.use.done, on: way.use.done.on === way.use.on ? way.use.area ?? way.use.on : way.use.done.on } };
  return { mark: markOf(one, way.n), person, at, question, proof: { text, signed }, ended: way.ended ? { at: way.ended, why: 'taken-back' } : replaced, use, replies: way.replies.slice(-100), ...copiedOf(book, one) };
}

/** The last ten answers to a question, the newest at the end. */
export const answersTo = (who: Seer, book: Book, item: string): readonly Told[] => !isComputer(who) ? [] :
  placedIn(book, item).flatMap(({ one, next }) => toldOf(book, one, next) ?? []).toSorted((one, other) => numberOf(one.mark) - numberOf(other.mark)).slice(-10);
const numberOf = (mark: string) => Number(mark.split('/')[1]);
/** The answer of this name, for the checker of the computer that acts by it or is told of it. */
export function markedFor(who: Seer, book: Book, mark: string): Told | null { const found = isComputer(who) ? byMark(book, mark) : null; return found && toldOf(book, found.one, found.by); }

/** Every answer of its area for a program on this computer, with the moment at which something last changed about it: it came, it was taken back, or another one took its place or gave that up again. */
export const heardOf = (who: Seer, book: Book): readonly { moment: string; heard: Heard }[] => placedIn(book).flatMap(({ one, next }) => {
  const { way: { n, out, ended }, question: { area }, person, at } = one;
  if (!hasRight(who, 'answers') || !isOfArea(who, area) || n === null || out === null) return [];
  const moment = [ended, next?.way.out, next?.way.ended].reduce<string>((last, at) => latest(last, at ?? last), out);
  /** Whoever heard of it before it was taken back has to hear that too, though nothing else of it is left. */
  const heard = toldOf(book, one, next) ?? (ended === null ? null : { mark: markOf(one, n), person, at, question: null, to: null, proof: null, ended: { at: ended, why: 'taken-back' as const }, use: null, replies: [], ...copiedOf(book, one) });
  return heard ? [{ moment, heard }] : [];
});

/** How a consent stands for a computer of another area that has shown to know all that goes out with it. Its words leave their area only when it was given, for then whoever acts by it has to know them. */
export function standsFor(who: Seer, book: Book, { asked, ended }: Question): Omit<ReplyTo<'look'>, 'form' | 'ok'> | null {
  if (!mayConfirm(who, asked.area)) return null;
  if (ended !== null) return { stands: 'over', at: ended.at, answer: null };
  const back = wentBack(book);
  if (back !== null && isInCopy(back, asked.item)) return { stands: 'over', at: back.at, answer: null };
  const last = placedIn(book, asked.item).filter(({ one, next }) => one.text.print === asked.print && toldOf(book, one, next) !== null).toSorted((one, other) => (one.one.way.n ?? 0) - (other.one.way.n ?? 0)).at(-1);
  /** Within its ten seconds a later one may still be taken back, and until then nobody acts by the one before. */
  if (!last || last.by !== null) return { stands: 'waits', at: null, answer: null };
  const { way, text, signed, person, at } = last.one;
  if (way.state === 'taken-back') return { stands: 'taken-back', at: way.ended, answer: null };
  if (text.pick !== 1) return { stands: text.pick === null ? 'words' : 'refused', at, answer: null };
  if (way.use && way.use.on !== who.computer) return { stands: 'begun', at: way.use.at, answer: null };
  return { stands: 'agreed', at, answer: { mark: markOf(last.one, way.n ?? 0), person, at, proof: { text, signed } } };
}

/** What stands in a list beside a question that was answered. */
export function shortFor(who: Seer, book: Book, item: string) {
  const last = answersTo(who, book, item).findLast(({ ended }) => ended === null);
  if (!last) return null;
  const { mark, person, at, question, proof, went_back: back } = last;
  const { pick, words } = proof.text as unknown as Answer['text'];
  const option = pick === null ? undefined : answersOf(question)[pick - 1] as { choice?: string; code?: string } | undefined;
  return { mark, person, at, choice: option?.choice ?? option?.code ?? null, words, ...back ? { went_back: back } : {} };
}

/** The letters that say that a question was put off, as long as that lasts. */
const waitsFor = (who: Seer, book: Book, questionOf: (item: string) => Question | null, now: string): readonly Letter[] => book.later.flatMap(({ item, at, until, letter }): Letter[] => {
  const [asked, isMoment] = [questionOf(item), until !== UNTIL_THERE];
  if (!letter || letter.post.state === 'ended' || !asked?.thread || asked.on !== who.computer || asked.ended !== null || (isMoment && until <= now)) return [];
  return [{ kind: 'later', mark: `${item}/${letter.n}`, at, to: asked.thread, way: wayOf(letter.post), item: Number(item), until: isMoment ? until : null }];
});
/** The hour of the answer whose place this one takes, which its computer says in the letter. Beside no signature it is no part of anything that was said, and a computer of the version before passes over it. */
const replacing = ({ before, signed }: Answer, told: Told): Told => before && signed.key === 'none' ? { ...told, proof: { text: told.proof.text, signed: { ...told.proof.signed, replaces: before.text.at } } } : told;
/** Beside no signature, as `replaces` is: the person has nothing more to say. A computer of the version before says that the answer counts. */
const standing = ({ way: { over, cleared }, signed }: Answer, told: Told): Told => over === 'closed' && cleared && signed.key === 'none' ? { ...told, proof: { text: told.proof.text, signed: { ...told.proof.signed, stands: cleared.post.at } } } : told;
/** The letters that this computer has to carry, the oldest first. That something was taken back goes only behind the answer itself. */
export function lettersFor(who: Seer, book: Book, questionOf: (item: string) => Question | null, now: string): readonly Letter[] {
  const all = placedIn(book).flatMap(({ one, next }): Letter[] => {
    const { way: { post, back, cleared }, text: { item }, person, question } = one;
    const asked = questionOf(item);
    if (!asked?.thread || asked.on !== who.computer || !post) return [];
    const [to, answer] = [asked.thread, toldOf(book, one, next)];
    if (post.state !== 'ended') return answer && !(one.way.state === 'taken-back' && post.state === 'waits') ? [{ kind: 'answer', mark: answer.mark, at: one.at, to, way: wayOf(post), answer: replacing(one, answer) }] : [];
    if (answer && answer.ended === null && cleared && isClearing(one.way)) return [{ kind: 'clear', mark: markOf(one, cleared.n), at: cleared.post.at, to, way: wayOf(cleared.post), answer: standing(one, answer), of: answer.mark }];
    return answer && back && back.post.state !== 'ended' ? [{ kind: 'back', mark: markOf(one, back.n), at: one.way.ended ?? one.at, to, way: wayOf(back.post), item: Number(item), title: question.shown.text, person, of: answer.mark }] : [];
  });
  return [...all, ...waitsFor(who, book, questionOf, now)].toSorted((one, other) => one.at.localeCompare(other.at));
}
