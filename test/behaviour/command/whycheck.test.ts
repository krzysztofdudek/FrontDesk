import assert from 'node:assert/strict';
import test from 'node:test';
import { byFinger, hand, meIn, moment, waiting } from '../../../sim/past-the-page.ts';
import { GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { decision } from '../../../sim/worlds/agents-ask.ts';
import { COORDINATOR, twoAreas } from '../../../sim/worlds/two-areas.ts';
import { answerText } from '../../../src/shared/both/signed.js';

const PRODUCT = 'whycheck/returns-portal:';
const FIRST = `${PRODUCT} time for a return: Does the day of the purchase count?`;
const SECOND = `${PRODUCT} last day on the form: Which day does the form print?`;
const NEVER = '1099';
const choices = (...all: string[]) => all.map((choice) => ({ choice, leads: 'The form says so.', recommended: null, preview: [] }));

/** Studio asks and Attic, where the coordinator works, belongs to the same area. Mill belongs to another one. */
async function three() {
  const { at } = await twoAreas(undefined, undefined, ['Home', 'Halden']);
  const studio = await studioIn(at);
  const attic = await studioIn(at, { called: 'Attic', title: COORDINATOR.title, wants: { coordinator: COORDINATOR.title } });
  const mill = await studioIn(at, { called: 'Mill', area: 'Halden' });
  const page = await at.browser('Hanna Wilk');
  let given = 0;
  return {
    at, studio, attic, mill,
    /** Hanna answers with a finger. `instead`: in the place of what she said before. */
    async says(item: string, { pick = null as number | null, words = null as string | null, instead = null as string | null }) {
      const { now: _, ...question } = instead === null ? waiting(page, item) : page.state.given.log.find((one: { id: string }) => one.id === instead).question;
      const id = `answer ${given += 1}`;
      const text = answerText({ ...meIn(page), desk: 'attic', area: 'Home', item, kind: 'decision', print: question.print, pick, agreed: null, words, files: [], at: moment(at) });
      const { refused } = await hand(page, { do: 'answer', id, about: null, instead, question, proof: { text, signed: await byFinger(at, page, text) } });
      assert.equal(refused, undefined);
      await at.pass(GONE_OUT);
      return id;
    },
  };
}

test('an answer about a sentence of a product is found and read on another computer of the area, also when the thread that asked has ended, and in no other area', async () => {
  const { at, studio, attic, mill, says } = await three();
  const item = await studio.asks(decision({ short: 'The first of the 30 days', text: 'Does the day of the purchase count?', details: `${FIRST}\nToday the code counts it.`, options: choices('On the day after the purchase', 'On the day of the purchase') }));
  assert.match((await attic.types('find', PRODUCT)).says, new RegExp(`^${item} .*Returns portal: The first of the 30 days {2}\\(no answer\\)\\n`));
  await at.pass(SOON);
  const first = await says(item, { pick: 2 });
  studio.thread.isOpen = false;
  await says(item, { pick: 1, words: 'say so on the form too', instead: first });
  const told = studio.thread.got.length;

  assert.match((await attic.types('find', PRODUCT)).says, new RegExp(`^${item} .*The first of the 30 days\\n {5}${item}/2 {2}On the day after the purchase \\| say so on the form too\\nThis only finds`));
  const { code, says: shown } = await attic.types('show', item);
  assert.equal(code, 0);
  assert.ok(shown.startsWith(`Question ${item}, Returns portal: Does the day of the purchase count?\nTechnical details:\n  ${FIRST}\n  Today the code counts it.\nAnswer ${item}/2, Hanna Wilk, `), shown);
  for (const part of ['They chose: A, On the day after the purchase, with a condition in their words', '  say so on the form too', 'The signature is that of Hanna Wilk, with a finger, checked on this computer.', `Before that: ${item}/1 gave way to a later one.`]) assert.ok(shown.includes(part), `${part} is not in ${shown}`);
  assert.equal(studio.thread.got.length, told, 'the thread that asked has ended, so its letter waits');

  studio.thread.isOpen = true;
  const second = await studio.asks(decision({ short: 'The last day on the form', text: 'Which day does the form print?', details: SECOND, options: choices('The last one that counts', 'The one after it') }));
  assert.equal((await attic.types('close', second, '--cites', item)).code, 0);
  const closed = await attic.types('show', second);
  assert.equal(closed.code, 1);
  assert.ok(closed.says.includes(`\nTechnical details:\n  ${SECOND}\n`) && closed.says.includes(`\nThat answer, with its signature: front-desk show ${item}\n`), closed.says);
  assert.match((await attic.types('find', PRODUCT)).says, new RegExp(`^${second} .*\\(no answer\\)\\n${item} `));

  const third = await studio.asks(decision({ short: 'The hour of the last day', details: `${PRODUCT} hour of the last day: Until when does it count?` }));
  await at.pass(SOON);
  await says(third, { words: 'Until midnight, please.' });
  assert.match((await attic.types('find', PRODUCT)).says, new RegExp(`^${third} .*\\n {5}${third}/1 {2}Until midnight, please\\.\\n${second} `));
  const wrote = await attic.types('show', third);
  assert.deepEqual([wrote.code, wrote.says.includes('They chose none of the answers and wrote instead.\nTheir words:\n  Until midnight, please.\n')], [0, true], wrote.says);

  for (const one of [item, second, third]) {
    const [its, never] = [await mill.types('show', one), await mill.types('show', NEVER)];
    assert.deepEqual([its.code, its.says.replaceAll(one, NEVER)], [never.code, never.says]);
  }
  assert.deepEqual(await mill.types('find', PRODUCT), await mill.types('find', 'whycheck/never-was:'));
  assert.deepEqual(at.own.failed, []);
});
