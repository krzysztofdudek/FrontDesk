import assert from 'node:assert/strict';
import test from 'node:test';
import type { Letter } from '../../../src/questions/offers.ts';
import { answers, GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { consent, decision } from '../../../sim/worlds/agents-ask.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';

const [MINUTE, HOUR] = [60_000, 3_600_000];
/** Only a chat can say it, for a page that was changed may still be the one that they see. */
const hour = (moment: string) => `${moment.slice(0, 16).replace('T', ' ')} UTC`;
const FORGETS = (page: string, until: string) => `First tell them in the chat, not on the page: close Front Desk on every device and have the browser forget what it keeps of ${page}. Their passkey stays. Once after ${hour(until)} is enough, also when another agent told them. Then ask.`;
const FINGER = 'Agree and send';
/** Longer than the time after which a carrier comes again that was in trouble. */
const COMES = MINUTE;
/** An agent has asked this. `lies` says what the computer Studio knows of the page. */
async function asked(question = consent()) {
  const at = await house([]);
  const its = await studioIn(at);
  const page = await at.browser('Hanna Wilk');
  const lies = (one: { checked?: string | null; differed?: { since: string; until: string | null; silent?: boolean }[] }) => {
    its.studio.disk.files.set('~/.config/front-desk/doubts.json', JSON.stringify({ form: 1, pages: [{ page: at.own.page, checked: at.clock.now(), ...one, differed: (one.differed ?? []).map((times) => ({ print: `1:${'0'.repeat(64)}`, ...times })) }] }));
  };
  lies({});
  const item = await its.asks(question);
  const hands = async (what: object) => (await page.asks('hand-in', what))!.said;
  return { ...its, page, item, lies, hands, now: at.clock.now, use: () => its.types('use', item, '--for', 'the mail to three carriers', '--text', 'mail.txt') };
}
/** Hanna answers, and Studio does not know the page on which she did. */
async function inDoubt(question = consent(), button = FINGER, words: string | null = null) {
  const its = await asked(question);
  await answers(its.at, its.page, its.item, button, words);
  const since = its.now();
  its.lies({ differed: [{ since, until: null }] });
  await its.at.pass(GONE_OUT);
  assert.equal(its.thread.got.length, 1);
  assert.match(its.thread.got[0]!, /\] Look first\..*Not signed\./s);
  return { ...its, since };
}

test('whoever asked hears once that a question was put off, and until when', async () => {
  const { at, page, thread, item, hands, now, studio } = await asked(decision());
  const until = new Date(Date.parse(now()) + 10 * MINUTE).toISOString();
  assert.deepEqual(await hands({ do: 'put-off', item, until }), { done: null });
  assert.deepEqual(await hands({ do: 'put-off', item, until }), { done: null });
  await at.pass(SOON);
  assert.deepEqual(thread.got, [`[front-desk ${item}/1] Wait. Question ${item} was put off until ${until.slice(0, 16).replace('T', ' ')} UTC. Do not ask again, and go on with the rest.`]);
  assert.deepEqual([...at.own.computers.values()].flatMap(({ got }) => got), []);
  await at.own.start();
  await studio.carries();
  await at.pass(12 * MINUTE);
  assert.equal(thread.got.length, 1);
  await hands({ do: 'put-off', item, until: 'computer' });
  await at.pass(COMES);
  assert.match(thread.got[1]!, /141\/2\] Wait\. Question 141 was put off until they sit at a computer\. Do not ask again/);
  await hands({ do: 'bring-back', item });
  await answers(at, page, item, '30 days');
  await at.pass(GONE_OUT);
  assert.match(thread.got[2]!, /^\[front-desk 141\/3\] Act on it\./);
});

test('nobody is told of a question that was brought back before the letter went', async () => {
  const { at, thread, item, hands, now } = await asked(decision());
  const until = new Date(Date.parse(now()) + 5 * MINUTE).toISOString();
  thread.asks = true;
  await hands({ do: 'put-off', item, until });
  await at.pass(SOON);
  await hands({ do: 'bring-back', item });
  await hands({ do: 'put-off', item, until });
  await at.pass(6 * MINUTE);
  thread.asks = false;
  await at.pass(COMES);
  assert.deepEqual(thread.got, []);
});
