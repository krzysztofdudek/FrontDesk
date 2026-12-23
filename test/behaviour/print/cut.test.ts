import assert from 'node:assert/strict';
import test from 'node:test';
import { changedIn, installationOf } from '../../../sim/things/installation.ts';
import { DOUBTS, openWorld, type Computer } from '../../../sim/world.ts';
import { hanna } from '../../../sim/worlds/hanna.ts';

const ROUND = 80_000;
const newer = installationOf('1.1.0', { 'src/page/start.js': '1' });

/** Everything that makes the carrier write, once: a right page, a planted one, a right one again, an update. */
async function story(step: number) {
  const world = await openWorld(hanna);
  const studio = world.computers['Studio'] as Computer;
  (world.computers['Attic'] as Computer).clock.closeLid();
  const { desk } = world;
  const good = desk.installation;
  let cuts = 0;
  /** After a cut the computer starts again and does what it was doing. */
  const through = async (move: () => Promise<unknown>) => {
    await move();
    if (!studio.disk.isCut()) return;
    cuts += 1;
    const lies = studio.disk.files.get(DOUBTS) as string;
    assert.ok(Array.isArray(JSON.parse(lies).pages), `whole after a cut at step ${step}`);
    assert.ok(lies.endsWith('\n'));
    assert.deepEqual(await studio.start(), { ok: true, value: null });
    await move();
  };
  studio.disk.cutAt(step);
  await through(() => world.pass(ROUND));
  desk.installation = changedIn(good, 'src/page/start.js', 'planted');
  desk.start();
  const planted = studio.clock.now();
  await through(() => world.pass(2 * ROUND));
  desk.installation = good;
  desk.start();
  await through(() => world.pass(2 * ROUND));
  await through(() => studio.install(newer));
  desk.installation = newer;
  desk.start();
  await through(() => world.pass(2 * ROUND));
  const [page] = studio.doubts() ?? [];
  assert.equal(page?.differed.length, 1, `one entry after a cut at step ${step}`);
  assert.ok(page.differed[0]?.until && page.differed[0].since <= planted);
  assert.ok(page.checked as string > page.differed[0].until);
  return cuts;
}

test('the file for Minions is whole after a cut at any step, and nothing that was found is lost', async () => {
  let step = 1;
  for (; await story(step) > 0; step += 1);
  assert.ok(step > 20, `${step - 1} steps were cut`);
});
