import type { Clock } from '../../../src/shared/ports/clock.ts';

/** The clock of an invented computer. It stands still until somebody lets time pass, and can be set wrong or put to sleep. */
export type HeldClock = Clock & {
  /** Time passes. Whatever is due comes in its order, and each has ended before the next begins. */
  pass(ms: number): Promise<void>;
  /** Something takes this long, forever with Infinity. Whoever lets time pass does not wait for it, and other things come meanwhile. */
  held(ms: number): Promise<void>;
  /** Somebody sets the clock. What waits goes on waiting as long as before. */
  set(moment: string): void;
  /** The computer sleeps: the hour goes on and nothing comes. */
  closeLid(): void;
  openLid(): void;
  /** What waited is gone, as after a stop of the program. */
  forget(): void;
  /** The computer is started anew. */
  reboot(): void;
};

/** Whoever is at work asks the clock something again long before so many steps have passed. */
const QUIET = 300;

export function invented(start = '2031-03-10T09:00:00.000Z', zone = 'Asia/Kathmandu'): HeldClock {
  let [wall, ran, up, asleep] = [Date.parse(start), 0, 0, false];
  let hold: (() => void) | null = null;
  /** What began and was held, and has not ended yet. */
  let underway = new Set<Promise<void>>();
  /** How often anybody asked this clock anything. */
  let asked = 0;
  let waiting: { at: number; what: () => Promise<void> }[] = [];
  const goTo = (at: number) => { wall += at - ran; up += at - ran; ran = at; };
  const due = (end: number) => {
    const first = waiting.reduce((least, { at }, index) => at <= end && !(least >= 0 && waiting[least]!.at <= at) ? index : least, -1);
    return first < 0 ? undefined : waiting.splice(first, 1)[0];
  };
  return {
    now: () => { asked += 1; return new Date(wall).toISOString(); },
    zone: () => zone,
    passed: () => { asked += 1; return Math.round(up); },
    after: (ms, what) => { asked += 1; waiting.push({ at: ran + ms, what }); },
    async pass(ms) {
      if (asleep) { wall += ms; up += ms; return; }
      const end = ran + ms;
      for (let next = due(end); next; next = due(end)) {
        goTo(next.at);
        const gate = Promise.withResolvers<void>();
        hold = gate.resolve;
        const [work, all] = [next.what(), underway];
        all.add(work);
        const ends = work.finally(() => { all.delete(work); });
        await Promise.race([ends, gate.promise]);
        /** What was held goes on by itself, so it gets its steps before a later moment comes. */
        if (!waiting.some(({ at }) => at <= ran)) for (let [quiet, before] = [0, asked]; quiet < QUIET && underway.size; [quiet, before] = [asked === before ? quiet + 1 : 0, asked]) await null;
      }
      goTo(end);
    },
    held(ms) { asked += 1; hold?.(); return new Promise((resolve) => { waiting.push({ at: ran + ms, what: async () => resolve() }); }); },
    set: (moment) => { wall = Date.parse(moment); },
    closeLid: () => { asleep = true; },
    openLid: () => { asleep = false; },
    forget: () => { waiting = []; underway = new Set(); },
    reboot: () => { waiting = []; underway = new Set(); up = 0; },
  };
}
