import type { Kept } from '../../shared/acts/open-book.ts';
import { later } from '../../shared/domain/moment.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import { isFor, isGood, isOpenTo, isWaiting, keyIn, keysOf, readBy, UNCLAIMED_MOST, UNTRIED, WAITS_MS, type Book, type End, type Entry, type Key, type Line, type Vouched } from '../domain/book.ts';
import { digitsToCompare, endedBy, handedInBy, isEarly, isLate, vouchedFor, type Proof } from '../domain/check.ts';
import { aboutOf } from '../domain/made.ts';
import type { Seer } from '../domain/may.ts';
import type { NewKey } from '../domain/handed.ts';
import { checkMade } from '../domain/new-passkey.ts';
import { joiningText } from '../../shared/both/signed.js';

export type People = Kept<Book, Line>;
/** The name to which each key belongs, and the pages on which it signs. */
export type Address = { site: string; pages: readonly string[] };

const own = (book: Book, who: Seer, id: string): Key | null => { const key = keyIn(book, id); return key && key.person === who.name ? key : null; };

/** Whether this key was made on this page a moment ago, and what the desk writes down of it. */
export function entryOf(book: Book, { made, device, kind, at }: NewKey, { site, pages }: Address, now: string): Result<{ entry: Entry; about: Key['about'] }> {
  if (isEarly(at, now) || isLate(at, now)) return refuse('too-late');
  const came = checkMade(made, { challenge: Buffer.from(sumOf(joiningText({ device, at })), 'hex'), site, pages });
  if (!came.ok) return came;
  if (keyIn(book, made.id)) return refuse('id-taken');
  return done({ entry: { ...came.value, site, pages, from: at, until: null }, about: aboutOf(made.authenticatorData, { device: kind, transports: made.transports }) });
}

const thrown = (keys: readonly Key[], now: string) => keys.map(({ entry }): Line => ({ kind: 'thrown', at: now, key: entry.id }));
const unclaimed = ({ keys }: Book) => keys.filter(({ person }) => person === null);
/** This person is through with what waits. What somebody else may have brought stays for whoever else waits. */
export const throwsWaiting = (book: Book, person: string, now: string) =>
  thrown(book.keys.filter((key) => key.waits && isFor(book, person, key) && !(key.person === null && book.expects.some((one) => one.person !== person && isFor(book, one.person, key)))), now);
const waitsNoLonger = (book: Book, person: string, now: string): Line[] => [{ kind: 'expects', at: now, person, until: null }, ...throwsWaiting(book, person, now)];

/** A person waits for a new device, or no longer. The key that one has brought meanwhile goes with the waiting. */
export const expect = (people: People, who: Seer, now: string, waits: boolean): Promise<Result<null>> =>
  people.decide((book) => done(waits ? [{ kind: 'expects', at: now, person: who.name ?? '', until: later(now, WAITS_MS) }] : waitsNoLonger(book, who.name ?? '', now)));

/** A device that nobody knows brings a key. Everybody who waits for one sees it, and it opens nothing. */
export const join = (people: People, one: NewKey, address: Address, now: string): Promise<Result<null>> => people.decide((book) => {
  if (!book.expects.some(({ until }) => until > now)) return refuse('nobody-waits');
  if (keyIn(book, one.made.id)?.waits === true) return done([]);
  const came = entryOf(book, one, address, now);
  if (!came.ok) return came;
  const others = unclaimed(book).filter((key) => isWaiting(key, now) && book.devices.get(one.device)?.key !== key.entry.id);
  const stay = others.slice(-(UNCLAIMED_MOST - 1));
  return done([...thrown(unclaimed(book).filter((key) => !stay.includes(key)), now), { kind: 'key', at: now, person: null, ...came.value, waits: true }, { kind: 'device', at: now, device: one.device, key: came.value.entry.id, person: null }]);
});

/** Somebody typed the digits that a new device shows, and from then on it is theirs and nobody else's. Wrong ones count on the device on which they were typed. */
export async function compare(people: People, who: Seer, digits: string, now: string): Promise<Result<null>> {
  let right = false;
  const by = { person: who.name ?? '', device: who.device?.id ?? '' };
  const { person } = by;
  const kept = await people.decide((book) => {
    const waiting = book.keys.filter((key) => isWaiting(key, now) && isFor(book, person, key));
    const open = waiting.filter((key) => isOpenTo(book, by, key, now));
    if (open.length === 0) return refuse('unknown-key');
    const key = open.find(({ entry }) => digitsToCompare(entry) === digits);
    right = key !== undefined;
    if (!key) return done([{ kind: 'wrong', at: now, ...by }]);
    return done(key.compared ? [] : [...thrown(waiting.filter((one) => one !== key && one.person === person), now), { kind: 'compared', at: now, key: key.entry.id, person }]);
  });
  return kept.ok && !right ? refuse('other-digits') : kept;
}

