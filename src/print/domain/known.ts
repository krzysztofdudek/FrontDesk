import { between, dayOf, earliest, latest, SECOND } from '../../shared/domain/moment.ts';
import type { Difference } from './doubt.ts';

/** The lowest and the highest hour that the clock showed. */
export type Range = { low: string; high: string };
/** A page that was not the known one. `days` counts the days with a look since it ended. `joined` says that it covers several, so no known print takes it away. `silent` says that nothing strange came: only a file kept silent beside a list that answered. */
export type Entry = Difference & { days: number; joined: boolean; silent: boolean };
/** What a look found that nobody knows, before another look has said what it was. `whole` is false when only a part came. */
export type Unsure = { print: string; whole: boolean };
/** What is known of one address: the last good look, and the hours since; every print that was good here, the last one last; the day of the last look; and what differed. */
export type Known = Range & { checked: string | null; shown: readonly string[]; day: string | null; unsure: Unsure | null; differed: readonly Entry[] };

export const unseen = ({ low, high }: Range): Known => ({ low, high, checked: null, shown: [], day: null, unsure: null, differed: [] });
/** An ended entry goes when the page was looked at on so many more days. */
const KEPT_DAYS = 30;
/** A page that is another one at every look would fill the disk. This many open ones hold the doubt as well as more would. */
const OPEN_AT_MOST = 100;
/** An update is over sooner. A file that kept silent for longer did so for another reason. */
const UPDATE_AT_MOST = 180 * SECOND;
/** So many prints that were good are kept, which is years of versions. */
const SHOWN_AT_MOST = 200;
/** Above this, neighbours are joined, for none may be lost. */
const ENDED_AT_MOST = 100;

const isOpen = ({ until }: Difference) => until === null;

export const wider = (one: Range, other: Range): Range => ({ low: earliest(one.low, other.low), high: latest(one.high, other.high) });
/** The clock showed these hours too, and shows `at` now. What is open reaches down to the lowest. */
export function shown(one: Known, hours: Range, at: string): Known {
  const range = wider(one, hours);
  return {
    ...one, ...range, checked: one.checked !== null && one.checked > at ? null : one.checked,
    differed: one.differed.map((entry) => (isOpen(entry) ? { ...entry, since: earliest(entry.since, range.low) } : entry)),
  };
}

/** A look counts a day for every ended entry, once for each day. */
function looked(one: Known, at: string): Known {
  const day = dayOf(at);
  return one.day === day ? one : { ...one, day, differed: one.differed.map((entry) => (isOpen(entry) ? entry : { ...entry, days: entry.days + 1 })).filter(({ days }) => days < KEPT_DAYS) };
}

type Ended = Entry & { until: string };
const join = (one: Ended, other: Ended): Ended => ({ print: other.print, since: earliest(one.since, other.since), until: latest(one.until, other.until), days: Math.min(one.days, other.days), joined: true, silent: one.silent && other.silent });
const gap = (one: Ended, other: Ended) => Math.max(between(one.until, other.since), between(other.until, one.since));
/** Those two next to each other become one that lie closest, so that it covers little that was right. */
function fewer(ended: readonly Ended[]): readonly Ended[] {
  if (ended.length <= ENDED_AT_MOST) return ended;
  const gaps = ended.slice(1).map((entry, index) => gap(ended[index] as Ended, entry));
  const at = gaps.indexOf(Math.min(...gaps));
  return fewer([...ended.slice(0, at), join(ended[at] as Ended, ended[at + 1] as Ended), ...ended.slice(at + 2)]);
}

function opened(one: Known, print: string, silent: boolean): Known {
  const open = one.differed.filter(isOpen);
  if (open.length >= OPEN_AT_MOST || open.some((entry) => entry.print === print)) return { ...one, unsure: null };
  return { ...one, unsure: null, differed: [...one.differed, { print, since: one.low, until: null, days: 0, joined: false, silent }] };
}
export const differs = (one: Known, at: string, print: string, silent: boolean): Known => opened(looked(one, at), print, silent);

/** Whether this computer got the first of two known prints later than the second. */
export type IsNewer = (print: string, than: string) => boolean;
/**
 * The page was right. A strange print just before it was a page of its own, unless an update came in the middle of that look:
 * a print newer than any that this page has shown here. So one that comes back after a step back is none. When an update
 * comes, a file that kept silent just before it did so because of it.
 */
export function right(one: Known, at: string, print: string, isNewer: IsNewer): Known {
  const isUpdate = one.shown.length > 0 && one.shown.every((before) => isNewer(print, before));
  const now = looked(one, at);
  const { differed, day, high } = one.unsure?.whole && !isUpdate ? opened(now, one.unsure.print, false) : now;
  const left = isUpdate ? differed.filter((entry) => !(isOpen(entry) && entry.silent && between(entry.since, high) <= UPDATE_AT_MOST)) : differed;
  const shown = [...one.shown.filter((before) => before !== print), print].slice(-SHOWN_AT_MOST);
  return { low: at, high: at, checked: at, shown, day, unsure: null, differed: fewer(left.map((entry) => ({ ...entry, until: entry.until ?? high }))) };
}

/** What turned out to be a version that this computer now has was no other page. */
export function without(one: Known, print: string): Known {
  return { ...one, unsure: one.unsure?.print === print ? null : one.unsure, differed: one.differed.filter((entry) => entry.joined || entry.print !== print) };
}

const covers = (one: Entry, { print, since, until }: Difference) =>
  (one.joined || one.print === print) && one.since <= since && (one.until === null || (until === null ? one.until > since : one.until >= until));
/** The differences that are in none of the entries, as entries. */
export const missingIn = (one: Known, differed: readonly Difference[]): readonly Entry[] =>
  differed.filter((lost) => !one.differed.some((entry) => covers(entry, lost))).map((lost) => ({ ...lost, days: 0, joined: false, silent: false }));
