import assert from 'node:assert/strict';
import test from 'node:test';
import { openedAfterARound, pageAt, pagePrintOf, plant, PLANTED, ROUND, serve, whyAt } from '../../../sim/comparing.ts';
import { changedIn, installationOf } from '../../../sim/things/installation.ts';
import { makeDesk } from '../../../sim/things/desk.ts';
import { DOUBTS, openWorld, PRINTS, type Computer } from '../../../sim/world.ts';
import { hanna } from '../../../sim/worlds/hanna.ts';

const [MINUTE, HOUR] = [60_000, 3_600_000];

test('a planted page does not go with an update that knows only the newer one', async () => {
  const { world, studio } = await openedAfterARound(hanna);
  plant(world);
  await world.pass(ROUND);
  const [planted] = pageAt(studio).differed;
  const newer = installationOf('1.1.0');
  await studio.install(newer);
  serve(world, newer);
  await world.pass(ROUND);
  assert.deepEqual(pageAt(studio).differed.map(({ print, since }) => [print, since]), [[planted?.print, planted?.since]]);
  assert.ok(pageAt(studio).differed[0]?.until);
});

test('never seen right: since is the first start, also after another start', async () => {
  const world = await openWorld({ ...hanna, others: [] });
  const attic = world.computers['Attic'] as Computer;
  attic.settings = { ...attic.settings, desk: null };
  plant(world);
  const first = attic.clock.now();
  await attic.start();
  world.desk.silent = true;
  await world.pass(5 * MINUTE);
  world.desk.silent = false;
  await attic.start();
  await world.pass(5 * MINUTE);
  assert.deepEqual(pageAt(attic), { page: hanna.page, checked: null, differed: [{ print: pagePrintOf(world.desk.installation, world.desk), since: first, until: null }] });
});

test('a changed page at the very first look, right two seconds later, is an entry too', async () => {
  const world = await openWorld({ ...hanna, others: [] });
  const attic = world.computers['Attic'] as Computer;
  attic.settings = { ...attic.settings, desk: null };
  const [good, first] = [world.desk.installation, attic.clock.now()];
  plant(world);
  await attic.start();
  world.desk.before(world.desk.page.size + 1, () => serve(world, good));
  await world.pass(ROUND);
  assert.deepEqual(pageAt(attic).differed.map(({ since, until }) => [since, until !== null]), [[first, true]]);
});

test('the page that was seen last stays known, however many versions come before the desk changes, and goes when it has changed', async () => {
  const { world, studio, desk } = await openedAfterARound(hanna);
  const versions = [desk.installation, ...['1.1.0', '1.2.0', '1.3.0'].map((version) => installationOf(version, { 'src/page/start.js': version }))];
  for (const version of versions.slice(1)) {
    await studio.install(version);
    await world.pass(ROUND);
    assert.deepEqual([whyAt(studio), pageAt(studio).differed], [null, []], version.version);
  }
  await studio.start();
  for (const [at, why] of [[0, null], [3, null], [2, null], [3, null], [0, 'page-differs']] as const) {
    serve(world, versions[at] as typeof versions[0]);
    await world.pass(ROUND);
    assert.equal(whyAt(studio), why, versions[at]?.version);
  }
});

test('after a step back the version before is the one that ran last', async () => {
  const { world, studio, desk } = await openedAfterARound(hanna);
  const [first, second] = [desk.installation, installationOf('1.1.0', { 'src/page/start.js': '1' })];
  for (const version of [second, first, installationOf('1.2.0', { 'src/page/start.js': '2' })]) await studio.install(version);
  serve(world, second);
  await world.pass(ROUND);
  assert.equal(whyAt(studio), 'page-differs');
});

test('a file changed in the installation after the first start is found, on the computer of the desk too', async () => {
  const { world, attic, studio, desk } = await openedAfterARound(hanna);
  const changed = changedIn(desk.installation, 'src/page/look/page.css', 'button { display: none; }');
  serve(world, changed);
  await attic.install(changed);
  await studio.install(changed);
  await world.pass(ROUND);
  assert.deepEqual([whyAt(attic), whyAt(studio)], ['page-differs', 'page-differs']);
});

