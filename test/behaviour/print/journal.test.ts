import assert from 'node:assert/strict';
import test from 'node:test';
import { openedAfterARound, pageAt, plant, ROUND, serve, whyAt } from '../../../sim/comparing.ts';
import { installationOf } from '../../../sim/things/installation.ts';
import { DOUBTS, PRINTS } from '../../../sim/world.ts';
import { hanna } from '../../../sim/worlds/hanna.ts';

const [SECOND, HOUR, DAY] = [1000, 3_600_000, 86_400_000];
const [OWN, MINIONS] = ['front-desk', 'minions'];

/** Studio alone looks, and has written an entry that is over. */
async function doubted() {
  const opened = await openedAfterARound(hanna);
  opened.attic.clock.closeLid();
  const good = opened.desk.installation;
  plant(opened.world);
  await opened.world.pass(ROUND);
  serve(opened.world, good);
  await opened.world.pass(ROUND);
  return { ...opened, good, before: pageAt(opened.studio) };
}

test('two programs never write at once, each with a folder of its own too: the second does not start, and what the first found stays', async () => {
  const { world, studio, before } = await doubted();
  studio.disk.files.set(PRINTS, `${studio.disk.files.get(PRINTS)}{"form":1,"ki`);
  const files = new Map(studio.disk.files);
  for (const folder of [OWN, 'another']) assert.deepEqual(await studio.another(folder), { ok: false, refused: 'another-writer' });
  assert.deepEqual(studio.disk.files, files, 'and what the first is writing is not touched');
  await world.pass(ROUND);
  assert.deepEqual(pageAt(studio).differed, before.differed);
  assert.deepEqual(await studio.start(), { ok: true, value: null }, 'one that ended holds nothing');
});

test('a journal that cannot be written or read stops the start, and the file for Minions stays as it was', async () => {
  for (const [hurt, refused] of [['shut', 'no-journal'], ['blind', 'no-journal'], ['full', 'no-room']] as const) {
    const { world, studio, before } = await doubted();
    if (hurt === 'shut') studio.disk.shut.add(OWN);
    else if (hurt === 'blind') studio.disk.blind.add(OWN);
    else studio.disk.full = true;
    const lines = studio.disk.files.get(PRINTS);
    assert.deepEqual([await studio.start(), studio.disk.files.get(PRINTS)], [{ ok: false, refused }, lines]);
    await world.pass(DAY);
    assert.deepEqual([pageAt(studio), whyAt(studio)], [before, 'cannot-check']);
  }
});

test('a journal that was taken away: the entries and the last good look come from the file for Minions, and the first start is unknown', async () => {
  const { world, desk, studio, before } = await doubted();
  plant(world, 'another');
  await world.pass(ROUND);
  const { differed } = pageAt(studio);
  studio.disk.files.delete(PRINTS);
  desk.silent = true;
  await studio.start();
  assert.deepEqual(pageAt(studio), { ...before, differed });
  studio.settings = { ...studio.settings, pages: [hanna.page, 'https://porch.hanna.example'] };
  studio.disk.files.delete(PRINTS);
  await studio.start();
  desk.silent = false;
  await world.pass(ROUND);
  assert.deepEqual(studio.doubts()?.[0]?.differed, differed, 'an open one goes on');
  studio.disk.files.delete(PRINTS);
  studio.disk.files.set(DOUBTS, JSON.stringify({ form: 1, pages: [{ page: hanna.page, checked: null, differed: [] }] }));
  await studio.start();
  await world.pass(ROUND);
  assert.equal(studio.doubts()?.[0]?.differed[0]?.since, '1970-01-01T00:00:00.000Z');
});

test('an hour ahead in the file for Minions vouches for nothing, and an entry whose print is known by now is not taken over', async () => {
  const { world, desk, studio } = await doubted();
  const planted = { ...desk.installation, version: '1.1.0' };
  serve(world, planted);
  await world.pass(ROUND);
  assert.equal(pageAt(studio).differed.length, 2);
  studio.disk.files.delete(PRINTS);
  studio.clock.set(new Date(Date.parse(studio.clock.now()) - DAY).toISOString());
  desk.silent = true;
  const before = studio.disk.files.get(DOUBTS) as string;
  await studio.install(planted);
  assert.deepEqual([pageAt(studio).checked, pageAt(studio).differed.length], [null, 1]);
  studio.disk.files.set(DOUBTS, before);
  await studio.start();
  assert.equal(pageAt(studio).differed.length, 1, 'as after a cut between the two files');
});

