import { between, HOUR, later, MINUTE } from '../../shared/domain/moment.ts';
import type { Copied } from '../forms/copied.ts';

/** The copy is made at the first run of a day. Between that of one day just after midnight and that of the next just before it lie almost 48 hours, and 49 when the clocks go back. One that is older missed its day. */
export const OLD_MS = 50 * HOUR;
/** Two computers never have quite the same time. */
const APART_MS = 5 * MINUTE;
/** `none`: nobody has told the desk of any, which is no fault. `unknown`: nobody knows whether it holds. */
export type Copy = { is: 'none' } | { is: 'unknown'; why: 'closed' | 'damaged' | 'ahead' } | { is: 'failed' | 'old' | 'holds' } & Pick<Copied, 'tried' | 'copied' | 'where'>;

/** `said`: null for a text that nobody can read. */
export function copyOf(said: Copied | null | 'nothing there' | 'could not ask', now: string): Copy {
  if (said === 'nothing there') return { is: 'none' };
  if (said === 'could not ask' || said === null) return { is: 'unknown', why: said === null ? 'damaged' : 'closed' };
  const { tried, held, copied, where } = said;
  if (tried > later(now, APART_MS)) return { is: 'unknown', why: 'ahead' };
  return { is: held === false || copied === null ? 'failed' : between(copied, now) > OLD_MS ? 'old' : 'holds', tried, copied, where };
}
