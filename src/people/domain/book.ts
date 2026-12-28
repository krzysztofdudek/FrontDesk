import { later, MINUTE } from '../../shared/domain/moment.ts';
import type { Once } from '../../shared/domain/once.ts';
import type { Person } from './may.ts';

/** A key as each computer keeps it that checks answers, in the form of docs/signed-answer.md, part 5. */
export type Entry = { id: string; public: string; site: string; pages: readonly string[]; from: string; until: string | null; vouched?: Vouched };
export type Signed = { key: string; proof: { authenticatorData: string; clientDataJSON: string; signature: string }; session: null | { public: string; from: string; until: string; signature: string } };
export type Vouched = { form: string; person: string; key: string; public: string; site: string; pages: readonly string[]; by: string; at: string; signed: Signed };
export type End = { form: string; person: string; key: string; by: string; at: string; signed: Signed };
/** Somebody at the computer of the desk took it away, so that a first key can come in anew. No key signed that, and so no computer that acts believes it. */
export type Taken = { by: null; at: string };
/** What the page says of a key beside that. Nobody signs it, so nothing hangs on it. */
export type About = { device: string; name: string | null; keeper: string | null; copies: boolean };
/** `person`: null as long as nobody has typed the digits of a new one. `waits`: the person has not let it in yet. `compared`: its digits were typed as they are. `mine`: they know it, whoever let it in. `first`: nobody vouched for it, it came by the eight digits. `wrong`: how often each device typed digits that were not its own. `away`: the devices from whose screen somebody took it. */
export type Key = { person: string | null; entry: Entry; about: About; at: string; used: string | null; waits: boolean; compared: boolean; ended: (End | Taken) & { on: string } | null; mine: boolean; first: boolean; wrong: ReadonlyMap<string, number>; away: ReadonlySet<string> };
/** A browser that has shown a key once. It reads as long as that key counts. */
export type Device = { id: string; person: string | null; key: string; at: string };

/** Somebody as the settings name them, with the keys that they bring from elsewhere. */
export type Comes = { person: Person; keys: readonly { entry: Entry; about: About }[] };

export type Line =
  | { kind: 'person'; at: string; person: Person }
  | { kind: 'key'; at: string; person: string | null; entry: Entry; about: About; waits: boolean }
  | { kind: 'let-in'; at: string; key: string; vouched: Vouched }
  | { kind: 'wrong'; at: string; person: string; device?: string }
  | { kind: 'away'; at: string; key: string; device: string }
  | { kind: 'compared'; at: string; key: string; person: string }
  | { kind: 'thrown'; at: string; key: string }
  | { kind: 'end'; at: string; key: string; end: End }
  | { kind: 'gone'; at: string; key: string; confirmed: readonly string[] }
  | { kind: 'mine'; at: string; key: string }
  | { kind: 'device'; at: string; device: string; key: string; person: string | null }
  | { kind: 'expects'; at: string; person: string; until: string | null }
  | { kind: 'second-key'; at: string; person: string; offered: boolean }
  | { kind: 'read'; at: string; person: string; news: string }
  | { kind: 'digits'; at: string; person: string; sum: string; until: string; taken: readonly string[]; call: Once }
  | { kind: 'wrong-digits'; at: string }
  | { kind: 'first-key'; at: string; person: string; entry: Entry; about: About };

/** Somebody who waits for a new device of theirs, and until when whatever had come is nothing to them. */
type Waiting = { person: string; until: string; shut: string | null };
/** The eight digits by which a first key comes in: only their sum, for whom, and how often others were typed. `taken`: the keys that were taken away for it, as long as no new one is there. `call`: the one that brought them. */
type Digits = { person: string; sum: string; until: string; wrong: number; used: boolean; taken: readonly string[]; call: Once };
/** `confirmed`: the computers that had counted the key and do so no more. */
export type Gone = { key: Key; confirmed: readonly string[]; at: string };
export type Book = {
  people: ReadonlyMap<string, Person>; keys: readonly Key[]; devices: ReadonlyMap<string, Device>; gone: readonly Gone[];
  expects: readonly Waiting[];
  /** Whom the page offered a second key, and who has decided about it. */
  offered: ReadonlyMap<string, { at: string; open: boolean }>;
  read: ReadonlyMap<string, string>;
  digits: Digits | null;
};
export const EMPTY: Book = { people: new Map(), keys: [], devices: new Map(), gone: [], expects: [], offered: new Map(), read: new Map(), digits: null };

const change = (book: Book, id: string, more: (key: Key) => Partial<Key>): Book => ({ ...book, keys: book.keys.map((key) => (key.entry.id === id ? { ...key, ...more(key) } : key)) });

/** Whoever waits no longer has done with all that came, also when it still waits for somebody else. */
const waitingOf = (book: Book, person: string, how: (before: Waiting | undefined) => Pick<Waiting, 'until' | 'shut'>): Book =>
  ({ ...book, expects: [...book.expects.filter((one) => one.person !== person), { person, ...how(book.expects.find((one) => one.person === person)) }] });
const withKey = (book: Book, { person, entry, about, at }: Pick<Key, 'person' | 'entry' | 'about' | 'at'>, waits: boolean, first = false): Book => ({ ...book, keys: [...book.keys, { person, entry, about, at, used: null, waits, compared: false, ended: null, mine: false, first, ...UNTRIED }] });
const shut = (at: string) => ({ until: at, shut: at });

