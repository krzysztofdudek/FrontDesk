import assert from 'node:assert/strict';
import test from 'node:test';
import type { Setting } from '../../../src/computers/domain/settings.ts';
import type { InventedRoom } from '../../../sim/things/engine-room.ts';
import { computers } from '../../../sim/worlds/hanna-computers.ts';
import { settingsOfHanna } from '../../../sim/worlds/computers-settings.ts';
import { HERE, house } from '../../../sim/worlds/hanna-house.ts';

type Change = { id: string; kind: string; name: string | null; value: unknown; was: unknown };
const of = (id: string, value: unknown, was: unknown, name: string | null = null, kind = 'rented'): Change => ({ id, kind, name, value, was });
const MONTH = of('rent.month', 90, 60);
const MOST = of('rent.most', 1, 2);
const DAY = of('rent.day', 6, 8);

/** The desk with an Engine Room that lists its settings. */
async function desk() {
  const at = await house([], [], { ...HERE, engineRoom: computers() });
  const [room, hanna] = [at.own.engineRoom as InventedRoom, await at.browser('Hanna Wilk')];
  room.settings = settingsOfHanna();
  /** This page is gone, so that its device asks nothing by itself. */
  hanna.close();
  let told: { report?: { id: string; became: string; code: string | null; stands?: unknown }[]; tried?: unknown[]; list?: { settings: Setting[] } } | undefined;
  /** A page hands over the end that it showed, here the one that stands, unless a test says which. */
  const seen = (change: Change) => { const one = room.settings!.find(({ id }) => id === change.id); return one?.spends ? { until: one.until, then: one.then, ...change } : change; };
  const asks = async (what: { do?: string; changes?: Change[] } = {}) => { await at.pass(6000); told = (await hanna.asks('computers', what.changes ? { ...what, changes: what.changes.map(seen) } : what))!.said.settings as typeof told; return told; };
  await asks();
  const sent = () => room.heard.flatMap((one) => (typeof one === 'object' && 'set' in one ? [`${one.tries ? 'try ' : ''}${one.set.id}=${one.set.value}`] : []));
  const became = () => told?.report?.map(({ id, became, code }) => [id, became, code]);
  const holds = (id: string) => room.settings!.find((one) => one.id === id)!.value;
  return { at, room, asks, sent, became, holds, told: () => told };
}

test('the changes go out one after the other, in the order in which they were asked', async () => {
  const at = await desk();
  await at.asks({ do: 'set', changes: [DAY, MOST] });
  assert.deepEqual(at.sent(), ['rent.day=6', 'rent.most=1']);
  assert.deepEqual(at.became(), [['rent.day', 'set', null], ['rent.most', 'set', null]]);
  assert.deepEqual([at.holds('rent.day'), at.holds('rent.most')], [6, 1]);
});
test('a refusal stops the rest, and what was set stays', async () => {
  const at = await desk();
  at.room.refusesSet['rent.most'] = 'not-kept';
  await at.asks({ do: 'set', changes: [DAY, MOST, MONTH] });
  assert.deepEqual(at.sent(), ['rent.day=6', 'rent.most=1']);
  assert.deepEqual(at.became(), [['rent.day', 'set', null], ['rent.most', 'refused', 'not-kept'], ['rent.month', 'not-sent', null]]);
});
test('what somebody else changed since the page showed it is not written over', async () => {
  const at = await desk();
  await at.asks({ do: 'set', changes: [of('rent.month', 90, 50)] });
  assert.deepEqual([at.became(), at.holds('rent.month')], [[['rent.month', 'refused', 'changed-meanwhile']], 60]);
});
test('no order is taken that the desk cannot hold against the list: an id, a name or a value that is not in it', async () => {
  for (const change of [of('rent.nothing', 1, null), of('rent.most', 1, 2, 'Studio', 'computer'), of('rent.most', 101, 2), of('rent.most', 'many', 2), of('in_queue', false, true, 'Nowhere', 'computer')]) {
    const at = await desk();
    await at.asks({ do: 'set', changes: [DAY, change] });
    assert.deepEqual([at.sent(), at.became()?.map((one) => one.slice(1))], [[], [['refused', 'not-offered'], ['not-sent', null]]], JSON.stringify(change));
  }
});
test('an order is sent once: a lost answer is looked into by reading the list, and nothing is sent again', async () => {
  const done = await desk();
  done.room.refusesSet['rent.month'] = 'lost';
  await done.asks({ do: 'set', changes: [MONTH, MOST] });
  assert.deepEqual([done.sent(), done.told()?.report?.[0]?.stands], [['rent.month=90'], 90]);
  assert.equal(done.room.heard[done.room.heard.findIndex((one) => typeof one === 'object' && 'set' in one) + 1], 'settings');
  const deaf = await desk();
  deaf.room.deaf = true;
  await deaf.asks({ do: 'set', changes: [MONTH] });
  assert.deepEqual([deaf.became(), deaf.told()?.report?.[0]?.stands], [[['rent.month', 'lost', null]], 60]);
  deaf.room.deaf = false;
  for (let n = 0; n < 12; n += 1) await deaf.asks();
  assert.deepEqual([deaf.sent(), deaf.holds('rent.month')], [['rent.month=90'], 60]);
});
test('a try sets nothing', async () => {
  const at = await desk();
  at.room.tried = { costs_at_most: 90, ends_at: null };
  await at.asks({ do: 'try', changes: [MONTH] });
  assert.deepEqual([at.sent(), at.holds('rent.month'), at.told()?.tried?.length], [['try rent.month=90'], 60, 1]);
});
test('whoever may not steer is refused by Engine Room, and the page hears it', async () => {
  const at = await desk();
  at.room.refusesSet['rent.month'] = 'may-not-steer';
  await at.asks({ do: 'set', changes: [MONTH] });
  assert.deepEqual([at.became(), at.holds('rent.month')], [[['rent.month', 'refused', 'may-not-steer']], 60]);
});
test('where the person saw nothing set, the desk reads the list first and refuses what stands there now', async () => {
  const at = await desk();
  const before = at.room.heard.length;
  await at.asks({ do: 'set', changes: [of('rent.day', 6, null)] });
  assert.deepEqual([at.sent(), at.became()], [[], [['rent.day', 'refused', 'changed-meanwhile']]]);
  assert.ok(at.room.heard.slice(before).includes('settings'));
});
test('an end of what spends that the person did not see stops the whole order', async () => {
  const at = await desk();
  const day = at.room.settings!.find((one) => one.id === 'rent.day')!;
  for (const change of [{ until: '2027-01-08T17:00:00.000Z' }, { then: 5 }]) {
    Object.assign(day, { until: null, then: null }, change);
    await at.asks({ do: 'set', changes: [of('rent.most', 1, 2), { ...of('rent.day', 6, 8), until: null, then: null } as Change] });
    assert.deepEqual([at.sent(), at.became()], [[], [['rent.most', 'not-sent', null], ['rent.day', 'refused', 'changed-meanwhile']]], JSON.stringify(change));
  }
});
