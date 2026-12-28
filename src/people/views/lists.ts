import { everyKey, type Book } from '../domain/book.ts';
import { isComputer, knowsOf, type Seer } from '../domain/may.ts';

/** So many keys go to a computer at a time. */
const KEYS_MOST = 200;
/**
 * The keys that people let in here, for the list of a computer, with who ended them. Its own checker says whether one counts there. No computer hears of a key that somebody took away without a signature, for it would not believe it.
 * `counts`: the keys that count there. Whoever has one there and has left the area since is no stranger to it, and it still has to hear when that key ends.
 */
export const listedFor = (who: Seer, book: Book, counts: ReadonlySet<string>) => !isComputer(who) ? [] : everyKey(book).filter(({ person, waits }, _, all) => {
  const one = person === null ? null : book.people.get(person);
  return waits === false && one != null && (knowsOf(who, one) || all.some((key) => key.person === person && counts.has(key.entry.id)));
}).slice(-KEYS_MOST).flatMap(({ person, entry, ended }) => {
  if (person === null) return [];
  if (ended === null || ended.by === null) return [{ person, entry: { ...entry } }];
  const { on: _, ...end } = ended;
  return [{ person, entry: { ...entry, until: ended.at, ended: end } }];
});
