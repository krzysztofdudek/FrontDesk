import assert from 'node:assert/strict';
import test from 'node:test';
import { answers, GONE_OUT, studioIn } from '../../../sim/studio.ts';
import { decision } from '../../../sim/worlds/agents-ask.ts';
import { COORDINATOR, twoAreas } from '../../../sim/worlds/two-areas.ts';

test('another program gets every answer as the desk has it, with no signature, no judgement of this computer and no keys', async () => {
  const { at } = await twoAreas({ answers: ['Attic'] });
  const its = await studioIn(at, { called: 'Attic', wants: { coordinator: COORDINATOR.title } });
  const page = await at.browser('Hanna Wilk');
  const item = await its.asks(decision());
  await answers(at, page, item, '30 days');
  await at.pass(GONE_OUT);
  const before = new Map(its.studio.disk.files);
  const { code, says } = await its.types('answers', '--since', '2020-01-01T00:00Z', '--json');
  assert.equal(code, 0, says);
  const given = JSON.parse(says);
  assert.deepEqual([Object.keys(given), given.form, given.keys, given.more], [['form', 'answers', 'keys', 'more'], 1, null, false]);
  assert.deepEqual(given.answers.map((one: { mark: string; here: unknown; proof: { text: { key: string }; signed: unknown } }) => [one.mark, one.here, one.proof.text.key, one.proof.signed]), [[`${item}/1`, null, 'none', null]]);
  assert.deepEqual(its.studio.disk.files, before, 'the command writes nothing down');
});

test('words to the coordinator name their area, and an answer goes on naming it in its question', async () => {
  const { at } = await twoAreas({ answers: ['Attic'] });
  const its = await studioIn(at, { called: 'Attic', wants: { coordinator: COORDINATOR.title } });
  const page = await at.browser('Hanna Wilk', 'computer');
  const item = await its.asks(decision());
  await answers(at, page, item, '30 days');
  await page.write('say', 'What went out?');
  await page.press(page.buttons().find((one) => one.act === 'send' && one.value === 'say')!);
  await at.pass(GONE_OUT);
  const given = JSON.parse((await its.types('answers', '--since', '2020-01-01T00:00Z', '--json')).says);
  assert.deepEqual(given.answers.map((one: { to?: object; question: { area: string } | null }) => [one.question?.area ?? null, one.to ?? null]), [[null, { id: null, title: COORDINATOR.title, area: 'Home' }], ['Home', null]], 'in the order in which they came');
  assert.equal(given.form, 1);
});