export function after(book: Book, line: Line): Book {
  switch (line.kind) {
    case 'person': return { ...book, people: new Map(book.people).set(line.person.name, line.person) };
    case 'key': return withKey(book, line, line.waits);
    case 'let-in': return change(book, line.key, ({ entry }) => ({ waits: false, at: line.at, entry: { ...entry, vouched: line.vouched } }));
    case 'wrong': {
      const device = line.device ?? UNNAMED;
      return { ...book, keys: book.keys.map((key) => isOpenTo(book, { ...line, device }, key, line.at) ? { ...key, wrong: new Map(key.wrong).set(device, wrongOn(key, device) + 1) } : key) };
    }
    case 'away': return change(book, line.key, ({ away }) => ({ away: new Set([...away, line.device]) }));
    case 'compared': return { ...waitingOf(change(book, line.key, () => ({ compared: true, person: line.person })), line.person, () => shut(line.at)), devices: new Map([...book.devices].map(([id, device]) => [id, device.key === line.key ? { ...device, person: line.person } : device])) };
    case 'thrown': return { ...book, keys: book.keys.filter(({ entry }) => entry.id !== line.key), devices: new Map([...book.devices].filter(([, { key }]) => key !== line.key)) };
    case 'end': return change(book, line.key, () => ({ ended: { ...line.end, on: line.at } }));
    case 'gone': { const key = book.keys.find(({ entry }) => entry.id === line.key); return key ? { ...book, keys: book.keys.filter((one) => one !== key), gone: [...book.gone, { key, confirmed: line.confirmed, at: line.at }] } : book; }
    case 'mine': return change(book, line.key, () => ({ mine: true }));
    case 'device': return { ...change(book, line.key, () => ({ used: line.at })), devices: new Map(book.devices).set(line.device, { id: line.device, person: line.person, key: line.key, at: line.at }) };
    case 'expects': { const { until } = line; return waitingOf(book, line.person, (before) => until === null ? shut(line.at) : { until, shut: before?.shut ?? null }); }
    case 'second-key': return { ...book, offered: new Map(book.offered).set(line.person, { at: line.at, open: line.offered }) };
    case 'read': return { ...book, read: new Map(book.read).set(readBy(line.person, line.news), line.at) };
    case 'digits': {
      const { person, sum, until, taken, call } = line;
      const keys = book.keys.map((key) => key.ended === null && taken.includes(key.entry.id) ? { ...key, ended: { by: null, at: line.at, on: line.at } } : key);
      return { ...waitingOf({ ...book, keys }, person, () => shut(line.at)), digits: { person, sum, until, wrong: 0, used: false, taken, call } };
    }
    case 'first-key': return withKey({ ...book, digits: book.digits && { ...book.digits, used: true } }, line, false, true);
    case 'wrong-digits': return { ...book, digits: book.digits && { ...book.digits, wrong: book.digits.wrong + 1 } };
  }
}
export const readBy = (person: string, news: string) => JSON.stringify([person, news]);

/** After five wrong tries a device cannot let this key in any more. Another one still can. */
export const TRIES = 5;
/** An older desk did not write on which device the digits were wrong. Such a try counts on every one. */
const UNNAMED = '';
const wrongOn = ({ wrong }: Pick<Key, 'wrong'>, device: string) => wrong.get(device) ?? 0;
/** Nobody has typed digits for a key yet. */
export const UNTRIED: Pick<Key, 'wrong' | 'away'> = { wrong: new Map(), away: new Set() };
/** So long the page of a person waits for a new device, and so long the key that it brought waits for its digits. */
export const WAITS_MS = 10 * MINUTE;
export const isWaiting = ({ waits, at }: Key, now: string) => waits && later(at, WAITS_MS) > now;
/** So many devices that nobody has claimed wait at a time. The oldest one gives way, or a stranger could keep everybody else out. */
export const UNCLAIMED_MOST = 5;
/** So long the eight digits for a first key are good. */
export const DIGITS_MS = 15 * MINUTE;
/** The digits that still let a key in, or null. */
export const digitsIn = ({ digits }: Book, now: string) => digits && digits.used === false && digits.wrong < TRIES && digits.until > now ? digits : null;
/** Whether a key is this person's, or may be: it came while they waited for a device, and nobody has typed its digits yet. */
export const isFor = (book: Book, person: string, key: Key) =>
  key.person === person || (key.person === null && book.expects.some((one) => one.person === person && one.until > key.at && (one.shut === null || key.at > one.shut)));
export const triesOf = (key: Key, device: string) => TRIES - wrongOn(key, UNNAMED) - (device === UNNAMED ? 0 : wrongOn(key, device));
/** Whether somebody may type the digits of this key on this device. */
export const isOpenTo = (book: Book, { person, device }: { person: string; device: string }, key: Key, now: string) => isWaiting(key, now) && isFor(book, person, key) && !key.away.has(device) && triesOf(key, device) > 0;
/** Neither ended nor waiting for the person to let it in. */
export const isGood = (key: Key) => key.ended === null && key.waits === false;
/** Whether what this key of the person signed may still leave the desk. */
export const isCounting = (book: Book, person: string, id: string) => { const key = keyIn(book, id); return key?.person === person && isGood(key); };
export const keysOf = (book: Book, person: string) => book.keys.filter((key) => key.person === person);
/** The ended ones too, also when no computer counts them any more. */
export const everyKey = (book: Book) => [...book.keys, ...book.gone.map(({ key }) => key)];
export const keyIn = (book: Book, id: string) => everyKey(book).find(({ entry }) => entry.id === id) ?? null;

/** The list as the checker reads it: all of it, or only the keys that count. */
export const listOf = (book: Book, some: (key: Key) => boolean = () => true) =>
  ({ people: [...book.people.keys()].map((name) => ({ name, keys: everyKey(book).filter((key) => key.person === name && some(key)).map(({ entry, ended }) => ({ ...entry, until: ended?.on ?? entry.until })) })) });
