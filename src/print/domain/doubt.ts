import { between, earliest, HOUR, later, latest } from '../../shared/domain/moment.ts';

/** A page that was not the known one: its print, the last moment before it when the page was right, and when it was right again. */
export type Difference = { print: string; since: string; until: string | null; /** Only a file stayed away, as with a poor network. All that came was held against our own files, and was right. */ silent?: boolean };
/** What one computer can say of a page. `checked` is the last moment when it was right, or null when it never was. */
export type Compared = { page: string; checked: string | null; differed: readonly Difference[] };
/** The installed version, when this computer has learned it with other files: whoever installed it again gave it no new number. `print` is that of the files here now. */
export type Again = { version: string; print: string };
export type Doubt = { why: 'cannot-check' | 'page-differs'; since: string | null };
/** A computer knows another page than the one that is served, and has not found the right one again. */
export const isDifferent = ({ why, until }: { why: string; until: string | null }) => why === 'page-differs' && until === null;

/** What that says of a page that differs. `isServed`: the page is the one that is installed here now, so it is an update. Null when the page does not differ, or the version was installed once. */
export function againAt({ differed }: Compared, again: Again | null): { version: string; isServed: boolean } | null {
  const open = differed.filter(({ until }) => until === null);
  return again && open.length > 0 ? { version: again.version, isServed: open.every(({ print }) => print === again.print) } : null;
}

const CHECKED_FOR = HOUR;
/** As long as a tab of that page may stay open. */
const DIFFERS_FOR = 2 * HOUR;

/**
 * When something was signed: the moment that stands in it, and the one when this computer first saw it. `isBetween`: nobody found it good at the second one, so it may have been signed
 * at any time between the two, whatever stands in it, and from the hour on when it was asked, where this computer knows that.
 */
export type Times = { moments: readonly string[]; asked: string | null; isBetween: boolean };
/** Whether the page was another one at some moment from here to there, or a tab of it may still have been open. */
const reaches = ({ since, until }: Difference, from: string, to = from) => since <= to && (until === null || from <= later(until, DIFFERS_FOR));
const around = ({ differed }: Compared, at: string) => differed.filter((one) => reaches(one, at));
/** One that was only silent counts for the two moments alone. */
function aroundAll({ differed }: Compared, { moments, asked, isBetween }: Times) {
  const all = asked === null ? moments : [...moments, asked];
  return differed.filter((one) => isBetween && one.silent !== true ? reaches(one, all.reduce(earliest), all.reduce(latest)) : moments.some((at) => reaches(one, at)));
}
/**
 * From when to when the page was another one around these times, and from when on an answer counts again. Null in `until` and `again` while it still is.
 * `silent`: only a file of it stayed away each time, and all else was right. `leaves`: the address of one that was changed and is right again. It lives on in a phone where it stays open, or left something of its own. Null after one of which only a file stayed away.
 */
export function awayAround(compared: Compared, times: Times): { since: string; until: string | null; again: string | null; silent: boolean; leaves: string | null } | null {
  const all = aroundAll(compared, times);
  if (all.length === 0) return null;
  const until = all.some((one) => one.until === null) ? null : all.map((one) => one.until ?? '').reduce(latest);
  const silent = all.every((one) => one.silent === true);
  return { since: all.map(({ since }) => since).reduce(earliest), until, again: until === null ? null : later(until, DIFFERS_FOR), silent, leaves: until !== null && !silent ? compared.page : null };
}

/** Whether this computer vouches at this moment for what is signed on the page. A `checked` that is still to come was written under another clock and says nothing. */
export function doubtOf(compared: Compared, at: string): Doubt | null {
  const [{ checked }, now] = [compared, around(compared, at)];
  if (now.length) return { why: 'page-differs', since: now.map(({ since }) => since).reduce(earliest) };
  return isFresh(checked, at) ? null : { why: 'cannot-check', since: checked };
}
/** Whether what was said at that moment still counts. */
export function isFresh(said: string | null, now: string): boolean {
  const age = said === null ? -1 : between(said, now);
  return age >= 0 && age <= CHECKED_FOR;
}
/**
 * The same for something that was signed before. A good look that came after both moments vouches too, for whatever was wrong between would stand in `differed`. One that is still to come at `now` says nothing.
 */
export function doubtAbout(compared: Compared, times: Times, now: string): Doubt | null {
  const away = awayAround(compared, times);
  if (away) return { why: 'page-differs', since: away.since };
  const [{ checked }, { moments }] = [compared, times];
  return checked !== null && checked <= now && moments.every((at) => between(checked, at) <= CHECKED_FOR) ? null : { why: 'cannot-check', since: checked };
}
