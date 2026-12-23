import assert from 'node:assert/strict';
import test from 'node:test';
import { openedAfterARound, pageAt, pagePrintOf, plant, ROUND, serve, whyAt } from '../../../sim/comparing.ts';
import { installationOf } from '../../../sim/things/installation.ts';
import { DOUBTS, PRINTS, type Computer } from '../../../sim/world.ts';
import { hanna } from '../../../sim/worlds/hanna.ts';

const [SECOND, MINUTE, HOUR] = [1000, 60_000, 3_600_000];

test('a page that is right is checked about once a minute, at uneven moments, and nothing is in doubt', async () => {
  const { world, studio, attic } = await openedAfterARound(hanna);
  const seen = new Set<string>();
  for (let at = 0; at < 20 * MINUTE; at += SECOND) { await world.pass(SECOND); seen.add(pageAt(studio).checked as string); }
  const gaps = [...seen].map((moment) => Date.parse(moment)).flatMap((moment, index, all) => index ? [moment - (all[index - 1] as number)] : []);
  assert.ok(gaps.every((gap) => gap >= 45 * SECOND && gap <= 75 * SECOND), `${gaps}`);
  assert.ok(new Set(gaps).size > 5);
  assert.deepEqual(pageAt(studio).differed, []);
  assert.equal(pageAt(studio).page, hanna.page);
  assert.deepEqual([whyAt(studio), whyAt(attic)], [null, null]);
});

test('an update that this computer slept through is an entry, and goes when its own update comes', async () => {
  const { world, desk, studio } = await openedAfterARound(hanna);
  const newer = installationOf('1.1.0', { 'src/page/start.js': "import './state/screen.js'; // newer" });
  studio.clock.closeLid();
  await world.pass(8 * HOUR);
  serve(world, newer);
  await world.pass(HOUR);
  studio.clock.openLid();
  assert.equal(whyAt(studio), 'cannot-check');
  await world.pass(ROUND);
  assert.deepEqual(pageAt(studio).differed.map(({ print, until }) => [print, until]), [[pagePrintOf(newer, desk), null]]);
  await studio.install(newer);
  assert.deepEqual(pageAt(studio).differed, []);
  await world.pass(ROUND);
  assert.equal(whyAt(studio), null);
});

test('silence: cannot-check after an hour and not before, and no entry', async () => {
  const { world, desk, studio } = await openedAfterARound(hanna);
  desk.silent = true;
  const { checked } = pageAt(studio);
  await world.pass(Date.parse(checked as string) + HOUR - Date.parse(studio.clock.now()));
  assert.equal(whyAt(studio), null);
  await world.pass(1);
  assert.equal(whyAt(studio), 'cannot-check');
  assert.deepEqual(pageAt(studio), { page: hanna.page, checked, differed: [] });
  desk.silent = false;
  await world.pass(ROUND);
  assert.equal(whyAt(studio), null);
});

test('a page that was never reached is not vouched for', async () => {
  const { world, desk, studio } = await openedAfterARound(hanna);
  desk.silent = true;
  for (const file of [PRINTS, DOUBTS]) studio.disk.files.delete(file);
  await studio.start();
  await world.pass(ROUND);
  assert.deepEqual(pageAt(studio), { page: hanna.page, checked: null, differed: [] });
  assert.equal(whyAt(studio), 'cannot-check');
});

test('the page changes in the middle of a look, at any point: a known one gives no entry', async () => {
  const newer = installationOf('1.1.0', { 'src/page/start.js': '1' });
  const { size } = (await openedAfterARound(hanna)).desk.page;
  for (let answer = 1; answer <= size + 1; answer += 1) {
    const { world, desk, studio, attic } = await openedAfterARound(hanna);
    await studio.install(newer);
    attic.clock.closeLid();
    desk.before(answer, () => serve(world, newer));
    await world.pass(ROUND);
    assert.deepEqual([pageAt(studio).differed, whyAt(studio)], [[], null], `at answer ${answer}`);
  }
});

test('a page planted at any point of a round is in doubt after the next one, and never counts as checked', async () => {
  for (let answer = 1; answer <= 17; answer += 1) {
    const { world, desk, studio, attic } = await openedAfterARound(hanna);
    attic.clock.closeLid();
    let planted = '';
    desk.before(answer, () => { planted = studio.clock.now(); plant(world); });
    await world.pass(2 * ROUND);
    assert.ok(planted);
    assert.equal(whyAt(studio), 'page-differs', `at answer ${answer}`);
    assert.ok(pageAt(studio).checked as string <= planted && (pageAt(studio).differed[0]?.since as string) <= planted);
  }
});

test('a page that differs and then falls silent is an entry all the same', async () => {
  const { world, desk, studio } = await openedAfterARound(hanna);
  plant(world);
  const { size } = desk.page;
  const [asked, attic] = [desk.asked.length, world.computers['Attic'] as Computer];
  attic.clock.closeLid();
  desk.before(size + 1, () => { desk.silent = true; });
  await world.pass(ROUND);
  assert.ok(desk.asked.length > asked + size);
  assert.equal(whyAt(studio), 'page-differs');
});
