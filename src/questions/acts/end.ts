import type { Seer } from '../../people/offers.ts';
import { moved, type Became } from '../../shared/domain/letter.ts';
import type { Once } from '../../shared/domain/once.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { questionFor, type Gives } from '../domain/book.ts';
import type { Asked, CallOf } from '../forms/wire.ts';
import { isAsker, once, type Questions } from './ask.ts';

/** `isHeld`: an answer is here that stands in the way. `isCoordinator`: whoever calls leads the area of the question. */
type Around = { now: string; isHeld(asked: Asked): boolean; isCoordinator: boolean };

/** Who may end a question: whoever asked, and the coordinator of its area. */
export const mayEnd = (one: Parameters<typeof isAsker>[0], call: Once, thread: Parameters<typeof isAsker>[2], isCoordinator: boolean): boolean => isAsker(one, call, thread) || isCoordinator === true;
/** Whoever asked takes it back, and so may the coordinator of its area. Then whoever asked gets a letter that says so. */
export const withdraw = (questions: Questions, who: Seer, call: Once, { item, thread, why, quotes }: Omit<CallOf<'withdraw'>, 'crossing'>, { now, isHeld, isCoordinator }: Around): Promise<Result<Gives>> => once(questions, who, call, (book) => {
  const one = questionFor(who, book, `${item}`);
  if (!one || one.ended) return refuse('gone');
  const isOwn = isAsker(one, call, thread);
  if (!mayEnd(one, call, thread, isCoordinator)) return refuse('not-yours');
  return isHeld(one.asked) ? refuse('answered') : done({ kind: 'withdrawn', at: now, once: call, item: `${item}`, why, quotes, cites: null, tells: !isOwn && one.thread !== null });
});
/** The coordinator closes a question that was answered before. `cited`: that answer, or null when there is none for this computer. */
export const close = (questions: Questions, who: Seer, call: Once, { item, cites }: Pick<CallOf<'close'>, 'item' | 'cites'>, { now, isHeld, isCoordinator, cited }: Around & { cited: { mark: string; says: string | null; /** It lay in the copy to which the desk went back. */ isCopied: boolean } | null }): Promise<Result<Gives>> => once(questions, who, call, (book) => {
  const one = questionFor(who, book, `${item}`);
  if (!one || one.ended) return refuse('gone');
  if (!(isCoordinator === true)) return refuse('not-yours');
  if (cited === null || cites === item) return refuse('gone:cites');
  if (cited.isCopied) return refuse('went-back');
  return isHeld(one.asked) ? refuse('answered') : done({ kind: 'withdrawn', at: now, once: call, item: `${item}`, why: null, quotes: cited.says, cites: cited.mark, tells: one.thread !== null });
});
/** What became of the letter that says that a question was closed. */
export const carriedEnd = (questions: Questions, who: Seer, item: string, became: Became): Promise<Result<null>> =>
  questions.decide((book) => { const post = questionFor(who, book, item)?.ended?.post; return !post ? refuse('gone') : done(moved(post, became) === post ? [] : [{ kind: 'closing', item, ...became }]); });
