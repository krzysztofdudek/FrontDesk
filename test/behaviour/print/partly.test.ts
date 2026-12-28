import assert from 'node:assert/strict';
import test from 'node:test';
import { openedAfterARound, openedWithMany, pageAt, pagePrintOf, plant, ROUND, serve, whyAt } from '../../../sim/comparing.ts';
import type { Desk } from '../../../sim/things/desk.ts';
import { installationOf } from '../../../sim/things/installation.ts';
import { DOUBTS, PRINTS } from '../../../sim/world.ts';
import { hanna } from '../../../sim/worlds/hanna.ts';
import { LIST, pageOf, silentPrintOf, type Served } from '../../../src/print/domain/page.ts';

const [SECOND, MINUTE] = [1000, 60_000];
const [ICON, CHANGED] = ['/look/icon.png', '/start.js'];
/** Studio alone looks, and has seen the right page once. */
async function watched(opens = openedAfterARound) {
  const opened = await opens(hanna);
  opened.attic.clock.closeLid();
  const { desk, world } = opened;
  const { installation: good, answer } = desk;
  return { ...opened, good, /** The desk gives everything again, and the page of before. */ mends() { desk.answer = answer; desk.silentAt.clear(); desk.slow = () => 0; serve(world, good); } };
}
/** What a phone needs none of, or waits a little longer for. */
const STANDS_IN_THE_WAY: readonly (readonly [string, (desk: Desk) => void, typeof openedWithMany?])[] = [
  ['gives no list', (desk) => { desk.silentAt.add(LIST); }],
  ['keeps another file back, before it and after it', (desk) => { desk.silentAt.add('/draw/part-0.js'); desk.silentAt.add('/worker.js'); }, openedWithMany],
  ['gives neither its list nor another file', (desk) => { desk.silentAt.add(LIST); desk.silentAt.add(ICON); }],
  ['takes so long for each file that a look ends before the changed one', (desk) => { desk.slow = () => 7.5 * SECOND; }, openedWithMany],
  ['has everything stall that comes before it', (desk) => { desk.slow = (address) => address === '/' ? 0 : address < CHANGED ? 19 * SECOND : 0; }, openedWithMany],
  ['has its list and three files stall for ever', (desk) => { desk.slow = (address) => [LIST, ICON, '/first.js', '/look/page.css'].includes(address) ? Infinity : 0; }],
  ['gives its list once in a look and then nothing at two addresses', (desk) => { let lists = 0; const answer = desk.answer; desk.answer = (address) => { if (address === LIST) lists += 1; return address === ICON || (address === LIST && lists % 2 === 0) ? null : answer(address); }; }],
];
for (const [how, keepsBack, opens] of STANDS_IN_THE_WAY) test(`a changed page that ${how} is another page, and is no silence`, async () => {
  const { world, desk, studio, mends } = await watched(opens);
  const { checked } = pageAt(studio);
  plant(world);
  const print = pagePrintOf(desk.installation, desk);
  keepsBack(desk);
  await world.pass(10 * MINUTE);
  assert.deepEqual(pageAt(studio).differed, [{ print, since: checked, until: null }], 'the print of the whole page, as if what stayed away were right');
  mends();
  await world.pass(3 * MINUTE);
  assert.ok(pageAt(studio).differed[0]?.until);
});

