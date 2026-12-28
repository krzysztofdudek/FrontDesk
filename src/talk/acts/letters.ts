import { holderOf, moved, type Became } from '../../shared/domain/letter.ts';
import { done, refuse, type Refusal, type Result } from '../../shared/domain/result.ts';
import { byMark } from '../domain/book.ts';
import type { Talk } from './say.ts';

/** Writes down what became of a letter with words. The same twice changes nothing, and of two that would write it into the thread the first one does. */
export async function carried(talk: Talk, mark: string, became: Became): Promise<Result<null> | (Refusal & { holder: ReturnType<typeof holderOf> })> {
  let holder: ReturnType<typeof holderOf> = null;
  const came = await talk.decide((book) => {
    const one = byMark(book, mark);
    if (!one) return refuse('gone');
    const { post } = one;
    if (became.became === 'begun' && (post.state === 'taken-back' || (post.state === 'ended' && (post.on !== became.on || post.by !== became.by)))) return refuse('ended');
    holder = became.became === 'released' ? null : holderOf(post, became);
    if (holder) return refuse('begun');
    return done(moved(post, became) === post ? [] : [{ kind: 'letter', person: one.person, id: one.id, ...became }]);
  });
  return came.ok || holder === null ? came : { ...came, holder };
}
