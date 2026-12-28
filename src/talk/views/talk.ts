import { isOwn, type Seer } from '../../people/offers.ts';
import { isUnheard, unwritten } from '../../shared/domain/letter.ts';
import { arrivedAt, isForCoordinator, waitsLong, type Book, type Words } from '../domain/book.ts';

/** So much of the talk goes to the page, the newest. */
const SHOWN_MOST = 200;
/** The computer where the coordinator works, and since when it says nothing, or null while it speaks. */
type Place = { on: string; silent: string | null };
/** Why words lie here: the computer says nothing, or the coordinator has no open thread there. Null for a reason that nobody knows. */
const heldOf = ({ post }: Words, { on, silent }: Place) => silent !== null ? { why: 'silent' as const, on, since: silent } : unwritten(post);
const wayOf = (one: Words, place: Place, now: string) => {
  const arrived = arrivedAt(one);
  return arrived !== null ? { state: 'got' as const, arrived } : isUnheard(one.post, now) ? { state: 'unsure' as const, arrived } : waitsLong(one, now) ? { state: 'waits' as const, arrived, held: heldOf(one, place) } : { state: 'on-way' as const, arrived };
};
/** The talk with the coordinator, for whoever runs the page. `works`: since when the coordinator works, or null. What came from the thread is shown as said there, and never as signed. */
export function talkFor(who: Seer, { words, told }: Book, { place, works, now }: { place: Place | null; works: string | null; now: string }) {
  if (!who.runsThePage || place === null) return [];
  const all = [
    ...words.filter((one) => isOwn(who, one.person) && isForCoordinator(one)).map((one) => ({ kind: 'mine', id: one.id, at: one.at, text: one.text.words ?? '', files: one.text.files.map(({ name }) => ({ name })), ...wayOf(one, place, now) } as const)),
    ...told.map(({ by, id, at, text, files }) => by === 'typed' ? { kind: 'typed', id, at, text, files: files.map((name) => ({ name })) } as const : { kind: 'coordinator', id, at, text } as const),
  ];
  return [...all.toSorted((one, other) => one.at.localeCompare(other.at)).slice(-SHOWN_MOST), ...works === null ? [] : [{ kind: 'working', id: 'working', at: works } as const]];
}
