import assert from 'node:assert/strict';
import test from 'node:test';
import { plant, ROUND, whyAt } from '../../../sim/comparing.ts';
import { DOUBTS, openWorld, PRINTS, type Computer } from '../../../sim/world.ts';
import { laptop } from '../../../sim/worlds/laptop.ts';
import { doubtsAt } from '../../../src/print/offers.ts';

const HOUR = 3_600_000;
const studioOf = async () => { const world = await openWorld(laptop); return { world, studio: world.computers['Studio'] as Computer }; };

/** Whether a consent of this moment counts here: null says yes, and else it says why not. */
async function whyNot({ disk, clock, settings }: Computer) {
  const now = clock.now();
  const store = { get: async () => { const text = disk.files.get(DOUBTS); return text === undefined ? 'nothing there' as const : { text, changed: now }; } };
  return (await doubtsAt(store as Parameters<typeof doubtsAt>[0], now)).about(settings.pages[0]!, { moments: [now], asked: null, isBetween: false })?.why ?? null;
}

test('with one computer nobody compares: its carrier says that in so many words, again and again, and nobody asks for the page', async () => {
  const { world, studio } = await studioOf();
  assert.deepEqual(await studio.app.readAgain(), { ok: true, value: null });
  assert.equal(await whyNot(studio), null, 'from the start on');
  await world.pass(3 * HOUR);
  assert.deepEqual([[...studio.disk.files.keys()], world.desk.asked.length, studio.app.status()], [[DOUBTS], 0, { compares: false, trouble: null, pages: [] }]);
  assert.equal(await whyNot(studio), null);
  await studio.start();
  await world.pass(ROUND);
  assert.deepEqual([studio.app.status().compares, world.desk.asked.length], [false, 0], 'after another start too');
  studio.clock.forget();
  await world.pass(HOUR + ROUND);
  assert.equal(await whyNot(studio), 'cannot-check', 'the word of a carrier that no longer runs stops counting');
});

test('a carrier that cannot say that nobody compares is in trouble, and no consent counts there', async () => {
  const { world, studio } = await studioOf();
  studio.disk.files.delete(DOUBTS);
  studio.disk.full = true;
  await studio.start();
  assert.deepEqual([studio.app.status().trouble, await whyNot(studio)], ['no-room', 'cannot-check']);
  studio.disk.full = false;
  await world.pass(ROUND);
  assert.deepEqual([studio.app.status().trouble, await whyNot(studio)], [null, null]);
});

test('once the desk names another computer it is no longer enough that nobody compares', async () => {
  const { world, studio } = await studioOf();
  studio.settings = { ...studio.settings, desk: { computers: ['Attic'] } };
  await studio.start();
  assert.equal(await whyNot(studio), 'cannot-check');
  await world.pass(ROUND);
  assert.equal(await whyNot(studio), null);
});

test('it compares as soon as the settings of its desk name another computer, or there is no desk beside it', async () => {
  for (const desk of [{ computers: ['Attic'] }, null]) {
    const { world, studio } = await studioOf();
    studio.settings = { ...studio.settings, desk };
    await studio.start();
    await world.pass(HOUR);
    assert.equal(studio.app.status().compares, true);
    assert.ok(studio.doubts()?.[0]?.checked);
  }
});

test('settings that say nothing about a desk are no reason to look away', async () => {
  const { world, studio } = await studioOf();
  const { desk: _, ...rest } = studio.settings;
  studio.settings = rest as typeof studio.settings;
  await studio.start();
  await world.pass(HOUR);
  assert.ok(studio.doubts()?.[0]?.checked);
});

/** Studio serves the page and is alone until another computer joins. */
async function serving() {
  const { world, studio } = await studioOf();
  const withOthers = async (computers: readonly string[]) => { studio.settings = { ...studio.settings, desk: { computers } }; await studio.start(); await world.pass(ROUND); };
  return { world, studio, withOthers };
}

test('a computer that compared once goes on when no other is left, and finds a changed page', async () => {
  for (const lost of [[], [PRINTS], [DOUBTS]]) {
    const { world, studio, withOthers } = await serving();
    await withOthers(['Attic']);
    for (const file of lost) studio.disk.files.delete(file);
    await withOthers([]);
    assert.deepEqual([studio.app.status().compares, whyAt(studio)], [true, null]);
    plant(world);
    await world.pass(ROUND);
    assert.equal(whyAt(studio), 'page-differs');
  }
});

test('with neither file left it compares again only when its settings say so', async () => {
  const { studio, withOthers } = await serving();
  await withOthers(['Attic']);
  for (const file of [PRINTS, DOUBTS]) studio.disk.files.delete(file);
  await withOthers([]);
  assert.deepEqual([studio.app.status().compares, studio.doubts()], [false, []]);
  studio.settings = { ...studio.settings, compares: true };
  await withOthers([]);
  assert.deepEqual([studio.app.status().compares, whyAt(studio)], [true, null]);
});
