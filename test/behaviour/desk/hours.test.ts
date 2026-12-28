import assert from 'node:assert/strict';
import test from 'node:test';
import type { Browser, OpenHouse } from '../../../sim/house.ts';
import { hourOf } from '../../../src/page/draw/when.js';
import { answerText, deskText } from '../../../src/shared/both/signed.js';
import { answers, GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { answerTo, byFinger, hand, meIn, moment, removes, twoKeys, waiting } from '../../../sim/past-the-page.ts';
import { ring } from '../../../sim/things/key-window.ts';
import { consent, decision } from '../../../sim/worlds/agents-ask.ts';
import { ROW, ZONE } from '../../../sim/worlds/hanna-asks.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';

const [MINUTE, HOUR] = [60_000, 3_600_000];
const WRONG = 'The hour on your answer cannot be right, so the answer was not taken. Nothing was done with it.';
const OLDER = 'Another answer to this question bears a later hour, so this one was not taken. Nothing was done with it.';
const last = (page: Browser) => page.state.given.log.findLast(({ kind }: { kind: string }) => kind === 'answer');
/** Hands an answer in past the page, signed for a moment so many seconds from now. */
async function handsIn(at: OpenHouse, page: Browser, id: string, item: string, seconds: number, more: { pick?: number; question?: any; instead?: string } = {}) {
  const { pick = 1, question = waiting(page, item), instead = null } = more;
  const text = answerText({ ...meIn(page), desk: 'attic', area: 'Home', item, kind: question.kind, print: question.print, pick, agreed: null, words: null, files: [], at: moment(at, seconds) });
  return hand(page, { do: 'answer', id, about: null, instead, question, proof: { text, signed: await byFinger(at, page, text) } });
}
async function asked(question = decision()) {
  const at = await house([]);
  const its = await studioIn(at);
  const page = await at.browser('Hanna Wilk');
  const item = await its.asks(question);
  await page.sight(true);
  return { at, its, page, item };
}

test('the desk takes no answer that is older than its question, but for the minute that a page may lag, and says that the hour is wrong', async () => {
  const { at, page, item } = await asked();
  assert.equal((await handsIn(at, page, 'old', item, -90)).refused, 'wrong-hour');
  assert.equal(last(page), undefined);
  assert.equal((await handsIn(at, page, 'lags', item, -40)).refused, undefined);
});

test('a desk whose own clock was set back takes answers to what was asked before that', async () => {
  const { at, page, item } = await asked();
  at.clock.set(new Date(Date.parse(at.clock.now()) - HOUR).toISOString());
  assert.equal((await handsIn(at, page, 'now', item, 0)).refused, undefined);
});

test('the desk takes no answer that is older than its key', async () => {
  const at = await house(['returns']);
  const hanna = await at.browser('Hanna Wilk');
  await hanna.room('keys');
  await hanna.press('add-device');

  const tablet = await at.browser(null, 'tablet', { keys: ring('her tablet', 'none') });
  await tablet.press('add-device');
  await at.pass(SOON);
  const digits = tablet.state.door.digits as string;
  await hanna.press('type-digits');
  await hanna.write('digits', digits);
  await hanna.press('go-on');
  await at.pass(SOON);
  await tablet.sight(true);
  const by = tablet.memory.get('me') as { key: string };
  assert.ok(by.key, tablet.lines().join('\n'));
  assert.equal((await handsIn(at, tablet, 'old', ROW.returns, -5 * 60)).refused, 'wrong-hour');
  assert.equal((await handsIn(at, tablet, 'now', ROW.returns, 0)).refused, undefined);
});

/** The person answers once more on the same page. */
async function again(page: Browser, button: string) {
  await page.press('Answer again');
  if (!page.buttons().some(({ act }) => act === 'undo')) { page.scrollToEnd(); await page.press(button); }
}

for (const [name, wrong] of [['behind', -HOUR], ['ahead', HOUR]] as const) test(`#answer-wrong-hour: whoever answers without a network on a phone that is an hour ${name} reads why it was not taken, as soon as the desk is there`, async () => {
  const { page, item } = await asked();
  await page.go(item);
  page.scrollToEnd();
  await page.network(false);
  page.clockIs(wrong);
  await page.answer('Forty days, please.');
  await page.press('Send');
  await page.network(true);
  assert.ok(page.says(WRONG), page.lines().join('\n'));
});

/** By three minutes the desk still takes whatever the page asks, so only the hour in its replies says that the clock is wrong. */
for (const [name, question, button] of [['in a session', decision(), '30 days'], ['with a finger', consent(), 'Sign with your face and send']] as const) for (const [ahead, wrong] of [['an hour', HOUR], ['three minutes', 3 * MINUTE]] as const) test(`after a clock that was ${ahead} ahead the next answer is taken on the same page, ${name}`, async () => {
  const { at, its, page, item } = await asked(question);
  await page.go(item);
  page.scrollToEnd();
  /** The person presses before the page has heard the desk again. */
  page.clockIs(wrong);
  await page.pressNow(button);
  await again(page, button);
  await at.pass(GONE_OUT);
  assert.equal(its.thread.got.length, 1, page.lines().join('\n'));
});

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

test('the desk takes no answer in place of a later one, for the computer would call it overtaken', async () => {
  const { at, its, page, item } = await asked();
  await at.pass(5 * MINUTE);
  await page.sight(true);
  const question = waiting(page, item);
  await handsIn(at, page, 'first', item, 0);
  await at.pass(GONE_OUT);
  await page.sight(true);
  assert.equal(its.thread.got.length, 1);
  assert.equal((await handsIn(at, page, 'second', item, -120, { pick: 2, question, instead: 'first' })).refused, 'wrong-hour');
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

test('the desk takes nothing under a key that has ended, whatever hour it bears, also from another device of the same person', async () => {
  const { at, phone, laptop } = await twoKeys(await house(['returns']));
  const question = waiting(phone, ROW.returns);
  const gives = async (id: string, text: object) => hand(phone, { do: 'answer', id, about: null, instead: null, question, proof: { text, signed: await byFinger(at, laptop, text) } });
  const says = async (id: string, seconds: number) => { const text = deskText({ what: 'say', ...meIn(laptop), words: 'Hello.', files: [], at: moment(at, seconds) }); return hand(phone, { do: 'say', id, about: null, proof: { text, signed: await byFinger(at, laptop, text) } }); };
  const [before, after] = [answerTo(at, laptop, ROW.returns, { at: moment(at, -10) }), answerTo(at, laptop, ROW.returns, { at: moment(at, 30) })];
  await removes(at, phone, meIn(laptop).key);
  assert.deepEqual([await gives('a', before), await gives('b', after), await says('c', -10), await says('d', 30)].map(({ refused }) => refused), ['bad-signature', 'bad-signature', 'unknown-key', 'unknown-key']);
  await at.pass(GONE_OUT);
  assert.equal(at.projects['returns']!.answers.length, 0);
});

test('an answer under a new wording, or after one that was taken back, is dated after what the desk took before', async () => {
  for (const goes of ['taken back', 'worded anew'] as const) {
    const { at, its, page, item } = await asked();
    assert.equal((await handsIn(at, page, 'first', item, 50)).refused, undefined);
    if (goes === 'taken back') assert.deepEqual(await hand(page, { do: 'take-back', id: 'first' }), { done: null });
    else {
      await at.pass(GONE_OUT);
      its.studio.lays('question.json', { ...decision({ text: 'How many days?' }), project: undefined, agree: undefined, steps: undefined, files: undefined });
      const came = await its.types('change', item, 'question.json');
      assert.equal(came.code, 0, came.says);
    }
    await at.pass(1000);
    await page.sight(true);
    const early = await handsIn(at, page, 'second', item, 0);
    assert.equal(early.refused, 'wrong-hour', goes);
    assert.ok(Date.parse(early.after) > Date.parse(at.clock.now()), goes);
    assert.equal((await handsIn(at, page, 'third', item, (Date.parse(early.after) - Date.parse(at.clock.now())) / 1000 + 1)).refused, undefined, goes);
  }
});

test('a page whose answer lies before another one dates the next after it, so the second attempt goes in', async () => {
  const { at, its, page, item } = await asked();
  assert.equal((await handsIn(at, page, 'elsewhere', item, 55)).refused, undefined);
  await hand(page, { do: 'take-back', id: 'elsewhere' });
  await page.sight(true);
  await page.go(item);
  page.scrollToEnd();
  await page.press('30 days');
  assert.ok(page.says(OLDER), page.lines().join('\n'));
  await again(page, '30 days');
  await at.pass(GONE_OUT);
  assert.equal(its.thread.got.length, 1, page.lines().join('\n'));
});

test('an answer without a network that is older than one taken back elsewhere is not said to have a wrong hour, and goes in the second time', async () => {
  const { at, its, page, item } = await asked();
  await page.go(item);
  page.scrollToEnd();
  await page.network(false);
  await page.answer('Forty days, please.');
  await page.press('Send');
  await at.pass(5 * MINUTE);
  const other = await at.browser('Hanna Wilk');
  assert.equal((await handsIn(at, other, 'elsewhere', item, 0)).refused, undefined);
  await hand(other, { do: 'take-back', id: 'elsewhere' });
  await page.network(true);
  assert.ok(page.says(OLDER), page.lines().join('\n'));
  await again(page, 'Send');
  await at.pass(GONE_OUT);
  assert.equal(its.thread.got.length, 1, page.lines().join('\n'));
});

test('a phone that is behind reads of its hour, and not of an earlier answer to the wording before', async () => {
  const { at, its, page, item } = await asked();
  assert.equal((await handsIn(at, page, 'before', item, 0)).refused, undefined);
  await at.pass(10 * MINUTE);
  its.studio.lays('question.json', { ...decision({ text: 'How many days?' }), project: undefined, agree: undefined, steps: undefined, files: undefined });
  const came = await its.types('change', item, 'question.json');
  assert.equal(came.code, 0, came.says);
  await page.sight(true);
  await page.go(item);
  page.scrollToEnd();
  await page.network(false);
  page.clockIs(-5 * MINUTE);
  await page.answer('Forty days, please.');
  await page.press('Send');
  await page.network(true);
  assert.ok(page.says(WRONG) && !page.says(OLDER), page.lines().join('\n'));
});

test('after a clock of the desk that was ahead the page says from when an answer is taken again, and then it is', async () => {
  const { at, its, page, item } = await asked();
  const right = Date.parse(at.clock.now());
  at.clock.set(new Date(right + HOUR).toISOString());
  await page.sight(true);
  assert.equal((await handsIn(at, page, 'ahead', item, 0)).refused, undefined);
  await hand(page, { do: 'take-back', id: 'ahead' });
  at.clock.set(new Date(right).toISOString());
  await page.sight(true);
  await page.go(item);
  page.scrollToEnd();
  await page.press('30 days');
  const from = page.lines().join('\n').match(/you can answer again only from (\d+):(\d+) on\./);
  assert.ok(from, page.lines().join('\n'));
  await again(page, '30 days');
  assert.ok(page.says(from[0]), 'too early it hears the same once more');
  const opens = Math.ceil((right + HOUR) / MINUTE) * MINUTE;
  assert.equal(`${from[1]}:${from[2]}`, hourOf(new Date(opens).toISOString(), { zone: ZONE }), 'the minute that it names');
  at.clock.set(new Date(opens).toISOString());
  await page.sight(true);
  assert.equal(page.lines().join('\n').includes(from[0]), false, 'the hour has come, so nothing more is said of it');
  await again(page, '30 days');
  await at.pass(GONE_OUT);
  assert.equal(its.thread.got.length, 1, page.lines().join('\n'));
});

test('words to the coordinator are held against the hour of the key as an answer is, and a desk whose clock was set back takes them', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk');
  const says = async (id: string) => { const text = deskText({ what: 'say', ...meIn(page), words: 'Hello.', files: [], at: moment(at) }); return hand(page, { do: 'say', id, about: null, proof: { text, signed: await byFinger(at, page, text) } }); };
  assert.deepEqual(await says('now'), { done: null });
  at.clock.set(new Date(Date.parse(at.clock.now()) - 400 * 24 * HOUR).toISOString());
  assert.deepEqual(await says('back'), { done: null });
});
