import assert from 'node:assert/strict';
import test from 'node:test';
import { openedAfterARound, openedWithMany, pageAt, pagePrintOf, plant, PLANTED, ROUND, serve, whyAt } from '../../../sim/comparing.ts';
import { changedIn, installationOf } from '../../../sim/things/installation.ts';
import type { Desk } from '../../../sim/things/desk.ts';
import { hanna } from '../../../sim/worlds/hanna.ts';
import { LIST, silentPrintOf, type Served } from '../../../src/print/domain/page.ts';
import { between } from '../../../src/shared/domain/moment.ts';

const [SECOND, MINUTE, HOUR] = [1000, 60_000, 3_600_000];
const FILE = '/look/page.css';
const bytesOf = (text: string) => new TextEncoder().encode(text);

/** Studio alone looks, and has seen the right page once. */
async function watched(opens = openedAfterARound) {
  const opened = await opens(hanna);
  opened.attic.clock.closeLid();
  const { desk } = opened;
  /** Calls after each whole look of Studio, just before the first answer of the next. */
  const eachLook = (what: (look: number) => void) => {
    let [looks, asksAgain, isBroken] = [0, false, false];
    const answer = desk.answer;
    desk.answer = (address) => {
      if (address === LIST && !asksAgain) { isBroken = false; looks += 1; what(looks); } else if (address === LIST) asksAgain = false;
      const served = answer(address);
      /** After the first file that kept silent the same look asks for the list again. */
      if (served === null && !isBroken) { isBroken = true; asksAgain = address !== LIST; }
      return served;
    };
  };
  return { ...opened, eachLook };
}

test('the same file fails at both looks while the list comes: that is a difference, and it stays when the page is right again', async () => {
  for (const address of [FILE, '/start.js']) {
    const { world, desk, studio } = await watched();
    const { checked } = pageAt(studio);
    desk.silentAt.add(address);
    await world.pass(ROUND);
    assert.deepEqual(pageAt(studio).differed.map(({ since, until }) => [since, until]), [[checked, null]], address);
    assert.match(pageAt(studio).differed[0]?.print as string, /^1:[0-9a-f]{64}$/);
    await world.pass(5 * ROUND);
    assert.equal(pageAt(studio).differed.length, 1, 'one print for one file');
    desk.silentAt.clear();
    await world.pass(ROUND);
    assert.deepEqual([pageAt(studio).differed.length, whyAt(studio)], [1, 'page-differs']);
  }
});

test('a file that fails once, another one each time, or a page that says nothing at all, is no difference and no good look', async () => {
  const once = await watched();
  once.eachLook((look) => { once.desk.silentAt = new Set(look === 1 ? [FILE] : []); });
  await once.world.pass(ROUND);
  assert.deepEqual([pageAt(once.studio).differed, whyAt(once.studio)], [[], null]);
  const other = await watched();
  const { checked } = pageAt(other.studio);
  other.eachLook((look) => { other.desk.silentAt = new Set([look % 2 ? FILE : '/start.js']); });
  let looks = 0;
  other.eachLook((look) => { looks = look; });
  await other.world.pass(10 * ROUND);
  assert.deepEqual(pageAt(other.studio), { page: hanna.page, checked, differed: [] });
  assert.ok(looks > 5 && looks < 30, `${looks} looks: not one after the other for ever`);
  const none = await watched();
  none.desk.silentAt.add(LIST);
  await none.world.pass(10 * ROUND);
  assert.deepEqual(pageAt(none.studio).differed, []);
});

test('a page that is changed at every first look and right two seconds later leaves an entry each time, and none is lost when they are too many', async () => {
  const { world, desk, studio, eachLook } = await watched();
  const [good, bad] = [desk.installation, { ...changedIn(desk.installation, 'src/page/start.js', PLANTED), version: '1.0.1' }];
  serve(world, bad);
  await world.pass(ROUND);
  serve(world, good);
  await world.pass(ROUND);
  studio.clock.set(new Date(Date.parse(studio.clock.now()) + 72 * HOUR).toISOString());
  await world.pass(ROUND);
  const planted: string[] = [];
  eachLook((look) => { if (look % 2) planted.push(studio.clock.now()); desk.installation = look % 2 ? bad : good; desk.start(); });
  await world.pass(ROUND);
  const entry = pageAt(studio).differed[1];
  assert.deepEqual([entry?.print, entry?.until], [pagePrintOf(bad, desk), pageAt(studio).checked]);
  await world.pass(4 * HOUR);
  const { differed } = pageAt(studio);
  assert.ok(planted.length > 200);
  assert.equal(differed.length, 100);
  assert.deepEqual(planted.slice(0, -1).filter((moment) => !differed.some(({ since, until }) => since <= moment && (until === null || moment <= until))), []);
  const covered = differed.reduce((sum, { since, until }) => sum + Date.parse(until as string) - Date.parse(since), 0);
  assert.ok(covered <= 4 * HOUR + 2 * ROUND, 'joined ones cover no more than the time itself');
  await studio.install(bad);
  const left = pageAt(studio).differed;
  assert.ok(left.length > 0 && left.length < 100, 'a print that is known by now takes away its own entries, and none that covers several');
});

