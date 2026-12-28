import type { Seer } from '../../people/offers.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import type { Book } from '../domain/book.ts';

/** What the page needs for its switch: the key to which a browser subscribes, and by its sum what this desk has of this browser. `lost` is one that a service has refused. */
export function switchFor(_who: Seer, book: Book, key: string, place: string | undefined = undefined) {
  const mine = book.find(({ id }) => id === place);
  const sum = mine ? sumOf(`${mine.to.endpoint}\n${mine.zone}`) : null;
  return { key, has: mine?.refused === false ? sum : null, lost: mine?.refused === true ? sum : null };
}
