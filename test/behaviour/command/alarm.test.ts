import assert from 'node:assert/strict';
import test from 'node:test';
import { agentsComputer } from '../../../sim/command.ts';
import { twoAreas } from '../../../sim/worlds/two-areas.ts';

const TEXT = 'The nightly copy stopped\nThe disk for the copies is full.\n';
/** The real command on the computer Studio, with a desk for two areas behind it. */
async function studio({ may = true, start = undefined as string | undefined } = {}) {
  const its = await twoAreas({ answers: [], alarms: may ? ['Studio'] : [] }, start);
  const computer = agentsComputer({ desk: { ask: its.at.own.ask, clock: its.at.clock } });
  const page = await its.at.browser('Hanna Wilk');
  const alarms = async () => (await page.asks('look', {}))!.said.look.alarms as { from: string; since: string; text: string; over: string | null }[];
  return { ...its, computer, page, alarms, says: (...words: string[]) => computer.says(TEXT, 'alarm', ...words) };
}

test('an alarm is typed with an hour of the clock on the wall, and the last such hour is meant', async () => {
  /** 10:42 in Kathmandu, where this computer stands. */
  const { says, alarms, computer } = await studio();
  for (const [typed, meant] of [['8:52', '2026-12-23T03:07:00.000Z'], ['08:52', '2026-12-23T03:07:00.000Z'], ['10:42', '2026-12-23T04:57:00.000Z'], ['10:43', '2026-12-22T04:58:00.000Z'], ['23:10', '2026-12-22T17:25:00.000Z'], ['2026-12-20T08:00+01:00', '2026-12-20T07:00:00.000Z']] as const) {
    assert.equal((await says('nightly-copy', '--from', 'Studio, the nightly copy', '--since', typed)).code, 0);
    assert.deepEqual((await alarms()).map(({ from, since, text }) => [from, since, text]), [['Studio, the nightly copy', meant, TEXT.trim()]], typed);
  }
  assert.deepEqual([await computer.types('alarm', 'nightly-copy', '--over'), (await alarms())[0]!.over !== null], [{ code: 0, says: 'Written down.' }, true]);
  const again = await computer.types('alarm', 'nightly-copy', '--over');
  assert.deepEqual([again.code, /nothing had to end/.test(again.says)], [0, true]);
});

test('whoever sends an alarm hears whether it calls now, not again, or nobody', async () => {
  const day = await studio();
  assert.match((await day.says('copy', '--since', '8:52')).says, /calls nobody/);
  await day.page.room('more');
  await day.page.press('Notifications on this device');
  assert.match((await day.says('copy', '--since', '8:52')).says, /one alarm calls once/);
  assert.match((await day.says('gate', '--since', '8:52')).says, /^Written down\. It calls now\. When it is over: front-desk alarm gate --over$/);
  const night = await studio({ start: '2026-12-24T00:15:00.000Z' });
  await night.page.room('more');
  await night.page.press('Notifications on this device');
  assert.match((await night.says('copy', '--since', '5:52')).says, /^Written down\. It calls now\./);
  assert.match((await night.says('gate', '--since', '5:52', '--night')).says, /It calls now/);
  /** A device keeps back what is not urgent while it saves power, also at night. */
  night.page.close();
  await night.at.pass(5 * 60_000);
  assert.deepEqual([...night.at.services.came.values()].flat().map(({ urgent }) => urgent), [true]);
});

test('a computer that may send no alarm is told whom that hangs on, and one with too many what to end', async () => {
  const none = await studio({ may: false });
  for (const came of [await none.says('copy', '--since', '8:52'), await none.computer.types('alarm', 'copy', '--over')]) assert.deepEqual([came.code, /takes no alarm from this computer/.test(came.says)], [1, true]);
  assert.deepEqual(await none.alarms(), []);
  const { says } = await studio();
  let last = await says('copy', '--since', '8:52');
  for (let n = 0; last.code === 0 && n < 60; n += 1) last = await says(`copy-${n}`, '--since', '8:52');
  assert.deepEqual([last.code, /End what is over/.test(last.says)], [1, true]);
});
