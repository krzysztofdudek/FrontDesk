import assert from 'node:assert/strict';
import test from 'node:test';
import { type Browser } from '../../../sim/house.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import { answers, answerTo, unsigned, hand, meIn, moment, waiting } from '../../../sim/past-the-page.ts';
import { ROW } from '../../../sim/worlds/hanna-asks.ts';
import { printOf } from '../../../src/questions/offers.ts';
import { deskText } from '../../../sim/things/old-texts.ts';

const [SOON, MINUTE] = [2_000, 60_000];
const answerIn = (page: Browser) => page.state.given.log.findLast(({ kind }: { kind: string }) => kind === 'answer');

test('an answer that is taken back in the second in which it would go out, on a slow disk, is gone, and nothing is said of it', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk');
  assert.deepEqual(await answers(at, page, 'one', answerTo(at, page, ROW.returns)), { done: null });
  /** The page asks nothing in the second in which the ten seconds end, and the disk is slow in it. */
  await at.pass(9_500);
  await page.sight(false);
  const { change } = at.disk;
  const [reached, go] = [Promise.withResolvers<void>(), Promise.withResolvers<void>()];
  at.disk.change = async (...what) => { at.disk.change = change; reached.resolve(); await go.promise; return change(...what); };
  const back = hand(page, { do: 'take-back', id: 'one' });
  await reached.promise;
  const passed = at.pass(2000);
  for (let step = 0; step < 300; step += 1) await null;
  go.resolve();
  await passed;
  assert.deepEqual(await back, { done: null });
  await page.sight(true);
  assert.deepEqual([answerIn(page), at.projects['returns']!.answers], [undefined, []]);
});

test('an answer that is taken back while the one before it is written into its thread stays here, and one that was on its way hears that it was too late', async () => {
  const at = await house(['returns', 'money']);
  const page = await at.browser('Hanna Wilk');
  const { computer } = at.projects['returns']!;
  for (const item of [ROW.returns, ROW.money]) assert.deepEqual(await answers(at, page, item, answerTo(at, page, item), item), { done: null });
  await page.sight(false);
  const { call } = computer;
  let begun = 0;
  /** Both come in the same round. When the first one has begun, the person takes back the second, and then the first. */
  computer.call = async (what, more, id) => {
    const came = await call(what, more, id);
    if (what === 'letter' && (more as unknown as { became: string }).became === 'begun' && (begun += 1) === 1) for (const one of [ROW.money, ROW.returns]) assert.deepEqual(await hand(page, { do: 'take-back', id: one }), { done: null });
    return came;
  };
  await at.pass(MINUTE);
  await page.sight(true);
  assert.deepEqual([computer.answers().map(({ mark }) => mark), begun], [['121/1'], 2]);
  const [{ state, said }, ...more] = page.state.given.log.filter(({ kind }: { kind: string }) => kind === 'answer');
  assert.deepEqual([state, said.too_late, more], ['arrived', true, []]);
});

test('an answer takes the place only of one to the same wording of the same question', async () => {
  const at = await house(['returns', 'label']);
  const page = await at.browser('Hanna Wilk');
  const first = waiting(page, ROW.returns);
  assert.deepEqual(await answers(at, page, 'one', answerTo(at, page, ROW.returns)), { done: null });
  await at.pass(14_000);
  await at.projects['returns']!.changes(ROW.returns, (shown) => { shown.text = 'How many weeks can a customer send things back?'; });
  await at.pass(2 * SOON);
  const question = waiting(page, ROW.returns);
  assert.notEqual(question.print, first.print);
  const instead = async (id: string, item: string) => { const text = answerTo(at, page, item); return hand(page, { do: 'answer', id, about: null, instead: 'one', question: waiting(page, item), proof: { text, signed: unsigned() } }); };
  assert.deepEqual([await instead('two', ROW.returns), await instead('three', ROW.label)], [{ done: null }, { done: null }]);
  await at.pass(14_000);
  const codeOf = (name: string) => page.state.given.log.find(({ id }: { id: string }) => id === name).code;
  assert.deepEqual([at.projects['returns']!.answers.length, codeOf('two'), codeOf('three'), codeOf('one')], [1, 'changed', 'changed', null]);
});

test('an answer with a name that is too long is not taken, for names stay when the answer has left', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk');
  for (const [length, said] of [[501, { refused: 'bad-call' }], [500, { done: null }]] as const) {
    const item = '1'.repeat(length);
    const long = { ...waiting(page, ROW.returns), item };
    const question = { ...long, print: printOf(long) };
    const text = answerTo(at, page, ROW.returns, { item, print: question.print });
    assert.deepEqual(await hand(page, { do: 'answer', id: `of ${length}`, about: null, instead: null, question, proof: { text, signed: unsigned() } }), said);
  }
});

test('an answer whose question carries a field that no page adds is not taken', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk');
  const question = { ...waiting(page, ROW.returns), more: 'of somebody' };
  const text = answerTo(at, page, ROW.returns);
  assert.deepEqual(await hand(page, { do: 'answer', id: 'one', about: null, instead: null, question, proof: { text, signed: unsigned() } }), { refused: 'bad-call' });
});
