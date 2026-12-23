import assert from 'node:assert/strict';
import test from 'node:test';
import { aroundAChange, SHIFTS, wander, type Story } from '../../../sim/around-a-change.ts';
import { openedAfterARound, pageAt, plant, ROUND, serve, whyAt } from '../../../sim/comparing.ts';
import { DOUBTS, PRINTS } from '../../../sim/world.ts';
import { hanna } from '../../../sim/worlds/hanna.ts';

const [MINUTE, HOUR, DAY] = [60_000, 3_600_000, 86_400_000];
const moved = (moment: string, ms: number) => new Date(Date.parse(moment) + ms).toISOString();

/** Two pairs of events in every order that keeps each pair in its own order. */
const ORDERS = ['cmwr', 'cwmr', 'cwrm', 'wcmr', 'wcrm', 'wrcm'];
const TROUBLES: Readonly<Record<string, (story: Story) => Promise<void>>> = {
  nothing: async () => {},
  'a start': (story) => story.restart(),
  'a computer started anew': (story) => story.reboot(),
  'no network': async (story) => { await story.silence(true); await story.restart(); await story.look(); await story.silence(false); },
  'a cut': (story) => story.cutAt(2),
};

test('a clock that was wrong around a changed page: each answer given on it is in doubt, and one good look ends cannot-check', async () => {
  for (const order of ORDERS) for (const shift of SHIFTS) for (const [name, trouble] of Object.entries(TROUBLES)) {
    const story = await aroundAChange(hanna);
    const what = `${order}, ${shift / MINUTE} minutes, ${name}`;
    const events: Readonly<Record<string, () => Promise<void>>> = { c: story.change, m: story.mend, w: () => story.shift(shift), r: story.setRight };
    for (const event of order) {
      await story.doze(HOUR);
      await events[event]?.();
      if ('wr'.includes(event)) await trouble(story);
      await story.look();
      assert.deepEqual(story.missed(), [], `${what}: after ${event} and a look`);
    }
    assert.notEqual(whyAt(story.studio), 'cannot-check', what);
  }
});

test('any story of a clock, a page, a network, cuts and starts keeps every answer on the changed page in doubt', async () => {
  for (let seed = 1; seed <= 150; seed += 1) {
    const story = await aroundAChange(hanna);
    let told = '';
    await wander(story, seed, 14, (now, last) => { told = `story ${seed}: ${now}`; if (['look', 'shift', 'set right'].includes(last)) assert.deepEqual(story.missed(), [], told); });
    await story.silence(false);
    await story.mend();
    await story.setRight();
    await story.look();
    assert.deepEqual([story.missed(), whyAt(story.studio) === 'cannot-check'], [[], false], told);
  }
});

test('a clock that was wrong while the page was right brings nothing into doubt after one look', async () => {
  for (const shift of SHIFTS) {
    const story = await aroundAChange(hanna);
    for (const move of [() => story.shift(shift), story.setRight]) {
      await move();
      await story.look();
      assert.deepEqual([pageAt(story.studio).differed, whyAt(story.studio)], [[], null], `${shift / MINUTE} minutes`);
    }
  }
});

test('a last good look that lies ahead vouches for nothing: it goes at the next look, also without a network and after a start, and does not come back', async () => {
  for (const next of ['a look', 'a start']) {
    const { world, desk, studio } = await openedAfterARound(hanna);
    const { checked } = pageAt(studio);
    desk.silent = true;
    studio.clock.set(moved(checked as string, -DAY));
    assert.equal(whyAt(studio), 'cannot-check');
    if (next === 'a look') await world.pass(ROUND);
    else await studio.start();
    assert.equal(pageAt(studio).checked, null, next);
    studio.clock.set(moved(checked as string, MINUTE));
    await studio.start();
    assert.deepEqual([pageAt(studio).checked, whyAt(studio)], [null, 'cannot-check'], next);
    desk.silent = false;
    await world.pass(ROUND);
    assert.equal(whyAt(studio), null);
  }
});

test('an entry reaches from the lowest to the highest hour that the clock showed since the last good look, and stays one', async () => {
  const { world, desk, studio, attic } = await openedAfterARound(hanna);
  attic.clock.closeLid();
  const [good, { checked: first }] = [desk.installation, pageAt(studio)];
  plant(world);
  await world.pass(ROUND);
  assert.equal(pageAt(studio).differed[0]?.since, first);
  studio.clock.set(moved(first as string, 3 * DAY));
  await world.pass(ROUND);
  const highest = studio.clock.now();
  studio.clock.set(moved(first as string, -DAY));
  const lowest = studio.clock.now();
  await world.pass(ROUND);
  await studio.start();
  const [open, ...more] = pageAt(studio).differed;
  assert.deepEqual([open?.until, more], [null, []]);
  assert.ok(open?.since as string <= lowest && Date.parse(lowest) - Date.parse(open?.since as string) <= ROUND);
  serve(world, good);
  await world.pass(ROUND);
  const [closed, ...others] = pageAt(studio).differed;
  assert.deepEqual([closed?.since, others], [open?.since, []]);
  assert.ok(closed?.until as string >= highest && Date.parse(closed?.until as string) - Date.parse(highest) <= ROUND);
  studio.clock.set(moved(first as string, -5 * DAY));
  await world.pass(ROUND);
  assert.deepEqual(pageAt(studio).differed, [closed], 'nothing moves it after the good look');
});

test('on a page never seen right it reaches from the first start, or from an hour before it that the clock showed later', async () => {
  for (const ahead of [MINUTE, -MINUTE]) {
    const { world, studio, attic, desk } = await openedAfterARound(hanna);
    attic.clock.closeLid();
    for (const file of [PRINTS, DOUBTS]) studio.disk.files.delete(file);
    const first = studio.clock.now();
    desk.silent = true;
    await studio.start();
    studio.clock.set(moved(first, DAY));
    desk.silent = false;
    plant(world);
    await world.pass(ROUND);
    studio.clock.set(moved(first, ahead));
    await world.pass(ROUND);
    const { since } = pageAt(studio).differed[0] ?? {};
    assert.ok(ahead > 0 ? since === first : since as string <= moved(first, ahead) && since as string > moved(first, ahead - ROUND), `${since}`);
  }
});

test('a page that was silent since the first start: an hour that the clock showed meanwhile counts for the entry', async () => {
  const { world, studio, desk } = await openedAfterARound(hanna);
  for (const file of [PRINTS, DOUBTS]) studio.disk.files.delete(file);
  desk.silent = true;
  await studio.start();
  const first = studio.clock.now();
  studio.clock.set(moved(first, -DAY));
  await world.pass(ROUND);
  studio.clock.set(first);
  await world.pass(ROUND);
  desk.silent = false;
  plant(world);
  await world.pass(ROUND);
  assert.ok(pageAt(studio).differed[0]?.since as string <= moved(first, -DAY));
});

test('a computer that was started anew: every hour since it runs again counts, also before the program came', async () => {
  const { world, studio } = await openedAfterARound(hanna);
  await world.pass(HOUR);
  plant(world);
  await world.pass(ROUND);
  studio.clock.set(moved(studio.clock.now(), -DAY));
  studio.clock.reboot();
  const again = studio.clock.now();
  await studio.clock.pass(5 * MINUTE);
  await studio.start();
  assert.equal(pageAt(studio).differed[0]?.since, again);
});
