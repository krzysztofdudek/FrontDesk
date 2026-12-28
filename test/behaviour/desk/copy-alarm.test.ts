import assert from 'node:assert/strict';
import test from 'node:test';
import type { Browser } from '../../../sim/house.ts';
import type { InventedComputer } from '../../../sim/things/computer.ts';
import { twoAreas } from '../../../sim/worlds/two-areas.ts';

type At = Awaited<ReturnType<typeof twoAreas>>['at'];
const [MINUTE, HOUR] = [60_000, 3_600_000];
const RIGHTS = { copies: ['Studio'] };
/** Studio says what came of its try. It looks at nothing else here. */
const says = (studio: InventedComputer, copied: string | null, held = true) => studio.call('copied', { held, copied, where: '/srv/copies/front-desk' });
type Row = { area: string; from: string; since: string; text: string; over: string | null };
const alarmsOf = async (page: Browser): Promise<Row[]> => (await page.asks('look', {}))!.said.look.alarms;
const texts = async (page: Browser) => (await alarmsOf(page)).map(({ text, over }) => [text.split('\n')[0], over === null]);
const [OLD, NONE] = ['The copy of Front Desk is too old', 'There is no copy of Front Desk'];
async function away(at: At) {
  const page = await at.browser('Hanna Wilk');
  await page.room('more');
  await page.press('Notifications on this device');
  page.close();
  return page;
}
/** Everything but the desk rests, and the days go by. */
function quiet(at: At) { for (const one of at.own.computers.values()) one.silent = true; }

test('when the last good copy is older than 50 hours the page says it, with its hour, both computers and the way to the reason, and the next good one ends it', async () => {
  const { at, studio } = await twoAreas(RIGHTS);
  const page = await away(at);
  quiet(at);
  const begun = at.clock.now();
  assert.equal((await says(studio, begun))?.ok, true);
  await at.pass(49 * HOUR);
  /** A try that failed is no alarm as long as the last good copy is young. */
  assert.equal((await says(studio, begun, false))?.ok, true);
  await at.pass(HOUR - MINUTE);
  assert.deepEqual(await alarmsOf(page), []);
  await at.pass(3 * MINUTE);
  const [one] = await alarmsOf(page) as [Row];
  assert.deepEqual([one.area, one.from, one.since, one.text], ['Home', 'Front Desk', begun, `${OLD}\nThe last good one is of 23 December, 10:42, on Studio. If the disk of Attic fails now, all that came since is lost. An agent on Studio sees the reason with front-desk status.`]);
  const lines = () => at.own.disk.files.get('desk/talk.jsonl')!.split('\n').length;
  const before = lines();
  await at.pass(3 * HOUR);
  assert.equal(lines(), before, 'it is written down once');
  assert.deepEqual(page.calls.map(({ title, text }) => [title, text]), [['Front Desk', OLD]]);
  const other = await at.browser('Hanna Wilk', 'computer');
  assert.ok(other.says(OLD));
  await other.touchCall(page.calls[0]!.item!, false);
  assert.ok(other.says('all that came since is lost. An agent on Studio sees the reason with front-desk status.'), other.lines().join('\n'));
  assert.equal((await says(studio, begun, false))?.ok, true);
  assert.deepEqual(await texts(page), [[OLD, true]]);
  await says(studio, at.clock.now());
  assert.deepEqual(await texts(page), [[OLD, false]]);
});

test('it calls nobody by night, and only whoever runs the page reads it', async () => {
  const { at, studio } = await twoAreas(RIGHTS);
  const page = await away(at);
  const omar = await at.browser('Omar Lind', 'computer');
  omar.close();
  quiet(at);
  /** Fifty hours after nine in the evening it is eleven there, and night. */
  at.clock.set('2026-12-23T15:15:00.000Z');
  await says(studio, at.clock.now());
  await at.pass(50 * HOUR + 5 * MINUTE);
  assert.deepEqual([at.own.disk.files.get('desk/talk.jsonl')?.includes(OLD), page.calls.length], [true, 0]);
  await at.pass(8 * HOUR);
  assert.equal(page.calls.length, 1, 'at seven in the morning');
  assert.deepEqual([await texts(page), await alarmsOf(omar)], [[[OLD, true]], []]);
});