test('a file changed under a version that ran here before is found after a step back', async () => {
  const { world, studio, desk } = await openedAfterARound(hanna);
  const first = desk.installation;
  await studio.install(installationOf('1.1.0', { 'src/page/start.js': '1' }));
  const changed = changedIn(first, 'src/page/start.js', PLANTED);
  await studio.install(changed);
  serve(world, changed);
  await world.pass(ROUND);
  assert.equal(whyAt(studio), 'page-differs');
});

test('started in the middle of an installation it doubts the good page, until whoever installs has it read the files again', async () => {
  const { world, studio, desk } = await openedAfterARound(hanna);
  const newer = installationOf('1.1.0', { 'src/page/start.js': '1' });
  const half = { ...newer, files: newer.files.slice(0, -3) };
  await studio.install(half);
  serve(world, newer);
  await world.pass(ROUND);
  assert.equal(whyAt(studio), 'page-differs');
  studio.installation = newer;
  await studio.start();
  await world.pass(ROUND);
  assert.equal(whyAt(studio), 'page-differs', 'a start alone believes nothing anew');
  const [before, now] = [pagePrintOf(half, desk), pagePrintOf(newer, desk)];
  assert.deepEqual(await studio.app.readAgain(), { ok: true, value: { version: '1.1.0', print: { before, now } } });
  assert.deepEqual(pageAt(studio).differed, []);
  await world.pass(ROUND);
  assert.equal(whyAt(studio), null);
  await studio.start();
  assert.deepEqual(await studio.app.readAgain(), { ok: true, value: { version: '1.1.0', print: { before: now, now } } });
  studio.installation = installationOf('1.2.0');
  assert.deepEqual(await studio.app.readAgain(), { ok: true, value: { version: '1.2.0', print: { before: null, now: pagePrintOf(installationOf('1.2.0'), desk) } } });
  serve(world, half);
  await world.pass(ROUND);
  assert.equal(whyAt(studio), 'page-differs', 'the page that never was is not known any more');
  studio.disk.full = true;
  studio.installation = installationOf('1.3.0');
  assert.deepEqual(await studio.app.readAgain(), { ok: false, refused: 'no-room' });
  for (const nothing of [null, { version: '1.4.0', files: [] }]) {
    studio.installation = nothing;
    assert.deepEqual(await studio.app.readAgain(), { ok: false, refused: 'no-installation' });
  }
});

test('a page that left the settings keeps what is known of it', async () => {
  const { world, studio } = await openedAfterARound(hanna);
  plant(world);
  await world.pass(ROUND);
  const before = pageAt(studio);
  studio.settings = { ...studio.settings, pages: ['https://attic.hanna.example'] };
  await studio.start();
  assert.deepEqual(studio.doubts(), [{ page: 'https://attic.hanna.example', checked: null, differed: [] }, before]);
});

test('what is known of one page stays when another is looked at', async () => {
  const { world, studio, attic } = await openedAfterARound(hanna);
  attic.clock.closeLid();
  const porch = 'https://porch.hanna.example';
  const other = makeDesk(world.desk.installation, hanna.network);
  world.pages.set(porch, other);
  studio.settings = { ...studio.settings, pages: [hanna.page, porch] };
  await studio.start();
  await world.pass(ROUND);
  assert.deepEqual(studio.doubts()?.map(({ page, checked }) => [page, checked !== null]), [[hanna.page, true], [porch, true]]);
  plant(world);
  await world.pass(ROUND);
  assert.deepEqual(studio.doubts()?.map(({ differed }) => differed.length), [1, 0]);
  Object.assign(other, { silent: true });
  await world.pass(ROUND);
  assert.deepEqual(studio.doubts()?.map(({ checked, differed }) => [checked !== null, differed.length]), [[true, 1], [true, 0]]);
});

test('another name of the network is another page, and is known after a start with it', async () => {
  const { world, studio } = await openedAfterARound(hanna);
  studio.settings = { ...studio.settings, network: 'omar.example' };
  await studio.start();
  await world.pass(ROUND);
  assert.equal(whyAt(studio), null, 'the page under the name before is still known');
  world.desk.network = 'omar.example';
  world.desk.start();
  await world.pass(ROUND);
  assert.equal(whyAt(studio), null, 'and the one under the new name');
  serve(world, changedIn(world.desk.installation, 'src/page/start.js', PLANTED));
  await world.pass(ROUND);
  assert.equal(whyAt(studio), 'page-differs');
});

