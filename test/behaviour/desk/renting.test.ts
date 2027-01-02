import assert from 'node:assert/strict';
import test from 'node:test';
import type { InventedRoom } from '../../../sim/things/engine-room.ts';
import { computers } from '../../../sim/worlds/hanna-computers.ts';
import { HERE, house } from '../../../sim/worlds/hanna-house.ts';

const SAW = { size: 2, day: 800, month: 6000 };
const BOTH = { do: 'rent-set', size: 1, money: { day: 600, month: 6000 }, saw: SAW };
/** The desk with an Engine Room that has two rented computers, at most two, at $8 a day and $60 a month. */
async function desk(change: Record<string, unknown> = {}) {
  const written = computers();
  Object.assign(written.rented as object, { wanted: 2, computers: 2, ...change });
  const at = await house([], [], { ...HERE, engineRoom: written });
  const [room, hanna] = [at.own.engineRoom as InventedRoom, await at.browser('Hanna Wilk')];
  /** This page is gone, so that its device asks nothing by itself. */
  hanna.close();
  let orders: { became: string; code: string | null }[] = [];
  const asks = async (what: object = {}) => { orders = (await hanna.asks('computers', what))!.said.orders; };
  await asks();
  const acts = () => room.heard.filter((one) => one !== 'ask');
  const order = async (act: object) => { await at.pass(6000); await asks(act); };
  const said = () => orders.map(({ became, code }) => [became, code]);
  /** The next round of a page that is open. */
  const later = async () => { await at.pass(6000); await asks(); };
  return { room, order, acts, said, later, rented: () => room.written.rented! };
}

test('only what changed is sent, the money first and with both sums, and what is done is gone', async () => {
  const at = await desk();
  await at.order(BOTH);
  assert.deepEqual(at.acts(), [{ do: 'rent-limit', day: 600, month: 6000 }, { do: 'rent-size', size: 1 }]);
  assert.deepEqual([at.rented()['limit_day'], at.rented()['wanted'], at.said()], [6, 1, []]);
  await at.order({ do: 'rent-set', size: 3, saw: { ...SAW, size: 1, day: 600 } });
  assert.deepEqual(at.acts().slice(2), [{ do: 'rent-size', size: 3 }]);
});
test('a sum that somebody else changed since the card showed it is not written over, whichever of the two the person changed', async () => {
  for (const change of [{ limit_month: 80 }, { limit_day: 9 }, { wanted: 5 }]) {
    const at = await desk();
    Object.assign(at.rented(), change);
    await at.order(BOTH);
    assert.deepEqual([at.acts(), at.said()], [[], [['turned-down', 'changed-meanwhile']]], JSON.stringify(change));
  }
});
test('money is never sent a second time by itself: a lost answer is looked into, and what does not hold ends there', async () => {
  const raise = { do: 'rent-set', size: 3, money: { day: 800, month: 9000 }, saw: SAW };
  /** Done, and only the answer was lost. */
  const done = await desk({ wanted: 3 });
  done.room.loses = 1;
  await done.order({ ...raise, size: undefined, saw: { ...SAW, size: 3 } });
  assert.deepEqual([done.acts().length, done.said()], [1, []]);
  /** The money is done and the number was never sent. */
  const part = await desk();
  part.room.loses = 1;
  await part.order(raise);
  for (let n = 0; n < 12; n += 1) await part.later();
  assert.deepEqual([part.acts(), part.said()], [[{ do: 'rent-limit', day: 800, month: 9000 }], [['turned-down', 'cannot-tell']]]);
  const deaf = await desk();
  deaf.room.deaf = true;
  await deaf.order(raise);
  assert.deepEqual(deaf.said(), [['turned-down', 'cannot-tell']]);
  for (let n = 0; n < 12; n += 1) await deaf.later();
  assert.equal(deaf.acts().length, 1);
});
test('money that went out and then met a minute of silence ends as nobody can tell, and not as nothing more to happen', async () => {
  const at = await desk();
  /** Silent from the first act on. */
  Object.defineProperty(at.room, 'silent', { get: () => at.acts().length > 0, configurable: true });
  await at.order(BOTH);
  assert.deepEqual(at.said(), [['nobody-knows', null]]);
  for (let n = 0; n < 12; n += 1) await at.later();
  assert.deepEqual([at.acts().length, at.said()], [1, [['turned-down', 'cannot-tell']]]);
});
test('a new number alone is sent once more, and what somebody changed after that is not said to have been left unsent', async () => {
  const fewer = { do: 'rent-set', size: 1, saw: SAW };
  const deaf = await desk();
  deaf.room.deaf = true;
  await deaf.order(fewer);
  await deaf.later();
  for (let n = 0; n < 12; n += 1) await deaf.later();
  assert.equal(deaf.acts().length, 2);
  const changed = await desk();
  changed.room.deaf = true;
  await changed.order(fewer);
  changed.rented()['wanted'] = 5;
  changed.room.deaf = false;
  await changed.later();
  assert.deepEqual([changed.acts().length, changed.said()], [1, [['turned-down', 'changed-since']]]);
});
test('when the money went through and the number was refused, the money holds and the refusal is kept', async () => {
  const at = await desk();
  at.room.refusesSize = 'the order could not be kept';
  await at.order(BOTH);
  assert.deepEqual([at.rented()['limit_day'], at.rented()['wanted'], at.said()], [6, 2, [['turned-down', 'the order could not be kept']]]);
});
test('nothing is sent for whoever may not steer, and no number to an Engine Room that says none', async () => {
  for (const [change, steers, code] of [[{}, false, 'may-not-steer'], [{ wanted: undefined }, true, 'not-offered']] as const) {
    const at = await desk(change);
    at.room.written.may_steer = steers;
    await at.later();
    await at.order(BOTH);
    assert.deepEqual([at.acts(), at.said()], [[], [['turned-down', code]]], code);
  }
});
