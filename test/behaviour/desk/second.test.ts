import assert from 'node:assert/strict';
import test from 'node:test';
import type { InventedComputer } from '../../../sim/things/computer.ts';
import { decision } from '../../../sim/worlds/agents-ask.ts';
import { LEAD, twoAreas } from '../../../sim/worlds/two-areas.ts';

const [SOON, MINUTE] = [20_000, 60_000];
const kindsOf = (on: InventedComputer) => on.got.map(({ kind, mark }) => [kind, mark]);

test('that a question was put off goes to the computer that asked alone, and waits for it', async () => {
  const { at, studio, attic, mill } = await twoAreas();
  const { item } = (await studio.ask(decision(), { thread: LEAD }))!;
  const page = await at.browser('Hanna Wilk');
  studio.silent = true;
  assert.deepEqual((await page.asks('hand-in', { do: 'put-off', item: `${item}`, until: 'computer' }))!.said, { done: null });
  await at.pass(5 * MINUTE);
  const lettersOf = async (on: InventedComputer) => (await on.call('round', { counts: [], doubt: null, working: null }))!['letters'];
  assert.deepEqual([kindsOf(studio), await lettersOf(attic), await lettersOf(mill)], [[], [], []]);
  studio.silent = false;
  await at.pass(2 * MINUTE);
  assert.deepEqual(kindsOf(studio), [['later', `${item}/1`]]);
});
