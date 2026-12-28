import type { Result } from '../../shared/domain/result.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import type { Seer } from '../domain/may.ts';

/** `key`: the one that signed this answer. The page hears of no key. */
type Entry = { kind: string; id: string; at: string; key?: string | null };
type Ended = { item: string; why: string; person?: string; pick?: number | null; quotes?: string | null; at: string };
/** What the other areas made for this person, each by a view of its own. */
export type Parts<Waits, Log extends Entry, News, Alarm, Calls, Over> = {
  /** The question that the page asked about by its name and that no longer waits, or null. */
  over: Over | null; at: string; address: string; runs: string; waits: Waits; odd: readonly { why: string; project: string | null; at: string }[];
  ended: readonly (Ended & { key?: string })[]; log: readonly Log[]; news: readonly News[]; alarms: readonly Alarm[]; calls: Calls;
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
  /** The threads with which the page may talk, and the one that is open on it. Null where no computer lets it. */
  agents?: unknown;
  agent?: unknown;
  /** What agents sent on a consent of this person, only while the page shows it. */
  sent?: unknown;
};

/** What an open page of 0.1.8 waits for, to be dropped with the next version. Without it that page stands still, or says that it opens with a key. */
const FOR_A_PAGE_OF_BEFORE = { keys: [], removed: [], unknownKey: null, doubt: null } as const;

/** All that the page of this person shows, in one piece. */
export function lookOf<Waits, Log extends Entry, News, Alarm, Calls, Over>(who: Seer, { at, address, runs, waits, odd, ended, log, news, alarms, calls, computers, full, files, isLed, noTalk, over, agents = null, agent = null, sent }: Parts<Waits, Log, News, Alarm, Calls, Over>) {
  return {
    at, you: { name: who.name, runs: who.runsThePage, coordinator: who.runsThePage && isLed, area: who.areas[0] ?? null }, areas: who.areas.slice(1), projects: who.projects, runs, address, first: log.length === 0,
    waits, odd, ended: ended.map(({ key: _, ...one }) => ({ ...one, device: null })), log: log.map((one) => one.key ? { ...one, key: null } : one), news, alarms, calls, computers, full, files, noTalk: who.runsThePage ? noTalk : null, agents: who.runsThePage ? agents : null, agent: who.runsThePage ? agent : null, ...FOR_A_PAGE_OF_BEFORE, ...over && { over }, ...sent !== undefined && { sent },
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
/** What became of something that was handed in: done, or the word for why not. */
export const repliedTo = <Value>(_who: Seer, came: Result<Value>) => came.ok ? { done: came.value } : { refused: came.refused, ...came.hours && { at: came.hours.at, after: came.hours.after } };
export const bytesFor = (_who: Seer, bytes: Uint8Array | null) => bytes;
/** Whoever is not known here hears the same as when nothing had ever been there. */
export const nothingFor = (_who: Seer) => null;
/** Whether it is up, with its hour, by which a computer signs whose clock is wrong. */
export const placeFor = (_who: Seer, place: { at: string }) => place;
/** Whether somebody who may ask is behind it at all. */
export const isKnown = (who: Seer): boolean => who.name !== null || who.computer !== null;
