import { uptime } from 'node:os';
import type { Clock } from '../../ports/clock.ts';

/** A longer wait would come at once: the timer of Node holds no larger number. */
const LONGEST_MS = 2 ** 31 - 1;

export const systemClock = (timer: (what: () => void, ms: number) => void = setTimeout): Clock => ({
  now: () => new Date().toISOString(),
  zone: () => new Intl.DateTimeFormat().resolvedOptions().timeZone,
  passed: () => Math.round(uptime() * 1000),
  after(ms, what) {
    if (ms > LONGEST_MS) throw new RangeError(`a wait of ${ms} ms is longer than the timer holds`);
    timer(() => { void what(); }, ms);
  },
});
