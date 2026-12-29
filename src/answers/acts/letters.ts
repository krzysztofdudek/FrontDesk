import type { Asked, CallOf } from '../../questions/offers.ts';
import { canonical } from '../../shared/both/text.js';
import { holderOf, moved, type Became } from '../../shared/domain/letter.ts';
import { before, type Once } from '../../shared/domain/once.ts';
import { done, refuse, type Refusal, type Result } from '../../shared/domain/result.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import { isInCopy } from '../../shared/domain/went-back.ts';
import { byMark, inDoubt, isOfTheCopy, isStopped, laterByMark, nextLetter, orders, wentBack, type Answer, type Book, type Line } from '../domain/book.ts';
import type { Answers } from './give.ts';

const nameOf = ({ person, id }: Answer) => ({ person, id });
const postOf = ({ way }: Answer, about: 'answer' | 'back' | 'clear') => about === 'answer' ? way.post : about === 'back' ? way.back?.post : way.cleared?.post;

/** Writes down what became of a letter. The same twice, or something older than what is known, changes nothing. Of two that would write it the first one does. */
export async function carried(answers: Answers, mark: string, became: Became, asker: Pick<Became, 'on' | 'by'> = became): Promise<Result<null> | (Refusal & { holder: ReturnType<typeof holderOf> })> {
  let holder: ReturnType<typeof holderOf> = null;
  const came = await answers.decide((book) => {
    const [found, later] = [byMark(book, mark), laterByMark(book, mark)];
    if (!found && !later) return refuse('gone');
    const post = later ? later.letter?.post : found && postOf(found.one, found.about);
    if (!post || (found?.about === 'answer' && found.one.way.state === 'taken-back' && post.state === 'waits')) return refuse('ended');
    if (became.became === 'begun' && post.state === 'ended' && (post.on !== became.on || post.by !== became.by)) return refuse('ended');
    holder = became.became === 'released' ? null : holderOf(post, asker);
    if (holder) return refuse('begun');
    if (moved(post, became) === post) return done([]);
    if (later) return done([{ kind: 'later-letter', person: later.person, item: later.item, n: later.letter?.n ?? 0, ...became }]);
    if (!found) return refuse('gone');
    const name = nameOf(found.one);
    return done([found.about === 'clear' ? { kind: 'clear-letter', ...name, ...became } : { kind: 'letter', back: found.about === 'back', ...name, ...became }]);
  });
  return came.ok || holder === null ? came : { ...came, holder };
}

/** Does once what a computer says about an answer, by the name that it gave to its call. `again`: what the same call hears when it comes once more. */
const once = (answers: Answers, call: Once, mark: string, how: (one: Answer, by: Answer | null, book: Book) => Result<Line>, again: (one: Answer, book: Book) => Result<readonly Line[]> = () => done([])): Promise<Result<null>> => answers.decide((book: Book) => {
  const known = before(book.calls, call);
  if (!known.ok) return known;
  const found = byMark(book, mark);
  if (known.value) return found ? again(found.one, book) : done([]);
  if (!found || found.about !== 'answer') return refuse('gone');
  const line = how(found.one, found.by, book);
  return line.ok ? done([line.value]) : line;
});

/** The agent says something beside an answer. */
export const reply = (answers: Answers, call: Once, { mark, words, settled }: CallOf<'reply'>, now: string): Promise<Result<null>> =>
  once(answers, call, mark, (one) => done({ kind: 'replied', at: now, ...nameOf(one), once: call, words, ...settled ? { settled } : {} }));

/** Whether the desk went back to a copy that held this answer, or its question. Only one that can be undone may have been answered since. */
const wasCopied = (book: Book, mark: string, isFinal: (one: Asked) => boolean) => {
  const one = byMark(book, mark)?.one;
  return isInCopy(wentBack(book), mark.split('/')[0] as string) && (!one || isOfTheCopy(book, one) || isFinal(one.question));
};
/**
 * Uses an answer up, just before the one act that it orders. `answer`: the sum of what was signed, so nobody takes another one than they
 * have checked. The same call gets the same yes again, for the first one may never have been heard, unless the person wanted to stop it meanwhile.
 * `print`: how its question reads now, or null when nobody asks it any more. `area`: that of the computer that takes it, when another one asked.
 */
export const use = (answers: Answers, call: Once, { mark, agreed, answer, what }: CallOf<'use'>, { now, area, isFinal, print }: { now: string; area: string | null; isFinal(one: Asked): boolean; print: string | null }): Promise<Result<null>> => wasCopied(answers.book, mark, isFinal) ? Promise.resolve(refuse('went-back')) : once(answers, call, mark, (one, by, book) => {
  const { text, way } = one;
  if (way.state !== 'sent' || by !== null) return refuse('ended');
  if (!orders(one, isFinal)) return refuse('no-consent');
  if (way.use) return refuse(isStopped(book, one) ? 'stopped' : 'used');
  if (print !== text.print) return refuse('changed');
  if (text.agreed !== agreed) return refuse('other-text');
  if (sumOf(canonical(text)) !== answer) return refuse('ended');
  const line = { at: now, ...nameOf(one), once: call, what };
  return done(area === null ? { kind: 'used', ...line } : { kind: 'used-there', area, ...line });
}, (one, book) => isStopped(book, one) ? refuse('stopped') : done([]));
/** Whether this computer took the answer of this name. */
export const hasTaken = (book: Book, mark: string, computer: string | null): boolean => computer !== null && byMark(book, mark)?.one.way.use?.on === computer;
/** The act was done, or nobody can tell. Only the computer that took the answer knows that it was done; the one that asked, `isAsker`, may say that nobody can tell. */
export const did = (answers: Answers, call: Once, { mark, known }: CallOf<'done'>, { now, isAsker }: { now: string; isAsker: boolean }): Promise<Result<null>> =>
  once(answers, call, mark, ({ way: { use: taken }, ...one }) => taken === null ? refuse('no-consent') : taken.done?.known ? refuse('used') : taken.on !== call.on && (known || !isAsker) ? refuse('not-yours') : done({ kind: 'done', at: now, person: one.person, id: one.id, once: call, known }));
/** The computer on which these were asked knows the page again, so the agent of each hears in a second letter what is clear now. `isMine`: whether it is one of those, and still asked as it was answered. */
export const clears = (answers: Answers, isMine: (one: Answer) => boolean, now: string): Promise<Result<null>> =>
  answers.decide((book) => done(inDoubt(book).filter(isMine).map((one) => ({ kind: 'clear', at: now, ...nameOf(one), n: nextLetter(book, one.text.item) }))));
