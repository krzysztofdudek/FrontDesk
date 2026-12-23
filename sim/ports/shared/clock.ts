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

/** More steps than one look takes between two answers. */
const STEPS = 3000;

export function invented(start = '2031-03-10T09:00:00.000Z'): HeldClock {
  let [wall, ran, up, asleep] = [Date.parse(start), 0, 0, false];
  let hold: (() => void) | null = null;
  let isHeld = false;
  let waiting: { at: number; what: () => Promise<void> }[] = [];
  const goTo = (at: number) => { wall += at - ran; up += at - ran; ran = at; };
  const due = (end: number) => {
    const next = waiting.filter(({ at }) => at <= end).toSorted((a, b) => a.at - b.at)[0];
    waiting = waiting.filter((one) => one !== next);
    return next;
  };
  return {
    now: () => new Date(wall).toISOString(),
    passed: () => up,
    after: (ms, what) => { waiting.push({ at: ran + ms, what }); },
    async pass(ms) {
      if (asleep) { wall += ms; up += ms; return; }
      const end = ran + ms;
      for (let next = due(end); next; next = due(end)) {
        goTo(next.at);
        const gate = Promise.withResolvers<void>();
        hold = gate.resolve;
        await Promise.race([next.what(), gate.promise]);
        /** What was held goes on by itself, so it gets its steps before the next thing comes. */
        if (isHeld) for (let step = 0; step < STEPS; step += 1) await null;
      }
      goTo(end);
    },
    held(ms) { isHeld = true; hold?.(); return new Promise((resolve) => { waiting.push({ at: ran + ms, what: async () => resolve() }); }); },
    set: (moment) => { wall = Date.parse(moment); },
    closeLid: () => { asleep = true; },
    openLid: () => { asleep = false; },
    forget: () => { waiting = []; isHeld = false; },
    reboot: () => { waiting = []; isHeld = false; up = 0; },
  };
}