test('an answer that never comes holds nothing up: the look ends after a few minutes, for what stays away gets two minutes more, and the page is looked at again', async () => {
  const { world, desk, studio } = await watched();
  desk.slow = (address) => (address === FILE ? Infinity : 0);
  await world.pass(8 * MINUTE);
  assert.equal(whyAt(studio), 'page-differs', 'the same file twice');
  desk.slow = () => 0;
  await world.pass(4 * MINUTE + ROUND);
  assert.ok(pageAt(studio).differed[0]?.until);
  desk.slow = (address) => (address === LIST ? Infinity : 0);
  await world.pass(8 * MINUTE);
  desk.slow = () => 0;
  await world.pass(4 * MINUTE + ROUND);
  assert.ok(Date.parse(studio.clock.now()) - Date.parse(pageAt(studio).checked as string) <= ROUND);
});

test('one limit of time lies over the whole look, also when each answer is quick enough', async () => {
  const { world, desk, studio } = await watched(openedWithMany);
  const { checked } = pageAt(studio);
  desk.slow = () => 9 * SECOND;
  await world.pass(20 * MINUTE);
  assert.equal(pageAt(studio).checked, checked);
  desk.slow = () => 2 * SECOND;
  await world.pass(5 * MINUTE);
  assert.ok(pageAt(studio).checked as string > (checked as string));
});

test('a page that is slow at every file, or breaks off in the middle of each look, is no other page', async () => {
  for (const each of [4500, 5500]) {
    const { world, desk, studio } = await watched(openedWithMany);
    desk.slow = () => each;
    await world.pass(3 * HOUR);
    assert.deepEqual(pageAt(studio).differed, []);
  }
  const broken = await watched();
  broken.eachLook(() => { broken.desk.silent = false; broken.desk.before(3, () => { broken.desk.silent = true; }); });
  await broken.world.pass(3 * HOUR);
  assert.deepEqual(pageAt(broken.studio).differed, []);
});

test('a file that stalls while the list answers is a difference, also at the end of a slow look, once it was given two minutes more', async () => {
  const { world, desk, studio } = await watched(openedWithMany);
  const last = '/worker.js';
  const others = (desk.page.size - 1) / 6;
  desk.slow = (address) => (address === last ? Infinity : 55 * SECOND / others);
  await world.pass(12 * MINUTE);
  assert.equal(pageAt(studio).differed[0]?.print, silentPrintOf(last));
});

test('a file that kept silent until an update came leaves nothing, and one that came changed before it stays', async () => {
  for (const isChanged of [false, true]) {
    const { world, desk, studio } = await watched();
    const newer = installationOf('1.1.0', { 'src/page/start.js': '1' });
    await studio.install(newer);
    if (isChanged) plant(world);
    else desk.silentAt.add(FILE);
    await world.pass(ROUND);
    assert.equal(whyAt(studio), 'page-differs');
    desk.silentAt.clear();
    serve(world, newer);
    await world.pass(ROUND);
    assert.equal(pageAt(studio).differed.length, isChanged ? 1 : 0);
  }
});

test('a file that kept silent for longer than an update takes stays an entry when the update comes, though nothing strange came', async () => {
  for (const [time, stays] of [[2 * MINUTE, 0], [5 * MINUTE, 1], [25 * HOUR, 1]] as const) {
    const { world, desk, studio } = await watched();
    const newer = installationOf('1.1.0', { 'src/page/start.js': '1' });
    desk.silentAt.add(FILE);
    await world.pass(time);
    assert.equal(pageAt(studio).differed[0]?.silent, true);
    await studio.install(newer);
    desk.silentAt.clear();
    serve(world, newer);
    await world.pass(ROUND);
    assert.equal(whyAt(studio), stays ? 'page-differs' : null);
    assert.equal(pageAt(studio).differed.length, stays, `${time}`);
  }
});

const KEEPS_BACK: readonly (readonly [string, (desk: Desk) => void])[] = [
  ['keeps another file back', (desk) => { desk.silentAt.add('/look/icon.png'); }],
  ['takes too long for the changed one', (desk) => { desk.slow = (address) => (address === '/start.js' ? 21 * SECOND : 0); }],
];
for (const [how, keepBack] of KEEPS_BACK) {
  test(`a changed page that ${how}, for minutes or for more than a day, stays an entry when an update comes`, async () => {
    for (const time of [5 * MINUTE, 25 * HOUR]) {
      const { world, desk, studio } = await watched();
      const { checked } = pageAt(studio);
      plant(world);
      keepBack(desk);
      await world.pass(time);
      const last = studio.clock.now();
      const newer = installationOf('1.1.0', { 'src/page/start.js': '1' });
      await studio.install(newer);
      desk.silentAt.clear();
      desk.slow = () => 0;
      serve(world, newer);
      await world.pass(ROUND);
      const [entry, ...more] = pageAt(studio).differed;
      assert.deepEqual([entry?.since, more], [checked, []]);
      assert.ok(entry?.until && between(entry.until, last) < ROUND, `${entry?.until} for ${last}`);
    }
  });
}