test('a desk that was off or asleep waits two hours for a copy before it says anything, and one that never had any waits 50 from its start', async () => {
  const { at, studio } = await twoAreas(RIGHTS);
  const page = await away(at);
  quiet(at);
  await says(studio, at.clock.now());
  at.clock.set('2026-12-27T04:57:00.000Z');
  await at.own.start();
  await at.pass(2 * HOUR - 2 * MINUTE);
  assert.deepEqual(await alarmsOf(page), []);
  await at.pass(4 * MINUTE);
  assert.deepEqual(await texts(page), [[OLD, true]], 'it knows after a start from when the last one is');
  await says(studio, at.clock.now());
  /** Attic is closed for three days. */
  at.clock.closeLid();
  await at.pass(72 * HOUR);
  at.clock.openLid();
  await at.pass(HOUR);
  assert.deepEqual(await texts(page), [[OLD, false]]);
  await at.pass(HOUR + 2 * MINUTE);
  assert.deepEqual(await texts(page), [[OLD, true], [OLD, false]]);

  const never = await twoAreas(RIGHTS);
  const hers = await away(never.at);
  never.at.own.here = null;
  await never.at.own.start();
  quiet(never.at);
  await never.at.pass(50 * HOUR - MINUTE);
  assert.deepEqual(await alarmsOf(hers), []);
  await never.at.pass(3 * MINUTE);
  assert.deepEqual((await alarmsOf(hers)).map(({ text }) => text), [`${NONE}\nStudio should fetch one every day, and none has come since 23 December, 10:42. If the disk of the computer it runs on fails now, all that stands here is lost. An agent on Studio sees the reason with front-desk status.`]);
});

test('without a computer for the copies the desk says nothing of them and writes nothing down', async () => {
  const { at, studio } = await twoAreas();
  const page = await away(at);
  quiet(at);
  const before = [...at.own.disk.files.keys()];
  assert.equal((await says(studio, at.clock.now()))?.refused, 'not-yours');
  await at.pass(52 * HOUR);
  assert.deepEqual([await alarmsOf(page), [...at.own.disk.files.keys()]], [[], before]);
});

test('the desk ends no alarm of a computer that has its name, whatever the alarm is called', async () => {
  const { at, studio, attic } = await twoAreas({ ...RIGHTS, alarms: ['Attic'] }, undefined, undefined, undefined, 'Attic');
  const page = await away(at);
  quiet(at);
  const sends = (name: string) => attic.call('alarm', { name, from: 'My backup', since: at.clock.now(), text: 'My backup stopped', night: false });
  assert.equal((await sends('copy'))?.ok, true);
  const refused = await sends('the copy');
  assert.deepEqual([refused?.refused, refused?.at], ['bad-call', 'name']);
  await says(studio, at.clock.now());
  await at.pass(3 * MINUTE);
  assert.deepEqual(await texts(page), [['My backup stopped', true]]);
  /** Both stand there, and the next good copy ends that of the desk alone. */
  await at.pass(51 * HOUR);
  assert.deepEqual((await texts(page)).toSorted(), [['My backup stopped', true], [OLD, true]]);
  await says(studio, at.clock.now());
  await at.pass(2 * MINUTE);
  assert.deepEqual((await texts(page)).toSorted(), [['My backup stopped', true], [OLD, false]]);
});

test('what no computer can have said of a copy is refused, and what the desk cannot write down it does not call heard', async () => {
  const { at, studio } = await twoAreas(RIGHTS);
  const refused = async (more: object) => { const came = await studio.call('copied', { held: true, copied: at.clock.now(), where: '/srv/copies', ...more } as never); return [came?.refused, came?.at]; };
  assert.deepEqual([await refused({ copied: null }), await refused({ where: 'copies' }), await refused({ where: '/copies\nmore' })], [['bad-call', 'copied'], ['bad-call', 'where'], ['bad-call', 'where']]);
  at.own.disk.full = true;
  assert.equal((await refused({}))[0], 'no-room');
  at.own.disk.full = false;
  at.own.disk.shut.add('desk');
  assert.equal((await refused({}))[0], 'no-disk');
  assert.equal(at.own.disk.files.has('desk/copied.json'), false);
});
