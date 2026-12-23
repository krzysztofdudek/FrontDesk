import { doubtOf } from '../src/print/domain/doubt.ts';
import { later } from '../src/shared/domain/moment.ts';
import { openedAfterARound, pageAt, plant, ROUND, serve } from './comparing.ts';
import { invented as chance } from './ports/shared/chance.ts';
import type { Computer, Description } from './world.ts';

/** One time that the page was a changed one. `seen` says that this computer looked at it then. */
type Change = { seen: boolean };
/** `signed` is the hour of the phone, which is right; `arrived` the one that the computer had when the answer came. */
type Answer = { on: Change; signed: string; arrived: string };
/** Minions counts an answer as signed on a page that differed when one of its two hours says so. */
const isInDoubt = (studio: Computer, answer: Answer) => [answer.signed, answer.arrived].some((moment) => doubtOf(pageAt(studio), moment)?.why === 'page-differs');

const [SECOND, MINUTE, HOUR, DAY] = [1000, 60_000, 3_600_000, 86_400_000];
export const SHIFTS = [5 * SECOND, 5 * MINUTE, 50 * MINUTE, 3 * HOUR, 3 * DAY].flatMap((ms) => [ms, -ms]);

/** One computer compares while its clock and the page go wrong, and a person answers on the changed page at every step. */
export async function aroundAChange(description: Description) {
  const { world, desk, studio, attic } = await openedAfterARound(description);
  attic.clock.closeLid();
  const good = desk.installation;
  let truth = studio.clock.now();
  let change: Change | null = null;
  let underway: Omit<Answer, 'arrived'>[] = [];
  const answers: Answer[] = [];
  /** Somebody answers now. It arrives at once when there is a network, together with those that waited for one. */
  function answer() {
    if (change) underway.push({ on: change, signed: truth });
    if (desk.silent) return;
    const arrived = studio.clock.now();
    answers.push(...underway.map((one) => ({ ...one, arrived })));
    underway = [];
  }
  async function pass(ms: number) { await world.pass(ms); truth = later(truth, ms); }
  async function set(moment: string) { answer(); studio.clock.set(moment); answer(); }
  async function through(start: () => Promise<unknown>) { await start(); if (studio.disk.isCut()) await studio.start(); }

  const story = {
    studio,
    /** Time for one look. */
    async look() {
      answer();
      await pass(ROUND);
      if (studio.disk.isCut()) { await studio.start(); await pass(ROUND); }
      if (change && !desk.silent) change.seen = true;
    },
    async doze(ms: number) { answer(); studio.clock.closeLid(); await pass(ms); studio.clock.openLid(); answer(); },
    shift: (ms: number) => set(later(studio.clock.now(), ms)),
    setRight: () => set(truth),
    async change() { if (!change) plant(world); change ??= { seen: false }; answer(); },
    async mend() { answer(); serve(world, good); change = null; },
    async silence(silent: boolean) { answer(); desk.silent = silent; },
    restart: () => through(studio.start),
    reboot: () => through(studio.reboot),
    async cutAt(step: number) { studio.disk.cutAt(step); },
    /** The answers on a changed page that nobody doubts, though this computer saw the page. */
    missed: () => answers.filter((one) => one.on.seen && !isInDoubt(studio, one)),
    judged: () => answers.filter(({ on }) => on.seen).length,
  };
  return story;
}
export type Story = Awaited<ReturnType<typeof aroundAChange>>;

/** Any moves in any order; the same seed gives the same story. Says what it did, for whoever has to read it. */
export async function wander(story: Story, seed: number, moves: number, after: (told: string, last: string) => void) {
  const { below } = chance(seed);
  const all: readonly (readonly [string, () => Promise<void>])[] = [
    ['look', story.look], ['look', story.look], ['look', story.look],
    ['doze', () => story.doze(below(3 * DAY))], ['doze a little', () => story.doze(below(2 * HOUR))],
    ['shift', () => story.shift(SHIFTS[below(SHIFTS.length)] as number)], ['set right', story.setRight],
    ['change', story.change], ['change', story.change], ['mend', story.mend],
    ['silence', () => story.silence(true)], ['a voice', () => story.silence(false)],
    ['restart', story.restart], ['reboot', story.reboot], ['cut', () => story.cutAt(1 + below(6))],
  ];
  const told: string[] = [];
  for (let move = 0; move < moves; move += 1) {
    const [name, make] = all[below(all.length)] as (typeof all)[number];
    await make();
    told.push(name);
    /** What the clock showed between two changes with no look in between, nobody knows. */
    if (['shift', 'set right'].includes(name)) await story.look();
    after(told.join(', '), name);
  }
}