test('a file that kept silent for a time, before the page was right again, stays an entry when an update comes', async () => {
  const { world, desk, studio } = await watched();
  desk.silentAt.add(FILE);
  await world.pass(ROUND);
  desk.silentAt.clear();
  await studio.start();
  await world.pass(SECOND);
  const newer = installationOf('1.1.0', { 'src/page/start.js': '1' });
  await studio.install(newer);
  serve(world, newer);
  await studio.start();
  await world.pass(SECOND);
  assert.deepEqual([pageAt(studio).differed.length, pageAt(studio).differed[0]?.until !== null], [1, true]);
});

test('a version that this page has shown is no update any more, however many looks ago that was', async () => {
  const { world, desk, studio } = await watched();
  const [old, newer] = [desk.installation, installationOf('1.1.0', { 'src/page/start.js': '1' })];
  await studio.install(newer);
  for (const [version, ms] of [[newer, ROUND], [old, 5 * HOUR]] as const) { serve(world, version); await world.pass(ms); }
  plant(world);
  desk.before(desk.page.size + 1, () => serve(world, newer));
  await world.pass(ROUND);
  assert.equal(pageAt(studio).differed.length, 1);
});

test('a changed page between two known ones is an update only when the second is newer than any that was shown here', async () => {
  const { world, desk, studio, eachLook } = await watched();
  const [old, newer] = [desk.installation, installationOf('1.1.0', { 'src/page/start.js': '1' })];
  const bad = changedIn(newer, 'src/page/start.js', PLANTED);
  await studio.install(newer);
  const planted: string[] = [];
  eachLook((look) => {
    if (look % 2) planted.push(studio.clock.now());
    serve(world, look % 2 ? bad : look % 4 ? newer : old);
  });
  await world.pass(HOUR);
  const { differed } = pageAt(studio);
  assert.ok(planted.length > 40);
  const left = planted.slice(0, -1).filter((moment) => !differed.some(({ since, until }) => since <= moment && (until === null || moment <= until)));
  assert.deepEqual(left, planted.slice(0, 1), 'only the first was one');
});

test('the hour of a look is the one before it, so what was planted while it went on was planted after it', async () => {
  const { world, desk, studio } = await watched();
  desk.slow = () => 2 * SECOND;
  /** The list is asked for first, and its answer comes two seconds after the look began. */
  const { answer } = desk;
  const began: number[] = [];
  desk.answer = (address) => { if (address === LIST) began.push(Date.parse(studio.clock.now()) - 2 * SECOND); return answer(address); };
  await world.pass(2 * ROUND);
  const checked = Date.parse(pageAt(studio).checked as string);
  assert.ok(began.length > 0 && began.includes(checked), `${checked} is none of ${began.join(' ')}`);
});

test('a known update in the middle of a look, and then silence while the desk starts: it looks again and doubts nothing', async () => {
  const newer = installationOf('1.1.0', { 'src/page/start.js': '1' });
  const { size } = (await watched()).desk.page;
  for (let answer = 2; answer <= size; answer += 1) {
    const { world, desk, studio } = await watched();
    await studio.install(newer);
    const change = Promise.withResolvers<void>();
    desk.before(answer, () => { serve(world, newer); change.resolve(); });
    desk.before(size + 1, () => { desk.silent = true; });
    await world.pass(20 * SECOND);
    await change.promise;
    desk.silent = false;
    await world.pass(5 * SECOND);
    assert.deepEqual([pageAt(studio).differed, whyAt(studio)], [[], null], `at answer ${answer}`);
  }
});

test('a changed page that then hangs holds its doubt back for two or three minutes and no longer', async () => {
  const { world, desk, studio } = await watched();
  plant(world);
  const { size } = desk.page;
  desk.before(size, () => { desk.slow = () => Infinity; });
  await studio.start();
  await world.pass(150 * SECOND);
  assert.equal(whyAt(studio), 'page-differs');
  const newer = installationOf('1.1.0', { 'src/page/start.js': '1' });
  await studio.install(newer);
  desk.slow = () => 0;
  serve(world, newer);
  await studio.start();
  await world.pass(SECOND);
  assert.deepEqual(pageAt(studio).differed.map(({ until }) => until !== null), [true], 'an update does not take it away');
});

test('a list names at most 1000 files and only addresses of its own page; any other is no list, and nothing on it is asked for', async () => {
  for (const [files, isAsked] of [[Array.from({ length: 1000 }, (_, at) => `/${at}`), true], [Array.from({ length: 1001 }, (_, at) => `/${at}`), false], [['@elsewhere.example/x'], false]] as const) {
    const { world, desk, studio } = await watched();
    const list = desk.page.get(LIST) as Served;
    desk.page.set(LIST, { ...list, bytes: bytesOf(`${JSON.stringify({ ...JSON.parse(new TextDecoder().decode(list.bytes)), files })}\n`) });
    desk.asked.length = 0;
    await world.pass(ROUND);
    assert.deepEqual([desk.asked.includes(files.at(-1) as string), whyAt(studio)], [isAsked, 'page-differs']);
  }
});