test('settings that cannot be meant do not start it, and say which', async () => {
  const { studio } = await openedAfterARound(hanna);
  for (const page of ['http://attic.hanna.example', 'https://attic.hanna.example/', 'https://attic.hanna.example:443', 'attic', '']) {
    studio.settings = { ...studio.settings, pages: [hanna.page, page], network: hanna.network };
    assert.deepEqual(await studio.start(), { ok: false, refused: `bad-page:${page}` });
  }
  for (const network of ["hanna.example; script-src 'unsafe-inline'", '', '*']) {
    studio.settings = { ...studio.settings, pages: [hanna.page], network };
    assert.deepEqual(await studio.start(), { ok: false, refused: `bad-network:${network}` });
  }
});

test('without its own files, or with a damaged line, it does not start and vouches for nothing', async () => {
  const { world, studio } = await openedAfterARound(hanna);
  const before = pageAt(studio);
  const kept = studio.installation;
  for (const nothing of [null, { version: '1.1.0', files: [] }]) {
    studio.installation = nothing;
    assert.deepEqual(await studio.start(), { ok: false, refused: 'no-installation' });
  }
  studio.installation = kept;
  await studio.start();
  const lines = (studio.disk.files.get(PRINTS) as string).split('\n');
  const pageLine = (wrong: object) => JSON.stringify({ ...JSON.parse(lines.find((line) => line.includes('"kind":"page"')) as string), ...wrong });
  for (const damaged of ['{', lines[1]?.replace('"form":1', '"form":2'), '{"form":1,"kind":"invented"}', lines[1]?.slice(0, -3), lines[1]?.replace('"at"', '"when"'), ...[{ checked: '1' }, { low: null }, { differed: [{}] }, { unsure: {} }, { unsure: { print: 1, whole: true } }].map(pageLine)]) {
    studio.disk.files.set(PRINTS, [lines[0], damaged, ...lines.slice(2)].join('\n'));
    assert.deepEqual(await studio.start(), { ok: false, refused: 'damaged-line:2' });
  }
  await world.pass(2 * HOUR);
  assert.deepEqual([pageAt(studio), whyAt(studio)], [before, 'cannot-check']);
});

test('a full disk is said, and what was found meanwhile is written when there is room', async () => {
  const { world, studio, desk } = await openedAfterARound(hanna);
  const { checked } = pageAt(studio);
  assert.equal(studio.app.status().trouble, null);
  studio.disk.full = true;
  plant(world);
  await world.pass(ROUND);
  assert.deepEqual([pageAt(studio).checked, pageAt(studio).differed], [checked, []]);
  assert.equal(studio.app.status().trouble, 'no room');
  assert.deepEqual(studio.app.status().pages.map(({ page, doubt }) => [page, doubt?.why]), [[hanna.page, 'page-differs']]);
  studio.installation = installationOf('1.1.0');
  assert.deepEqual(await studio.app.readAgain(), { ok: false, refused: 'no-room' });
  serve(world, installationOf(hanna.version));
  studio.disk.full = false;
  await world.pass(ROUND);
  assert.equal(studio.app.status().trouble, null);
  assert.deepEqual(pageAt(studio).differed.map(({ since }) => since), [checked]);
  const now = pageAt(studio);
  desk.silent = true;
  studio.disk.files.delete(DOUBTS);
  await studio.start();
  assert.deepEqual(pageAt(studio), now, 'the journal holds it too');
});

test('the journal does not grow without end, and says the same after it was written anew', async () => {
  const { world, studio, desk, attic } = await openedAfterARound(hanna);
  attic.clock.closeLid();
  const good = desk.installation;
  plant(world);
  await world.pass(ROUND);
  serve(world, good);
  await world.pass(36 * HOUR);
  assert.ok((studio.disk.files.get(PRINTS) as string).split('\n').length <= 2_010);
  const now = studio.doubts();
  desk.silent = true;
  await studio.start();
  assert.deepEqual(studio.doubts(), now);
  serve(world, installationOf('1.1.0', { 'src/page/start.js': '1' }));
  desk.silent = false;
  await world.pass(ROUND);
  assert.equal(whyAt(studio), 'page-differs');
});
