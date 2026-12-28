import type { Result } from '../../shared/domain/result.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import type { deviceOf } from '../domain/asked.ts';
import { keyIn, type Book } from '../domain/book.ts';
import type { Seer } from '../domain/may.ts';

/** `key`: the one that signed this answer and has ended since. */
type Entry = { kind: string; id: string; at: string; key?: string | null };
type Ended = { item: string; why: string; person?: string; device?: string | null; pick?: number | null; quotes?: string | null; at: string };
/** What the other areas made for this person, each by a view of its own. */
export type Parts<Waits, Log extends Entry, Doubt, News, Alarm, Keys, Calls> = {
  at: string; address: string; runs: string; waits: Waits; odd: readonly { why: string; project: string | null; at: string }[]; doubt: Doubt;
  ended: readonly (Omit<Ended, 'device'> & { key?: string; device?: null })[]; log: readonly Log[]; news: readonly News[]; alarms: readonly Alarm[]; keys: Keys; calls: Calls;
  /** The disk of the desk takes nothing new, so whatever is sent now comes back. */
  full: boolean;
  /** So many bytes of this person's files still go here, and whether the disk takes none from anybody. */
  files: { left: number; short: boolean };
  /** Whether there is anything that knows how the computers stand. */
  computers: boolean;
  /** Whether somebody coordinates here, with whom whoever runs the page can talk. */
  isLed: boolean;
  /** The desk cannot read the talk, and with it the alarms: its name, by which somebody finds where to look. Null while it can. */
  noTalk: string | null;
};

/** All that the page of this person shows, in one piece. */
export function lookOf<Waits, Log extends Entry, Doubt, News, Alarm, Keys extends { offer: readonly Entry[]; news: readonly object[] }, Calls>(who: Seer, book: Book, { at, address, runs, waits, odd, doubt, ended, log, news, alarms, calls, computers, full, files, isLed, noTalk, keys: { offer, news: ofKeys, ...keys } }: Parts<Waits, Log, Doubt, News, Alarm, Keys, Calls>) {
  const endOf = (id: string) => { const key = keyIn(book, id); return key?.ended ? { name: key.about.name, device: key.about.device, at: key.ended.on } : null; };
  const all = [...log, ...offer].toSorted((one, other) => Date.parse(one.at) - Date.parse(other.at));
  const deviceOfKey = (key: string | undefined) => key === undefined ? null : keyIn(book, key)?.about.device ?? null;
  return {
    at, you: { name: who.name, runs: who.runsThePage, coordinator: who.runsThePage && isLed, area: who.areas[0] ?? null }, areas: who.areas.slice(1), projects: who.projects, runs, address, first: all.length === 0,
    waits, odd, doubt, ended: ended.map(({ key, ...one }) => ({ ...one, device: deviceOfKey(key) })), log: all.map((one) => one.key ? { ...one, key: endOf(one.key) } : one), news: [...news, ...ofKeys], alarms, calls, computers, full, files, noTalk: who.runsThePage ? noTalk : null, ...keys,
  };
}
/** The talk goes in parts, for nearly all of it is what it was a minute ago. Its entries say by their names where a part ends, so whatever comes or goes changes the part where it stands and no other. */
const endsPart = ({ id }: { id: string }) => sumOf(id).startsWith('0');
function partsOf<One extends { id: string }>(log: readonly One[], has: ReadonlySet<unknown>) {
  const ends = log.flatMap((one, at) => endsPart(one) || at === log.length - 1 ? [at + 1] : []);
  return ends.map((end, n) => {
    const all = log.slice(ends[n - 1] ?? 0, end);
    const sum = sumOf(JSON.stringify(all)).slice(0, 16);
    return has.has(sum) ? { sum } : { sum, all };
  });
}
/** The same once more is told in one word, by the sum that the page has of it. The hour is new each time. A page that names the parts of the talk that it has gets the others alone. */
export function answeredTo<Look extends { at: string; log: readonly { id: string }[] }>(_who: Seer, look: Look, { sum: before, parts }: { sum?: unknown; parts?: unknown }) {
  const { at, ...rest } = look;
  const sum = sumOf(JSON.stringify(rest));
  if (sum === before) return { sum, at };
  return Array.isArray(parts) ? { sum, at, look: { ...look, log: [] }, log: partsOf(look.log, new Set(parts)) } : { sum, at, look };
}
/** A device whose key has ended hears when, and from which kind of device. Everybody else hears nothing. */
export function doorFor(who: Seer, book: Book, from: ReturnType<typeof deviceOf>) {
  const ended = who.name === null ? from?.key.ended ?? null : null;
  return ended && { door: ended.by === null ? { kind: 'taken', at: ended.on, from: null } : { kind: 'removed', at: ended.on, from: keyIn(book, ended.by)?.about.device ?? null } };
}
/** What became of something that was handed in: done, or the word for why not. */
export const repliedTo = <Value>(_who: Seer, came: Result<Value>) => came.ok ? { done: came.value } : { refused: came.refused, ...came.hours && { at: came.hours.at, after: came.hours.after } };
/** The new device hears that somebody waits for one, and nothing of who. */
export const awaitedAs = (_who: Seer, came: Result<null>) => came.ok ? { done: null } : null;
/** A browser that has lost what it knew hears whose its key is. */
export const joinedAs = (_who: Seer, came: Result<{ person: string }>) => came.ok ? { person: came.value.person } : null;
export const bytesFor = (_who: Seer, bytes: Uint8Array | null) => bytes;
/** Whoever is not known here hears the same as when nothing had ever been there. */
export const nothingFor = (_who: Seer) => null;
/** What a page has to know before it asks for a key: the hour here, where keys sign, and until when eight digits let a first key in. */
export const placeFor = (_who: Seer, place: { at: string; site: string; pages: readonly string[]; digits: string | null }) => place;
/** Whether somebody who may ask is behind it at all. */
export const isKnown = (who: Seer): boolean => who.name !== null || who.computer !== null;
