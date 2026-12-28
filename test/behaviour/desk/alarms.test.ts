import assert from 'node:assert/strict';
import test from 'node:test';
import type { Browser } from '../../../sim/house.ts';
import type { InventedComputer } from '../../../sim/things/computer.ts';
import { decision } from '../../../sim/worlds/agents-ask.ts';
import { HERE, house } from '../../../sim/worlds/hanna-house.ts';
import { twoAreas } from '../../../sim/worlds/two-areas.ts';

type At = Awaited<ReturnType<typeof twoAreas>>['at'];
const RIGHTS = { answers: [], alarms: ['Attic', 'Mill'] };
const [MINUTE, HOUR] = [60_000, 3_600_000];
/** Longer than the minute in which the desk gathers what comes. */
const GATHERED = 2 * MINUTE;
const COPY = { name: 'nightly-copy', from: 'Attic, the nightly copy', since: '2026-12-23T03:07:00.000Z', text: 'The nightly copy stopped\nThe disk for the copies is full. The copy of yesterday is whole.', night: false };
const says = (on: InventedComputer, more: Partial<typeof COPY> = {}) => on.call('alarm', { ...COPY, ...more });
const ends = (on: InventedComputer, name = COPY.name) => on.call('over', { name });
type Row = { id: string; area: string; own: boolean; from: string; since: string; at: string; text: string; over: string | null; opened: string | null };
const lookOf = async (page: Browser) => (await page.asks('look', {}))!.said.look;
const alarmsOf = async (page: Browser): Promise<Row[]> => (await lookOf(page)).alarms;
const opens = async (page: Browser, id: string) => (await page.asks('hand-in', { do: 'opened', id }))!.said;
const texts = (page: Browser) => page.calls.map(({ title, text }) => [title, text]);
/** Hanna's phone wants to be called, and its page is closed. */
async function away(at: At, who = 'Hanna Wilk') {
  const page = await at.browser(who);
  await page.room('more');
  await page.press('Notifications on this device');
  page.close();
  return page;
}
/** Until a clock in the zone of the house shows this hour. */
const until = (at: At, utc: string) => at.pass(Date.parse(utc) - Date.parse(at.clock.now()));
/** Six in the morning there, and shortly before seven. */
const [NIGHT, EARLY] = ['2026-12-24T00:15:00.000Z', '2026-12-24T01:13:00.000Z'];

test('an alarm calls the phone once with its first line, whatever comes under its name, and stands on the page as it came', async () => {
  const { at, attic } = await twoAreas(RIGHTS);
  const page = await away(at);
  const { waits } = await lookOf(page);
  assert.equal((await says(attic))!['calls'], 'now');
  await at.pass(GATHERED);
  const [{ id }] = await alarmsOf(page) as [Row];
  assert.deepEqual(page.calls, [{ title: COPY.from, text: 'The nightly copy stopped', item: id, waits: 0, over: [] }]);
  assert.deepEqual([(await says(attic))!['calls'], (await says(attic, { text: 'The nightly copy stopped\nTwo copies are missing now.' }))!['calls']], ['stood', 'stood']);
  await at.own.start();
  assert.equal((await says(attic, { text: 'The nightly copy stopped\nThree copies are missing now.' }))!['calls'], 'stood');
  await at.pass(HOUR);
  assert.equal(page.calls.length, 1);
  const all = await alarmsOf(page);
  assert.deepEqual(all.map(({ at: _, ...one }) => one), [{ id, area: 'Home', own: true, from: COPY.from, since: COPY.since, text: 'The nightly copy stopped\nThree copies are missing now.', over: null, opened: null }]);
  /** No number counts it. */
  assert.deepEqual([(await lookOf(page)).waits, waits], [waits, []]);
});

test('on the page it stands above the talk until it is opened, by hand or by the notification, and every device hears that it was', async () => {
  const { at, attic } = await twoAreas(RIGHTS);
  const page = await away(at);
  const laptop = await at.browser('Hanna Wilk', 'computer');
  await says(attic);
  await at.pass(GATHERED);
  assert.ok(laptop.says('The nightly copy stopped'));
  await page.touchCall(page.calls[0]!.item!, false);
  assert.ok(page.says('The disk for the copies is full. The copy of yesterday is whole.'), page.lines().join('\n'));
  await at.pass(MINUTE);
  assert.ok(!laptop.says('The nightly copy stopped'));
  await laptop.room('more');
  assert.ok(laptop.says('All opened'));
});

test('when it is over nobody is called, and it is something new to read; the same name after that is another alarm', async () => {
  const { at, attic } = await twoAreas(RIGHTS);
  const page = await away(at);
  assert.equal((await ends(attic))!['was'], false);
  await says(attic);
  await at.pass(GATHERED);
  const [{ id }] = await alarmsOf(page) as [Row];
  assert.deepEqual(await opens(page, id), { done: null });
  { const { alarms, at: now } = await lookOf(page); assert.equal(alarms[0].opened, now); }
  assert.equal((await ends(attic))!['was'], true);
  const [over] = await alarmsOf(page) as [Row];
  assert.deepEqual([over.id, over.over !== null, over.opened], [id, true, null]);
  assert.deepEqual([await opens(page, id), (await alarmsOf(page))[0]!.opened !== null], [{ done: null }, true]);
  await at.pass(HOUR);
  assert.deepEqual([page.calls.length, (await ends(attic))!['was']], [1, false]);
  assert.equal((await says(attic))!['calls'], 'now');
  await at.pass(GATHERED);
  await at.own.start();
  assert.deepEqual([(await alarmsOf(page)).map((one) => [one.over === null, one.opened !== null]), page.calls.length], [[[true, false], [false, true]], 2]);
});

