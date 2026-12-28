import type { WentBack } from '../../shared/domain/went-back.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import { isGood, type Book, type Key, type Line } from './book.ts';
import { digitsOf } from './check.ts';

/** A key that opened the page when the copy was made. `typed`: the first of its 20 `digits`, as many as tell it from every other one here. */
export type KeyThen = { id: string; typed: string; digits: string; person: string; device: string; name: string | null; used: string | null };
const GROUP = 4;

/** The keys by which somebody could come in again, though they may have been taken away since. */
export function keysThen(book: Book): readonly KeyThen[] {
  const all = book.keys.filter(isGood).flatMap(({ person, entry, about: { device, name }, used }) => {
    const digits = person === null ? null : digitsOf(book, person, entry);
    return person === null || digits === null ? [] : [{ id: entry.id, digits, person, device, name, used }];
  });
  const isTold = (length: number) => new Set(all.map(({ digits }) => digits.slice(0, length))).size === all.length;
  let length = GROUP;
  while (length < 20 && !isTold(length)) length += GROUP;
  return all.map((one) => ({ ...one, typed: one.digits.slice(0, length) }));
}
/** The one key that begins with these digits, or null when none or more than one does. */
export function keyThen(all: readonly KeyThen[], typed: string): KeyThen | null {
  const some = /^\d{4,20}$/.test(typed) ? all.filter(({ digits }) => digits.startsWith(typed)) : [];
  return some.length === 1 ? some[0] ?? null : null;
}
const isStillThere = ({ ended }: Key) => ended === null;
/** Ends every key of the copy but these, those that nobody had let in yet too. The digits of this line let nobody in: their time is over. */
export function keysEnded(book: Book, stay: readonly string[], { at }: WentBack, by: string): readonly Line[] {
  const ends = book.keys.filter(isStillThere).map(({ entry }) => entry.id).filter((id) => !stay.includes(id));
  const runs = [...book.people.values()].find(({ runsThePage }) => runsThePage === true)?.name;
  return ends.length === 0 || runs === undefined ? [] : [{ kind: 'digits', at, person: runs, sum: sumOf(`went-back ${at}`), until: at, taken: ends, call: { on: by, id: `went-back-${at}`, sum: '' } }];
}
