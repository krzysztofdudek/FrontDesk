import assert from 'node:assert/strict';
import test from 'node:test';
import { plant, ROUND, whyAt } from '../../../sim/comparing.ts';
import { DOUBTS, openWorld, PRINTS, type Computer } from '../../../sim/world.ts';
import { laptop } from '../../../sim/worlds/laptop.ts';

const HOUR = 3_600_000;
const studioOf = async () => { const world = await openWorld(laptop); return { world, studio: world.computers['Studio'] as Computer }; };

test('with one computer nobody compares: no file is written and nobody asks for the page', async () => {
  const { world, studio } = await studioOf();
  assert.deepEqual(await studio.app.readAgain(), { ok: true, value: null });
  await world.pass(3 * HOUR);
  assert.deepEqual([studio.disk.steps(), studio.disk.files.size, world.desk.asked.length], [0, 0, 0]);
  assert.equal(studio.app.status().compares, false);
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
  assert.deepEqual([studio.app.status().compares, studio.doubts()], [false, null]);
  studio.settings = { ...studio.settings, compares: true };
  await withOthers([]);
  assert.deepEqual([studio.app.status().compares, whyAt(studio)], [true, null]);
});