test('a file for Minions that nobody can read stops the start only when there is no journal', async () => {
  const { studio, before } = await doubted();
  const text = studio.disk.files.get(DOUBTS) as string;
  const damaged = ['{', 'null', text.replace('"form": 1', '"form": 2'), text.replace('"since": "', '"since": "x'), text.replace('"pages"', '"page"'), text.replace(/"checked": "/, '"checked": "x')];
  for (const bad of damaged) {
    studio.disk.files.set(DOUBTS, bad);
    assert.deepEqual(await studio.start(), { ok: true, value: null });
    assert.deepEqual(pageAt(studio), before);
  }
  for (const bad of damaged) {
    studio.disk.files.delete(PRINTS);
    studio.disk.files.set(DOUBTS, bad);
    assert.deepEqual([await studio.start(), studio.disk.files.get(DOUBTS)], [{ ok: false, refused: 'damaged-doubts' }, bad]);
  }
  studio.disk.blind.add(MINIONS);
  assert.deepEqual(await studio.start(), { ok: false, refused: 'no-doubts' });
});

test('an entry that only the file for Minions could take is not lost at the next start', async () => {
  const { world, studio, before } = await doubted();
  studio.disk.shut.add(OWN);
  plant(world, 'another');
  await world.pass(ROUND);
  assert.equal(studio.app.status().trouble, 'could not ask');
  const { differed } = pageAt(studio);
  assert.equal(differed.length, 2);
  studio.disk.shut.clear();
  await studio.start();
  assert.deepEqual(pageAt(studio), { ...before, differed });
  await studio.start();
  assert.deepEqual(pageAt(studio).differed, differed, 'and is taken over once');
});

test('after a start that was refused the status says why, until one goes well', async () => {
  const { studio } = await doubted();
  for (const [folder, refused] of [[OWN, 'no-journal'], [MINIONS, 'no-lock']] as const) {
    studio.disk.shut.add(folder);
    assert.deepEqual(await studio.start(), { ok: false, refused });
    assert.deepEqual(studio.app.status(), { compares: true, trouble: refused, pages: [] });
    studio.disk.shut.clear();
    assert.deepEqual(await studio.app.start(), { ok: true, value: null });
    assert.equal(studio.app.status().trouble, null);
  }
});

test('trouble with either of the two files is told, each alone', async () => {
  for (const folder of [OWN, MINIONS]) {
    const { world, studio } = await doubted();
    studio.disk.shut.add(folder);
    await world.pass(ROUND);
    assert.equal(studio.app.status().trouble, 'could not ask', folder);
    studio.disk.shut.clear();
    await world.pass(ROUND);
    assert.equal(studio.app.status().trouble, null);
  }
});

test('a version that is read again and finds no room is refused and stays unknown, and is known once there is room', async () => {
  const { world, studio } = await doubted();
  const newer = installationOf('1.1.0', { 'src/page/start.js': '1' });
  studio.installation = newer;
  studio.disk.full = true;
  assert.deepEqual(await studio.app.readAgain(), { ok: false, refused: 'no-room' });
  studio.disk.full = false;
  studio.disk.shut.add(OWN);
  assert.deepEqual(await studio.app.readAgain(), { ok: false, refused: 'no-journal' });
  studio.disk.shut.clear();
  serve(world, newer);
  await world.pass(ROUND);
  assert.deepEqual([pageAt(studio).differed.length, whyAt(studio)], [2, 'page-differs']);
  assert.equal((await studio.app.readAgain()).ok, true);
  await world.pass(ROUND);
  assert.equal(pageAt(studio).differed.length, 1);
});

test('a version that is read again while a look goes on is not lost when it ends, and none is read before the start', async () => {
  const { world, desk, studio, before } = await doubted();
  const newer = installationOf('1.1.0', { 'src/page/start.js': '1' });
  let read: Promise<{ ok: boolean }> = Promise.resolve({ ok: false });
  desk.slow = () => SECOND;
  desk.before(3, () => { desk.slow = () => 0; studio.installation = newer; read = studio.app.readAgain(); });
  await world.pass(ROUND);
  assert.equal((await read).ok, true);
  serve(world, newer);
  await world.pass(ROUND);
  assert.deepEqual(pageAt(studio).differed, before.differed);
  studio.disk.shut.add(OWN);
  await studio.start();
  assert.deepEqual(await studio.app.readAgain(), { ok: false, refused: 'not-started' });
});

test('silence is written down too: the hours that the clock showed meanwhile survive a start', async () => {
  const { world, desk, studio, before } = await doubted();
  desk.silent = true;
  const highest = new Date(Date.parse(studio.clock.now()) + 3 * DAY).toISOString();
  studio.clock.set(highest);
  await world.pass(ROUND);
  studio.clock.set(new Date(Date.parse(highest) - 3 * DAY + HOUR).toISOString());
  await studio.start();
  desk.silent = false;
  plant(world, 'another');
  await world.pass(ROUND);
  serve(world, (await openedAfterARound(hanna)).desk.installation);
  await world.pass(ROUND);
  const entry = pageAt(studio).differed.at(-1);
  assert.ok(entry?.since as string <= (before.checked as string) && entry?.until as string >= highest);
});
