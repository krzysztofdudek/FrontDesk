import assert from 'node:assert/strict';
import { uptime } from 'node:os';
import test from 'node:test';
import { invented } from '../../../sim/ports/shared/clock.ts';
import { systemClock } from '../../../src/shared/adapters/clock/system.ts';
import type { Clock } from '../../../src/shared/ports/clock.ts';

function contract(side: string, make: () => { clock: Clock; pass(ms: number): Promise<void> }) {
  test(`${side} clock: says a moment in UTC, to the thousandth`, () => {
    const now = make().clock.now();
    assert.equal(new Date(now).toISOString(), now);
  });
  test(`${side} clock: says in which zone it stands, by a name that every program knows`, () => {
    const zone = make().clock.zone();
    assert.ok(zone.length > 0 && !Number.isNaN(Date.parse(new Date(0).toLocaleString('en-US', { timeZone: zone }))), zone);
  });
  test(`${side} clock: says how long the computer has been running, in whole thousandths, and never less than before`, async () => {
    const { clock, pass } = make();
    const before = clock.passed();
    assert.ok(Number.isSafeInteger(before) && before >= 0);
    await pass(1000);
    assert.ok(clock.passed() >= before);
  });
  test(`${side} clock: what waits comes once, in its order, and not before its time`, async () => {
    const { clock, pass } = make();
    const came: string[] = [];
    for (const [ms, name] of [[2000, 'second'], [1000, 'first'], [60_000, 'last']] as const) clock.after(ms, async () => { came.push(name); });
    await pass(999);
    assert.deepEqual(came, []);
    await pass(1);
    assert.deepEqual(came, ['first']);
    await pass(5000);
    assert.deepEqual(came, ['first', 'second']);
  });
  test(`${side} clock: what comes can ask for more`, async () => {
    const { clock, pass } = make();
    let times = 0;
    const again = () => clock.after(10, async () => { times += 1; again(); });
    again();
    await pass(35);
    assert.equal(times, 3);
  });
}

contract('simulated', () => { const clock = invented(); return { clock, pass: clock.pass }; });
contract('real', () => {
  const held = invented();
  return { clock: systemClock((what, ms) => held.after(ms, async () => what())), pass: held.pass };
});

test('simulated clock: the time that passed counts through sleep and whatever the hour is set to, and begins anew with the computer', async () => {
  const clock = invented();
  await clock.pass(1000);
  clock.set('2040-01-01T00:00:00.000Z');
  clock.closeLid();
  await clock.pass(5000);
  assert.deepEqual([clock.passed(), clock.now()], [6000, '2040-01-01T00:00:05.000Z']);
  clock.reboot();
  assert.equal(clock.passed(), 0);
});

test('real clock: the time that passed is that of the computer and not of this program', () => {
  assert.ok(Math.abs(systemClock().passed() - uptime() * 1000) < 2000);
});

test('real clock: refuses a wait that the timer of Node would cut to nothing', () => {
  assert.throws(() => systemClock(() => {}).after(2 ** 31, async () => {}));
});
