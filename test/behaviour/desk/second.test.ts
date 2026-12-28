import assert from 'node:assert/strict';
import test from 'node:test';
import type { InventedComputer } from '../../../sim/things/computer.ts';
import { decision } from '../../../sim/worlds/agents-ask.ts';
import { LEAD, twoAreas } from '../../../sim/worlds/two-areas.ts';

const [SOON, MINUTE] = [20_000, 60_000];
const kindsOf = (on: InventedComputer) => on.got.map(({ kind, mark }) => [kind, mark]);

test('the desk makes a second letter only for an answer that was in doubt, and only once its computer knows the page again', async () => {
  const { at, studio, attic } = await twoAreas();
  const page = await at.browser('Hanna Wilk');
  const answers = async (item: number) => { await at.pass(SOON); await page.sight(true); await page.go(`${item}`); page.scrollToEnd(); await page.press('30 days'); await at.pass(SOON); };
  const first = (await studio.ask(decision(), { thread: LEAD }))!.item!;
  await answers(first);
  await at.pass(5 * MINUTE);
  studio.doubt = { why: 'page-differs', since: at.clock.now(), until: null };
  const second = (await studio.ask(decision({ short: 'Another' }), { thread: LEAD }))!.item!;
  await answers(second);
  await at.pass(5 * MINUTE);
  assert.deepEqual(kindsOf(studio), [['answer', `${first}/1`], ['answer', `${second}/1`]]);
  /** The key counts there, and that ends no doubt about the page. */
  await page.sight(true);
  assert.equal(page.state.given.log.find((one: { item: string }) => one.item === `${second}`).not_signed.why, 'page-differs');
  await page.sight(false);
  studio.doubt = null;
  await at.pass(2 * MINUTE);
  assert.deepEqual(kindsOf(studio).slice(2), [['clear', `${second}/2`]]);
  assert.deepEqual(kindsOf(attic), []);
});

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