test('at night only what cannot wait calls, and the rest calls at seven', async () => {
  const { at, attic, mill } = await twoAreas(RIGHTS, NIGHT);
  const page = await away(at);
  assert.equal((await says(attic))!['calls'], 'at-7');
  await at.pass(10 * MINUTE);
  assert.deepEqual(page.calls, []);
  assert.equal((await says(attic, { name: 'gate', from: 'Attic, the gate', text: 'The gate stands open', night: true }))!['calls'], 'now');
  await at.pass(GATHERED);
  assert.deepEqual(texts(page), [['Attic, the gate', 'The gate stands open']]);
  /** What turns out not to wait after all calls then. */
  assert.equal((await says(mill, { night: false }))!['calls'], 'at-7');
  await says(mill, { night: true });
  await at.pass(GATHERED);
  assert.equal(page.calls.length, 2);
  await until(at, EARLY);
  assert.equal(page.calls.length, 2);
  await at.pass(5 * MINUTE);
  assert.deepEqual(texts(page).slice(2), [[COPY.from, 'The nightly copy stopped']]);
});

test('several at once are one call beside that of the questions, and what was read or is over calls nobody', async () => {
  const { at, attic, studio } = await twoAreas(RIGHTS);
  const page = await away(at);
  await says(attic, { name: 'read' });
  await says(attic, { name: 'over' });
  const [, read] = await alarmsOf(page) as [Row, Row];
  await opens(page, read.id);
  await ends(attic, 'over');
  await at.pass(GATHERED);
  assert.deepEqual(page.calls, []);
  for (const name of ['one', 'two', 'three']) await says(attic, { name });
  for (const short of ['Days', 'Weeks']) await studio.ask(decision({ short }));
  await at.pass(GATHERED);
  assert.deepEqual(page.calls.map(({ title, text, item, waits }) => [title, text, item, waits]), [['Front Desk', '2 questions wait', null, 2], ['Front Desk', '3 messages that something is broken', null, 2]]);
  const [question, alarm] = [...at.services.came.values()].flat();
  assert.notEqual(question!.replaces, alarm!.replaces);
});

test('of an alarm from another area a notification says only whose it is', async () => {
  const { at, mill } = await twoAreas(RIGHTS);
  const page = await away(at);
  await says(mill, { from: 'Mill, the scales', text: 'The scales of Halden are off' });
  await at.pass(GATHERED);
  assert.deepEqual(texts(page), [['Halden', 'Something is broken.']]);
  assert.doesNotMatch([...at.services.came.values()].flat().map(({ text }) => text).join('\n'), /scales/i);
  assert.deepEqual((await alarmsOf(page)).map(({ area, own, from }) => [area, own, from]), [['Halden', false, 'Mill, the scales']]);
});

test('only a computer that the settings name sends an alarm or ends one, for its own area and its own names', async () => {
  const { at, studio, attic, mill } = await twoAreas(RIGHTS);
  const page = await away(at);
  assert.deepEqual([(await says(studio))!.refused, (await ends(studio))!.refused], ['not-yours', 'not-yours']);
  assert.deepEqual(await alarmsOf(page), []);
  await says(attic);
  assert.equal((await ends(mill))!['was'], false);
  assert.equal((await says(mill))!['calls'], 'now');
  assert.deepEqual((await alarmsOf(page)).map(({ area, over }) => [area, over]), [['Halden', null], ['Home', null]]);
  await ends(mill);
  assert.deepEqual((await alarmsOf(page)).map(({ area, over }) => [area, over === null]), [['Halden', false], ['Home', true]]);
  assert.equal((await studio.said({ do: 'alarm', form: 1, id: 'a-name-of-a-call-1', ...COPY, area: 'Halden' }))!.refused, 'bad-call');
});

test('when no device can be called the computer hears so, and a computer that makes up a new name each time is stopped', async () => {
  const { at, attic, mill } = await twoAreas(RIGHTS);
  assert.equal((await says(attic))!['calls'], 'nobody');
  const came = [];
  for (let n = 0; n < 60; n += 1) came.push((await says(attic, { name: `copy-${n}` }))!.refused);
  assert.ok(came.includes('full') && came.indexOf('full') >= 20, `${came.indexOf('full')}`);
  assert.deepEqual([(await says(attic))!['calls'], (await says(mill))!['calls']], ['stood', 'nobody']);
  await ends(attic);
  assert.equal((await says(attic, { name: 'after' }))!['calls'], 'nobody');
});

test('whoever does not run the page hears of no alarm', async () => {
  const at = await house([], [], HERE, RIGHTS);
  const [hanna, omar] = [await away(at), await away(at, 'Omar Lind')];
  await says(at.own.computer('Attic'));
  await at.pass(GATHERED);
  assert.deepEqual([hanna.calls.length, omar.calls.length, (await alarmsOf(omar)).length], [1, 0, 0]);
  const [{ id }] = await alarmsOf(hanna) as [Row];
  assert.ok('refused' in await opens(omar, id));
});

test('of an area that is closed to them no alarm stands on the page or calls, though they run it', async () => {
  const { at, attic, mill } = await twoAreas(RIGHTS, undefined, ['Home']);
  const page = await away(at);
  assert.deepEqual([(await says(mill))!['calls'], (await says(attic))!['calls']], ['nobody', 'now']);
  await at.pass(GATHERED);
  assert.deepEqual([(await alarmsOf(page)).map(({ area }) => area), page.calls.map(({ title }) => title)], [['Home'], [COPY.from]]);
});
