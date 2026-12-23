import { between, earliest, HOUR, later } from '../../shared/domain/moment.ts';

/** A page that was not the known one: its print, the last moment before it when the page was right, and when it was right again. */
export type Difference = { print: string; since: string; until: string | null };
/** What one computer can say of a page. `checked` is the last moment when it was right, or null when it never was. */
export type Compared = { page: string; checked: string | null; differed: readonly Difference[] };
export type Doubt = { why: 'cannot-check' | 'page-differs'; since: string | null };

const CHECKED_FOR = HOUR;
/** As long as a tab of that page may stay open. */
const DIFFERS_FOR = 2 * HOUR;

/** Whether this computer vouches at this moment for what is signed on the page. A `checked` that is still to come was written under another clock and says nothing. */
export function doubtOf({ checked, differed }: Compared, at: string): Doubt | null {
  const now = differed.filter(({ since, until }) => since <= at && (until === null || at <= later(until, DIFFERS_FOR)));
  if (now.length) return { why: 'page-differs', since: now.map(({ since }) => since).reduce(earliest) };
  const age = checked === null ? null : between(checked, at);
  return age !== null && age >= 0 && age <= CHECKED_FOR ? null : { why: 'cannot-check', since: checked };
}
