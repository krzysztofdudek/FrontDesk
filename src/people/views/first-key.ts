import type { Once } from '../../shared/domain/once.ts';
import type { Result } from '../../shared/domain/result.ts';
import { isGood, keyIn, keysOf, type Book } from '../domain/book.ts';
import { digitsOf } from '../domain/check.ts';
import type { ByDigits } from '../domain/handed.ts';
import { hasRight, type Seer } from '../domain/may.ts';

/** What came of the digits that this computer brought, or null when it may not. The keys of a person who runs the page are told by their number alone. */
export function firstKeyFor(who: Seer, book: Book, once: Once, { person, address, answered }: { person: string; address: string; /** How many answers a key has given. */ answered(key: string): number }) {
  if (!hasRight(who, 'first-keys')) return null;
  const { digits } = book;
  if (digits?.call.id === once.id && digits.call.on === once.on) return {
    address, until: digits.until, runs: null,
    taken: digits.taken.flatMap((id) => { const key = keyIn(book, id); const typed = key && digitsOf(book, digits.person, key.entry); return typed ? [{ at: key.at, answers: answered(id), digits: typed }] : []; }),
  };
  const good = keysOf(book, person).filter(isGood).map(({ at }) => at).toSorted();
  return { address, until: null, runs: { since: good[0] ?? '', keys: good.length }, taken: [] };
}
/** Whoever typed the digits as they are hears whose page it is. Everybody else hears how many tries are left, and nothing once there are none to type. */
export const cameWith = (_who: Seer, came: Result<ByDigits>) => !came.ok ? (came.refused === 'nobody-waits' ? null : { refused: came.refused }) : 'left' in came.value ? { refused: 'other-digits', left: came.value.left } : { person: came.value.person };