test('a list that was changed is held against ours too when a file is kept back', async () => {
  const { world, desk, studio } = await watched();
  const list = desk.page.get(LIST) as Served;
  desk.page.set(LIST, { ...list, bytes: new TextEncoder().encode(new TextDecoder().decode(list.bytes).replace(/"version":"[^"]*"/, '"version":"9.9.9"')) });
  desk.silentAt.add(ICON);
  await world.pass(10 * MINUTE);
  assert.deepEqual(pageAt(studio).differed.map(({ until, silent }) => [until, silent]), [[null, undefined]]);
});

test('when all that comes is right, a list that stays away is no answer and leaves nothing, and a file that does is marked as silent', async () => {
  for (const [address, entries] of [[LIST, 0], [ICON, 1], [CHANGED, 1]] as const) {
    const { world, desk, studio } = await watched();
    const { checked } = pageAt(studio);
    desk.silentAt.add(address);
    await world.pass(10 * MINUTE);
    assert.deepEqual(pageAt(studio), { page: hanna.page, checked, differed: Array.from({ length: entries }, () => ({ print: silentPrintOf(address), since: checked, until: null, silent: true })) }, address);
  }
  /** A page that stopped giving its list as well may have no network at all. */
  const { world, desk, studio } = await watched();
  const { answer } = desk;
  let lists = 0;
  desk.answer = (address) => { if (address === LIST) lists += 1; return address === ICON || (address === LIST && lists % 2 === 0) ? null : answer(address); };
  await world.pass(10 * MINUTE);
  assert.deepEqual(pageAt(studio).differed, []);
});

const NEWER = installationOf('1.1.0', { 'src/page/start.js': '1' });
type Watched = Awaited<ReturnType<typeof watched>>;
const NOTHING = async (_: Watched) => {};
/** Nothing at Studio says what each file should be: it has the next version already, or the desk went back to the one before. */
const NOTHING_TO_COMPARE: Readonly<Record<string, (its: Watched) => Promise<void>>> = {
  async 'is a version behind'({ studio }) { await studio.install(NEWER); },
  async 'went back a version'({ world, studio, good }) { await studio.install(NEWER); serve(world, NEWER); await world.pass(2 * ROUND); serve(world, good); await world.pass(2 * ROUND); },
};
for (const [how, comesTo] of Object.entries(NOTHING_TO_COMPARE)) test(`where the desk ${how}, so that nothing is held file by file, a list or a file that stays away makes an entry that counts in full`, async () => {
  for (const [stays, print] of [[[LIST], LIST], [[ICON], ICON], [[CHANGED], CHANGED], [[LIST, ICON], LIST]] as const) {
    const its = await watched();
    await comesTo(its);
    const { world, desk, studio, mends } = its;
    const { checked } = pageAt(studio);
    for (const address of stays) desk.silentAt.add(address);
    await world.pass(10 * MINUTE);
    assert.deepEqual(pageAt(studio), { page: hanna.page, checked, differed: [{ print: silentPrintOf(print), since: checked, until: null }] }, stays.join(' '));
    mends();
    await world.pass(2 * ROUND);
    assert.deepEqual(pageAt(studio).differed.map(({ until, silent }) => [until === null, silent]), [[false, undefined]]);
  }
  /** The list comes once in each look, and then only the document. */
  const its = await watched();
  await comesTo(its);
  let lists = 0;
  const { answer } = its.desk;
  its.desk.answer = (address) => { if (address === LIST) lists += 1; return address === ICON || (address === LIST && lists % 2 === 0) ? null : answer(address); };
  await its.world.pass(10 * MINUTE);
  assert.deepEqual(pageAt(its.studio).differed.map(({ print, silent }) => [print, silent]), [[silentPrintOf(ICON), undefined]]);
});

for (const [how, comesTo] of Object.entries({ 'has our version': NOTHING, ...NOTHING_TO_COMPARE })) test(`where the desk ${how}, a right page that is slower than a look waits at first leaves no entry, and makes nothing right, and a changed one is another page`, async () => {
  for (const slow of [[CHANGED], [LIST], [CHANGED, LIST], [LIST, '/'], 'every file'] as const) for (const isChanged of [false, true]) {
    const its = await watched(openedWithMany);
    await comesTo(its);
    const { world, desk, studio } = its;
    const { checked } = pageAt(studio);
    if (isChanged) plant(world);
    const print = pagePrintOf(desk.installation, desk);
    desk.slow = (address) => slow === 'every file' ? 15 * SECOND : (slow as readonly string[]).includes(address) ? 21 * SECOND : 0;
    await world.pass(15 * MINUTE);
    assert.deepEqual(pageAt(studio), { page: hanna.page, checked, differed: isChanged ? [{ print, since: checked, until: null }] : [] }, `${slow} ${isChanged}`);
  }
});

test('a network on which every file takes some seconds still shows a right page as right, for several files come at once as in a browser', async () => {
  const { world, desk, studio } = await watched(openedWithMany);
  const [{ answer }, seconds] = [desk, 3];
  let [open, most] = [0, 0];
  desk.slow = () => seconds * SECOND;
  desk.answer = (address) => { open += 1; most = Math.max(most, open); studio.clock.after(seconds * SECOND, async () => { open -= 1; }); return answer(address); };
  await world.pass(90 * MINUTE);
  assert.deepEqual([whyAt(studio), pageAt(studio).differed], [null, []]);
  assert.ok(Date.parse(studio.clock.now()) - Date.parse(pageAt(studio).checked!) < 5 * MINUTE, `${pageAt(studio).checked} at ${studio.clock.now()}`);
  assert.equal(most, 6, 'and no more than a browser asks for');
});

test('a file that never comes is found missing also when the others took the whole minute', async () => {
  for (const [comesTo, silent] of [[NOTHING, true], [NOTHING_TO_COMPARE['is a version behind']!, undefined]] as const) {
    const its = await watched(openedWithMany);
    await comesTo(its);
    const { world, desk, studio } = its;
    desk.slow = (address) => address === '/worker.js' ? Infinity : 7.5 * SECOND;
    await world.pass(15 * MINUTE);
    assert.deepEqual(pageAt(studio).differed.map(({ print, silent }) => [print, silent]), [[silentPrintOf('/worker.js'), silent]]);
  }
});

test('an ordinary update, the other computers first and the desk last, leaves no entry at any moment, wherever in a look the desk stops and however long it is away', async () => {
  const files = (await watched()).desk.page.size;
  for (const [n, away] of [0, 1, 2, 3, 9, files >> 1, files - 1, files].flatMap((n) => [0, 5 * SECOND, 90 * SECOND].map((away) => [n, away] as const))) {
    const { world, desk, studio } = await watched();
    await studio.install(NEWER);
    await world.pass(ROUND);
    let stopped = 0;
    desk.before(n + 1, () => { stopped = Date.parse(studio.clock.now()); if (away === 0) serve(world, NEWER); else desk.silent = true; });
    let isBack = away === 0;
    for (let passed = 0; passed < 6 * MINUTE; passed += SECOND) {
      await world.pass(SECOND);
      if (!isBack && stopped > 0 && Date.parse(studio.clock.now()) - stopped >= away) { isBack = true; desk.silent = false; serve(world, NEWER); }
      assert.deepEqual(pageAt(studio).differed, [], `${n} ${away} after ${passed}`);
    }
    assert.ok(isBack && stopped > 0);
    assert.equal(whyAt(studio), null);
  }
});

test('a page that shows the version before again is not the same as ours, so a file that stays away then counts in full', async () => {
  const { world, desk, studio, good } = await watched();
  await studio.install(NEWER);
  serve(world, NEWER);
  await world.pass(ROUND);
  const { checked } = pageAt(studio);
  assert.equal(whyAt(studio), null);
  serve(world, good);
  desk.silentAt.add(ICON);
  await world.pass(10 * MINUTE);
  assert.deepEqual(pageAt(studio), { page: hanna.page, checked, differed: [{ print: silentPrintOf(ICON), since: checked, until: null }] });
});

test('a new version of which a file stayed away at first is no other page once this computer has it', async () => {
  const { world, desk, studio } = await watched();
  serve(world, NEWER);
  desk.silentAt.add(ICON);
  await world.pass(5 * MINUTE);
  assert.equal(whyAt(studio), 'page-differs');
  desk.silentAt.clear();
  await world.pass(5 * MINUTE);
  await studio.install(NEWER);
  await world.pass(ROUND);
  assert.deepEqual([pageAt(studio).differed, whyAt(studio)], [[], null]);
});

test('a look asks a desk that is off for its list and twice for its document and no more, a right one for each file once, and ends in about five minutes whatever stalls, for what stays away gets two minutes more', async () => {
  const asks = async (how: (desk: Desk) => void) => {
    const { world, desk, studio } = await watched(openedWithMany);
    how(desk);
    const [asked, answer]: [{ address: string; at: number }[], Desk['answer']] = [[], desk.answer];
    desk.answer = (address) => { asked.push({ address, at: Date.parse(studio.clock.now()) }); return answer(address); };
    await world.pass(20 * MINUTE);
    const to = (address: string) => asked.filter((one) => one.address === address).map(({ at }) => at);
    return { all: asked.map(({ address }) => address), files: desk.page.size, to };
  };
  const off = await asks((desk) => { desk.silent = true; });
  assert.deepEqual([[...new Set(off.all)], off.to(LIST).length > 9, off.to('/').length], [[LIST, '/'], true, 2 * off.to(LIST).length]);
  /** A network that breaks off in the middle: whatever was asked for by then comes to nothing, and no other file is tried. */
  const broken = await asks((desk) => { desk.before(20, () => { desk.silent = true; }); });
  assert.ok(broken.all.slice(19).filter((address) => address !== LIST && address !== '/').length <= 6, broken.all.slice(19, 60).join(' '));
  const right = await asks(() => {});
  assert.equal(right.all.length % right.files, 0);
  const { to } = await asks((desk) => { desk.slow = (address) => address === ICON ? Infinity : 19 * SECOND; });
  const looks = to('/first.js');
  assert.ok(looks.length > 3 && looks.slice(1).every((at, n) => at - looks[n]! <= (310 + 75) * SECOND), looks.join(' '));
});

test('an entry that this version did not mark counts in full, though it says that a file kept silent: nobody held the rest against ours then', async () => {
  const { world, desk, studio, mends } = await watched();
  desk.silentAt.add(ICON);
  await world.pass(10 * MINUTE);
  mends();
  await world.pass(2 * ROUND);
  const [marked] = pageAt(studio).differed;
  assert.equal(marked?.silent, true);
  /** What a version up to 0.1.2 left there, as a line for each look and as one for the whole page. */
  const lines = studio.disk.files.get(PRINTS)!;
  assert.ok(lines.includes('"held":true'));
  studio.disk.files.set(PRINTS, lines.replaceAll(',"held":true', ''));
  for (const file of ['once', 'twice']) {
    studio.disk.files.delete(DOUBTS);
    await studio.start();
    const { silent: _, ...inFull } = marked!;
    assert.deepEqual(pageAt(studio).differed, [inFull], file);
  }
});

test('that an entry was only silence is not lost with the journal, and nothing else is taken for it', async () => {
  for (const [how, silent] of [[(desk: Desk) => { desk.silentAt.add(ICON); }, true], [(desk: Desk) => { desk.silentAt.add(LIST); }, undefined]] as const) {
    const { world, desk, studio, mends } = await watched();
    if (silent !== true) plant(world);
    how(desk);
    await world.pass(5 * MINUTE);
    mends();
    await world.pass(ROUND);
    const before = pageAt(studio).differed;
    assert.deepEqual(before.map((one) => one.silent), [silent]);
    studio.disk.files.delete(PRINTS);
    await studio.start();
    await world.pass(ROUND);
    assert.deepEqual(pageAt(studio).differed, before);
  }
});