const isSame = (one: { at: string; by: string | null } | undefined | null, other: { at: string; by: string }) => one?.at === other.at && one.by === other.by;
/** A key that counts lets the new one in, once the desk has seen its digits typed. The same text again gets the same answer. */
export const letIn = (people: People, who: Seer, { id, vouched }: { id: string; vouched: Vouched }, now: string): Promise<Result<null>> => people.decide((book) => {
  const key = keyIn(book, id);
  if (!key || !isFor(book, who.name ?? '', key)) return refuse('unknown-key');
  if (isSame(key.entry.vouched, vouched)) return done([]);
  if (!isWaiting(key, now)) return refuse('unknown-key');
  if (!key.compared) return refuse('not-compared');
  const good = vouchedFor(book, key, vouched, now);
  return good.ok ? done([{ kind: 'let-in', at: now, key: id, vouched }]) : good;
});
/** It goes from the screen of this device alone. Whoever holds another one of theirs can still let it in. */
export const notMine = (people: People, who: Seer, id: string, now: string): Promise<Result<null>> => people.decide((book) => {
  const [key, device] = [keyIn(book, id), who.device?.id ?? ''];
  if (!key?.waits || !isFor(book, who.name ?? '', key)) return refuse('unknown-key');
  return done(key.away.has(device) ? [] : [{ kind: 'away', at: now, key: id, device }]);
});

/** A second key on a device that is in. The present one vouches for it, so nothing is compared. */
export const addSecond = (people: People, who: Seer, one: NewKey & { vouched: Vouched }, address: Address, now: string): Promise<Result<null>> => people.decide((book) => {
  if (isSame(own(book, who, one.made.id)?.entry.vouched, one.vouched)) return done([]);
  const came = entryOf(book, one, address, now);
  if (!came.ok) return came;
  const person = who.name ?? '';
  const key: Key = { person, entry: came.value.entry, about: came.value.about, at: now, used: null, waits: true, compared: false, ended: null, mine: false, first: false, ...UNTRIED };
  const good = vouchedFor(book, key, one.vouched, now);
  if (!good.ok) return good;
  return done([{ kind: 'key', at: now, person, entry: { ...key.entry, vouched: one.vouched }, about: key.about, waits: false }, { kind: 'second-key', at: now, person, offered: false }]);
});
/** After the first answer, whoever has one key hears once what a second one is good for. */
export const offerSecond = (people: People, who: Seer, now: string): Promise<Result<null>> =>
  people.decide((book) => done(book.offered.has(who.name ?? '') || keysOf(book, who.name ?? '').filter(isGood).length !== 1 ? [] : [{ kind: 'second-key', at: now, person: who.name ?? '', offered: true }]));
export const noSecond = (people: People, who: Seer, now: string): Promise<Result<null>> => people.add({ kind: 'second-key', at: now, person: who.name ?? '', offered: false });

/** Of two at once the second one finds only one key left, so that one stays. */
export const endKey = (people: People, who: Seer, end: End, now: string): Promise<Result<null>> => people.decide((book) => {
  const key = own(book, who, end.key);
  if (key?.ended && isSame(key.ended, end)) return done([]);
  const good = endedBy(book, who.name ?? '', end, now);
  return good.ok ? done([{ kind: 'end', at: now, key: end.key, end }]) : good;
});
export const itWasMe = (people: People, who: Seer, id: string, now: string): Promise<Result<null>> =>
  people.decide((book) => own(book, who, id) ? done([{ kind: 'mine', at: now, key: id }]) : refuse('unknown-key'));
export const read = (people: People, who: Seer, news: string, now: string): Promise<Result<null>> =>
  people.decide((book) => done(book.read.has(readBy(who.name ?? '', news)) ? [] : [{ kind: 'read', at: now, person: who.name ?? '', news }]));

/** A key opens this browser. The words that it signs name the device, which reads by itself from then on. */
export const enter = (people: People, proof: Proof, now: string): Promise<Result<null>> => people.decide((book) => {
  const by = handedInBy(book, 'enter', proof, now);
  if (!by.ok) return by;
  /** A session outlives the moment in which somebody showed who they are, so it lets no other device in. */
  if (by.value.strength !== 'finger') return refuse('finger-needed');
  const { words: device, person, key } = proof.text;
  return done(book.devices.get(device ?? '')?.key === key ? [] : [{ kind: 'device', at: now, device: device ?? '', key, person }]);
});
