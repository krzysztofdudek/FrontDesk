import { BEFORE_KEY, checker, isBefore, isEarly, type End, type Entry, type Proof } from '../../people/offers.ts';
import { canonical, momentOf } from '../../shared/both/signed.js';
import { earliest, MINUTE } from '../../shared/domain/moment.ts';

/** What a person said when they ended a key without another one, as somebody wrote it down on the computer itself. */
export type Spoken = { words: string; at: string; on: string };
/**
 * A line of the list of keys that a computer keeps for itself. `came`: the desk told of a key. `compared`: somebody typed its digits here,
 * read from the screen of the person. `ended`: it counts no more, whoever says so.
 */
export type KeyLine =
  | { kind: 'came' | 'compared'; at: string; person: string; entry: Entry }
  | { kind: 'ended'; at: string; key: string; ended: End | Spoken };
type Held = { person: string; entry: Entry };
/** `waits`: keys that nobody has compared here, and for which no key that counts has vouched. `ended`: the ids that never count again, also of keys that came later than their end. */
export type OwnKeys = { all: readonly Held[]; waits: readonly Held[]; ended: readonly string[] };
const NO_KEYS: OwnKeys = { all: [], waits: [], ended: [] };
export type WrongHour = 'before-key' | 'before-question';
type Word = { word: string; strength?: string; page?: string; digits?: string };

const listed = (all: readonly Held[]) => ({ people: [...new Set(all.map(({ person }) => person))].map((name) => ({ name, keys: all.filter(({ person }) => person === name).map(({ entry }) => entry) })) });
const counting = (all: readonly Held[]) => all.filter(({ entry }) => entry.until === null);
/** The place of an entry with the same id is taken by the new one. */
const withOne = (all: readonly Held[], one: Held) => [...all.filter(({ entry }) => entry.id !== one.entry.id), one];

/** Whether a key that counts here vouched for this one. */
function isVouchedFor(all: readonly Held[], { person, entry }: Held): boolean {
  const by = entry.vouched?.by;
  return entry.until === null && counting(all).some((one) => one.person === person && one.entry.id === by) && (checker.checkKey(person, entry, listed(all)) as Word).word === 'good';
}
/** Lets in whatever waits and is vouched for now, and then whatever those vouch for. */
function settled(keys: OwnKeys): OwnKeys {
  const next = keys.waits.find((one) => isVouchedFor(keys.all, one));
  return next ? settled({ ...keys, all: withOne(keys.all, next), waits: keys.waits.filter((one) => one !== next) }) : keys;
}

const after = (pages: readonly string[]) => (keys: OwnKeys, line: KeyLine): OwnKeys => {
  if (line.kind === 'ended') return {
    all: keys.all.map((one) => one.entry.id === line.key && one.entry.until === null ? { ...one, entry: { ...one.entry, until: line.at } } : one),
    waits: keys.waits.filter(({ entry }) => entry.id !== line.key), ended: [...keys.ended, line.key],
  };
  const { person, entry } = line;
  /** A key that may also sign on a page that is none of ours counts for nothing here. */
  if (keys.ended.includes(entry.id) || !entry.pages.every((page) => pages.includes(page))) return keys;
  const waits = keys.waits.filter((one) => one.entry.id !== entry.id);
  return settled(line.kind === 'compared' ? { ...keys, all: withOne(keys.all, { person, entry }), waits } : { ...keys, waits: [...waits, { person, entry }] });
};
/** `pages`: the addresses of the page that this computer was told of. */
export const ownKeysFrom = (lines: readonly KeyLine[], pages: readonly string[]): OwnKeys => lines.reduce(after(pages), NO_KEYS);

/** A key as another program gets it, with which it checks a signature by itself. `counts`: whether this very entry does so here now. `until`: when the key ended, whichever address stands in the entry. */
export type GivenKey = { person: string; digits: string; counts: boolean; from: string; until: string | null; entry: Entry & { ended?: End } };
const placeOf = ({ person, entry: { id, site, pages } }: Held) => canonical({ person, id, site, pages: [...pages] });
/** When this key ended and who signed that: the moment that was signed, or the one when it was written down here, whichever is earlier, to the second. */
function endOf(lines: readonly KeyLine[], id: string): { until: string | null; ended: End | null } {
  const ends = lines.filter((line) => line.kind === 'ended').filter(({ key }) => key === id);
  const signed = ends.map(({ ended }) => ended).find((ended) => 'signed' in ended) ?? null;
  const all = [...ends.map(({ at }) => at), ...signed ? [signed.at] : []].map((at) => momentOf(Date.parse(at)));
  return { until: all.length ? all.reduce(earliest) : null, ended: signed };
}
/** Every key that counts here or ever did, once for each address of the page with which it did so. An address that was given up is known by the key whose digits were typed under it. */
export function everCounted(lines: readonly KeyLine[], pages: readonly string[]): readonly GivenKey[] {
  const before = lines.flatMap((line) => line.kind === 'compared' && !line.entry.pages.every((page) => pages.includes(page)) ? [line.entry.pages] : []);
  const found = new Map<string, Held>();
  let now = NO_KEYS;
  for (const ours of [...new Map(before.map((some) => [canonical([...some]), some])).values(), pages]) {
    now = NO_KEYS;
    for (const line of lines) { now = after(ours)(now, line); for (const one of now.all) found.set(placeOf(one), one); }
  }
  const counted = counting(now.all).map(placeOf);
  return [...found].map(([place, { person, entry }]) => {
    const { until, ended } = endOf(lines, entry.id);
    const { digits = '' } = checker.digits(person, firstOf(entry), { people: [] }) as Word;
    return { person, digits: digits.replaceAll(' ', ''), counts: counted.includes(place), from: entry.from, until, entry: { ...entry, until, ...ended && { ended } } };
  });
}

