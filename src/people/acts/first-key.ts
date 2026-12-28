import { later } from '../../shared/domain/moment.ts';
import type { Once } from '../../shared/domain/once.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import { DIGITS_MS, digitsIn, isGood, keyIn, keysOf, TRIES } from '../domain/book.ts';
import type { ByDigits, NewKey } from '../domain/handed.ts';
import { entryOf, throwsWaiting, type Address, type People } from './change-keys.ts';

/** So many keys are named at a time to whoever took them away. */
const TAKEN_MOST = 200;

/**
 * Eight new digits for the first key of this person, who runs the page. While a key of theirs opens it nothing is changed, unless all of them
 * are to go. Whoever types it anew before a new key is there hears once more which ones went.
 */
export const printDigits = (people: People, once: Once, { person, sum, again }: { person: string; sum: string; again: boolean }, now: string): Promise<Result<null>> => people.decide((book) => {
  const { digits: before } = book;
  if (before && before.call.on === once.on && before.call.id === once.id) return before.call.sum === once.sum ? done([]) : refuse('other-call');
  const good = keysOf(book, person).filter(isGood).map(({ entry }) => entry.id);
  if (good.length > 0 && !(again === true)) return done([]);
  const taken = [...before?.used === false ? before.taken : [], ...good].slice(-TAKEN_MOST);
  return done([...throwsWaiting(book, person, now), { kind: 'digits', at: now, person, sum, until: later(now, DIGITS_MS), taken, call: once }]);
});

/**
 * A device that nobody knows brings the eight digits, and then its key with them. Nobody vouches for that key: whoever read the digits had the computer of the desk.
 * They are counted each time, and whatever comes when none are waited for hears that nothing is here.
 */
export async function firstKey(people: People, { digits, device, key }: { digits: string; device: string; key: NewKey | null }, address: Address, now: string): Promise<Result<ByDigits>> {
  let came: ByDigits = { left: 0 };
  const kept = await people.decide((book) => {
    const made = key && keyIn(book, key.made.id);
    /** Its answer was lost, and it asks once more. */
    if (made?.first === true && made.person !== null && made.ended === null && book.devices.get(device)?.key === made.entry.id) { came = { person: made.person }; return done([]); }
    const waits = digitsIn(book, now);
    if (!waits) return refuse('nobody-waits');
    if (sumOf(digits) !== waits.sum) { came = { left: TRIES - waits.wrong - 1 }; return done([{ kind: 'wrong-digits', at: now }]); }
    const { person } = waits;
    came = { person };
    if (key === null) return done([]);
    const entry = entryOf(book, key, address, now);
    return entry.ok ? done([{ kind: 'first-key', at: now, person, ...entry.value }, { kind: 'device', at: now, device, key: entry.value.entry.id, person }]) : entry;
  });
  return kept.ok ? done(came) : kept;
}
