import { holderOf, moved, type Became } from '../../shared/domain/letter.ts';
import { done, refuse, type Refusal, type Result } from '../../shared/domain/result.ts';
import { byMark, wordsIn } from '../domain/book.ts';
import type { Talk } from './say.ts';

/** Writes down what became of a letter with words. The same twice changes nothing, and of two that would write it into the thread the first one does. */
export async function carried(talk: Talk, mark: string, became: Became, asker: Pick<Became, 'on' | 'by'> = became): Promise<Result<null> | (Refusal & { holder: ReturnType<typeof holderOf> })> {
  let holder: ReturnType<typeof holderOf> = null;
  const came = await talk.decide((book) => {
    const one = byMark(book, mark);
    if (!one) return refuse('gone');
    const { post } = one;
    if (became.became === 'begun' && (post.state === 'taken-back' || (post.state === 'ended' && (post.on !== became.on || post.by !== became.by)))) return refuse('ended');
    holder = became.became === 'released' ? null : holderOf(post, asker);
    if (holder) return refuse('begun');
    return done(moved(post, became) === post ? [] : [{ kind: 'letter', person: one.person, id: one.id, ...became }]);
  });
  return came.ok || holder === null ? came : { ...came, holder };
}

/** Takes words back, as long as no computer has begun to write them into a thread. */
export const takeBack = (talk: Talk, person: string, id: string, now: string): Promise<Result<null>> => talk.decide((book) => {
  const one = wordsIn(book, person, id);
  if (!one) return refuse('gone');
  if (one.post.state === 'taken-back') return done([]);
  return one.post.state === 'waits' ? done([{ kind: 'letter', person, id, became: 'taken-back', at: now, on: null, by: null, thread: null, doubt: null }]) : refuse('ended');
});