/** What the desk tells of a key: whose it is, who let it in and who ended it. All of it is only paper until a key that counts here has signed it. */
export type Told = { person: string; entry: Entry & { ended?: End } };
/** The lines that this computer adds to its list for what the desk told, in the order in which it was signed: a key that was let in may have ended the one that let it in. */
export function learned(keys: OwnKeys, told: readonly Told[], pages: readonly string[], now: string): readonly KeyLine[] {
  const steps = told.flatMap(({ person, entry: { ended, ...whole } }) => {
    const [entry, isKnown] = [{ ...whole, until: null }, [...keys.all, ...keys.waits].some((one) => one.entry.id === whole.id) || keys.ended.includes(whole.id)];
    const line: KeyLine = { kind: 'came', at: now, person, entry };
    return [...isKnown ? [] : [{ at: entry.vouched?.at ?? '', person, line, ended: null }], ...ended && !keys.ended.includes(whole.id) ? [{ at: ended.at, person, line, ended }] : []];
  }).toSorted((one, other) => one.at < other.at ? -1 : one.at > other.at ? 1 : 0);
  const lines: KeyLine[] = [];
  let so = keys;
  for (const { person, line, ended } of steps) {
    if (line.kind !== 'came') continue;
    const next: KeyLine = ended ? { kind: 'ended', at: now, key: line.entry.id, ended } : line;
    if (ended && !isEndedBy(so, person, line.entry, ended)) continue;
    lines.push(next);
    so = after(pages)(so, next);
  }
  return lines;
}
/** Whether a key that counts here signed this end. The last key of a person does not end that way. */
function isEndedBy({ all }: OwnKeys, person: string, entry: Entry, ended: End): boolean {
  const own = counting(all).filter((one) => one.person === person);
  return own.some((one) => one.entry.id !== entry.id) && (checker.checkEnded(person, { ...entry, until: ended.at, ended }, listed(counting(all))) as Word).word === 'good';
}
/** What this computer says to the desk of each key that it knows: null when it counts here, else why not. */
export const countsOf = ({ all, waits, ended }: OwnKeys): readonly { key: string; why: string | null }[] => [
  ...counting(all).map(({ entry }) => ({ key: entry.id, why: null })), ...waits.map(({ entry }) => ({ key: entry.id, why: 'unknown-key' })), ...[...new Set(ended)].map((key) => ({ key, why: 'ended' })),
];
export const hasKeyOf = ({ all }: OwnKeys) => counting(all).length > 0;

/** The clocks of a desk and of a computer may stand so many minutes apart before the desk takes nothing more from there. */
export const APART_MOST = 5;
/** Who signed this, by the keys that count on this computer alone, and on which page. Otherwise the word of the checker. An hour before the key was made is a remark for `hourOf` and no reason to refuse what the desk has taken. */
export function signedBy({ all }: OwnKeys, { text, signed }: Proof, now: string): { ok: true; strength: 'finger' | 'session'; page: string } | { ok: false; word: string } {
  const { word, strength, page = '' } = checker.checkAnswer(text, signed, listed(counting(all))) as Word;
  if (word !== 'good' && word !== BEFORE_KEY) return { ok: false, word };
  return isEarly(text.at, now, APART_MOST * MINUTE) ? { ok: false, word: 'too-early' } : { ok: true, strength: strength === 'finger' ? 'finger' : 'session', page };
}

/** Why the hour of something that was signed cannot be right, by its key and by the hour of its question, or null. `since`: null where nobody here knows when it was asked. */
export function hourOf({ all }: OwnKeys, { person, key, at }: Proof['text'], since: string | null): WrongHour | null {
  const from = all.find((one) => one.person === person && one.entry.id === key)?.entry.from;
  return from !== undefined && isBefore(at, from) ? BEFORE_KEY : since !== null && isBefore(at, since) ? 'before-question' : null;
}

/** A first key has nobody who vouches for it. What the desk says of that is nothing to a computer that compares the digits. */
export const firstOf = ({ id, public: whole, site, pages, from }: Entry): Entry => ({ id, public: whole, site, pages, from, until: null });
/** The one of these keys that shows these digits, or null. */
export const shownBy = ({ all, ended }: OwnKeys, person: string, digits: string, some: readonly Entry[]): Entry | null =>
  some.map(firstOf).find((entry) => !ended.includes(entry.id) && (checker.digits(person, entry, listed(all)) as Word).digits?.replaceAll(' ', '') === digits) ?? null;
/** Whose key here has these digits, whether it counts, still waits or has ended, and how many others of the same person count. */
export function heldAs({ all, waits, ended }: OwnKeys, digits: string): { person: string; key: string; from: string; isEnded: boolean; counts: boolean; others: number } | null {
  const one = [...all, ...waits].find(({ person, entry }) => (checker.digits(person, firstOf(entry), { people: [] }) as Word).digits?.replaceAll(' ', '') === digits);
  if (!one) return null;
  const { person, entry: { id, from } } = one;
  return { person, key: id, from, isEnded: ended.includes(id), counts: counting(all).some((other) => other.entry.id === id), others: counting(all).filter((other) => other.person === person && other.entry.id !== id).length };
}
