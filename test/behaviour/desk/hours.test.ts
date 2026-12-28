import assert from 'node:assert/strict';
import test from 'node:test';
import type { Browser, OpenHouse } from '../../../sim/house.ts';
import { answerText } from '../../../src/shared/both/text.js';
import { answers, GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { hand, meIn, moment, unsigned, waiting } from '../../../sim/past-the-page.ts';
import { consent, decision } from '../../../sim/worlds/agents-ask.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';

const [MINUTE, HOUR] = [60_000, 3_600_000];
const last = (page: Browser) => page.state.given.log.findLast(({ kind }: { kind: string }) => kind === 'answer');
/** Hands an answer in past the page, as an open page of 0.1.8 does, dated so many seconds from now. */
async function handsIn(at: OpenHouse, page: Browser, id: string, item: string, seconds: number, more: { pick?: number; question?: any; instead?: string } = {}) {
  const { pick = 1, question = waiting(page, item), instead = null } = more;
  const text = answerText({ ...meIn(page), desk: 'attic', area: 'Home', item, kind: question.kind, print: question.print, pick, agreed: null, words: null, files: [], at: moment(at, seconds) });
  return hand(page, { do: 'answer', id, about: null, instead, question, proof: { text, signed: unsigned() } });
}
async function asked(question = decision()) {
  const at = await house([]);
  const its = await studioIn(at);
  const page = await at.browser('Hanna Wilk');
  const item = await its.asks(question);
  await page.sight(true);
  return { at, its, page, item };
}

test('a desk whose own clock was set back takes answers to what was asked before that', async () => {
  const { at, page, item } = await asked();
  at.clock.set(new Date(Date.parse(at.clock.now()) - HOUR).toISOString());
  assert.equal((await handsIn(at, page, 'now', item, 0)).refused, undefined);
});

/** The person answers once more on the same page. */
async function again(page: Browser, button: string) {
  await page.press('Answer again');
  if (!page.buttons().some(({ act }) => act === 'undo')) { page.scrollToEnd(); await page.press(button); }
}

test('a question can be answered after the clock of the phone went back while somebody read it', async () => {
  const { at, page, item } = await asked();
  await page.go(item);
  page.scrollToEnd();
  page.clockIs(-HOUR);
  /** What came last on the page is the news of the network, and a touch counts half a second after it. */
  await at.pass(2000);
  await page.press('30 days');
  assert.notEqual(last(page), undefined, 'no button of the question does anything');
});

test('a computer whose clock is some minutes behind the desk takes what the desk has taken', async () => {
  const at = await house(['returns']);
  const its = await studioIn(at, { late: 3 * MINUTE });
  const page = await at.browser('Hanna Wilk');
  const item = await its.asks(decision());
  await answers(at, page, item, '30 days');
  await at.pass(GONE_OUT);
  assert.equal(its.thread.got.length, 1);
  assert.doesNotMatch(its.thread.got[0]!, /NOT to be taken/);
});

test('words to the coordinator are taken by a desk whose clock was set back', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk');
  const says = (id: string) => hand(page, { do: 'say', id, words: 'Hello.', files: [] });
  assert.deepEqual(await says('now'), { done: null });
  at.clock.set(new Date(Date.parse(at.clock.now()) - 400 * 24 * HOUR).toISOString());
  assert.deepEqual(await says('back'), { done: null });
});
