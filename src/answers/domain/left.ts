import { isFinal, type Asked } from '../../questions/offers.ts';
import { isMoment, latest } from '../../shared/domain/moment.ts';
import { isAskedBack, isClearing } from './state.ts';
import { endedBy, placedIn, type Answer, type Book } from './book.ts';

/** Whether it orders an act that nobody has begun and nobody has stopped. A refusal orders nothing. */
function isUnused({ way, text: { pick }, question }: Answer): boolean {
  return way.state === 'sent' && way.use === null && pick !== null && isFinal(question) && !(question.kind === 'consent' && pick !== 1) && way.n !== null;
}
/** Whether an agent has still to hear of it: the answer itself, that it was taken back, or that a doubt is over. */
function isOnItsWay({ way }: Answer): boolean {
  const { state, post, back } = way;
  const isBrought = post?.state === 'ended';
  return state === 'kept' || (post !== null && !isBrought && !(state === 'taken-back' && post.state === 'waits')) || (isBrought && back !== null && back.post.state !== 'ended') || isClearing(way);
}
/** Since when nothing happens any more to a question, by its answers and by when its asker took it back, or null while somebody still waits for something of it. */
export function restsSince(book: Book, { item, print }: { item: string; print: string }, ended: string | null): string | null {
  const [all, last] = [placedIn(book, item), endedBy(book, { item, print })];
  const isOpen = ended === null && (last === null || (last.text.pick === null && last.way.over === null) || isAskedBack(last.way));
  if (isOpen || all.some(({ one, by }) => isOnItsWay(one) || (by === null && isUnused(one)) || (one.way.state === 'refused' && !one.opened))) return null;
  return all.flatMap(({ one: { at, way } }) => [at, way.out, way.post?.at, way.ended, way.use?.at, way.use?.done?.at, ...way.replies.map((reply) => reply.at)]).reduce<string>((so, at) => latest(so, at ?? so), ended ?? '');
}

/** Until when this person has put a question off, as long as that is still to come. One that waits for a computer of theirs has no hour. */
export function laterFor(book: Book, person: string, item: string, now: string): string | null {
  const until = book.later.find((one) => one.person === person && one.item === item)?.until ?? null;
  return until !== null && isMoment(until) && until > now ? until : null;
}
/** The words with which somebody last answered a question and chose nothing. */
export function wroteLast(book: Book, item: string): { at: string; person: string; words: string } | null {
  /** The place in the journal says which is the later one, for a clock may be set back. */
  const one = book.answers.findLast(({ text, way }) => text.item === item && text.pick === null && text.words !== null && way.state === 'sent' && way.over === null);
  return one ? { at: one.at, person: one.person, words: one.text.words ?? '' } : null;
}
