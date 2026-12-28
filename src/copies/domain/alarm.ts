import { COPY_OLD_MS } from '../../people/offers.ts';
import { between, HOUR, later, MINUTE } from '../../shared/domain/moment.ts';

/** When a desk starts after its computer was off, the other one needs so long to come and fetch a copy. */
const FETCHES_MS = 2 * HOUR;
/** Two hours of one computer that lie further apart were never both right. */
const APART_MS = 5 * MINUTE;
/** `copied`: the last good copy, by the hour of the desk. `begun`: when this desk began to wait for one, and `waited` how long ago. `awake`: so long it answers without a break. */
export type Waits = { copied: string | null; begun: string; waited: number; awake: number; now: string };

/** Whether the desk has to say that its copy is too old: `old` with the hour of the last good one, `none` when it heard of none. `fine` ends what was said before, and with `soon` nothing changes. */
export function copyStands({ copied, begun, waited, awake, now }: Waits): { is: 'fine' } | { is: 'soon' } | { is: 'old' | 'none'; since: string } {
  /** One from a time that is still to come says nothing. */
  const last = copied !== null && copied <= later(now, APART_MS) ? copied : null;
  if (last === null ? waited <= COPY_OLD_MS : between(last, now) <= COPY_OLD_MS) return { is: last === null ? 'soon' : 'fine' };
  return awake < FETCHES_MS ? { is: 'soon' } : last === null ? { is: 'none', since: begun } : { is: 'old', since: last };
}
