import assert from 'node:assert/strict';
import test from 'node:test';
import { request, type Browser, type OpenHouse } from '../../../sim/house.ts';
import type { Program } from '../../../sim/command.ts';
import { answers, GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import type { Item } from '../../../sim/things/given.ts';
import { consent } from '../../../sim/worlds/agents-ask.ts';
import { ASKS } from '../../../sim/worlds/hanna-asks.ts';
import { house, PAGE } from '../../../sim/worlds/hanna-house.ts';
import * as last from '../../saved/programs/0.1.19.mjs';

const MINUTE = 60_000;
const SAID = 'You are right, it is settled. You have nothing to do.';
const SWITCH = 'Notifications on this device';
const NOTHING_MORE = 'Nothing more to say';

const waitsIn = async (at: OpenHouse) => {
  const came = await at.ask(`${PAGE}/waiting`, { method: 'POST', headers: { origin: PAGE, 'content-type': 'application/json' }, body: new TextEncoder().encode(JSON.stringify({ form: 1, known: null })) });
  return (JSON.parse(new TextDecoder().decode(came!.bytes)) as { waits: { item: number }[] }).waits.map(({ item }) => `${item}`);
};
const shownIn = (page: Browser) => (page.state.given.waits as Item[]).map(({ item }) => item);
const runs = async (at: OpenHouse, program?: unknown) => { at.own.runs(program as never, program === last.desk); await at.own.start(); };
const desks = async (at: OpenHouse) => ((await (await at.ask(`${PAGE}/look`, await request('look', {}, at.clock.now())))!.bytes) as Uint8Array);
const looks = async (at: OpenHouse) => JSON.parse(new TextDecoder().decode(await desks(at))).look as { waits: Item[] };

/** A question that a phone was called for, answered in words that have reached its thread, with every page closed. */
async function answered(more: { words?: string | null; asks?: ReturnType<typeof consent>; button?: string } = {}) {
  const at = await house([]);
  const its = await studioIn(at);
  const phone = await at.browser('Hanna Wilk', 'phone');
  await phone.room('more');
  await phone.press(SWITCH);
  phone.close();
  const item = await its.asks(more.asks ?? ASKS.returns().shown as Parameters<typeof its.asks>[0]);
  await at.pass(3 * MINUTE);
  const page = await at.browser('Hanna Wilk', 'computer');
  await answers(at, page, item, more.button ?? 'send', more.words === undefined ? 'And what does the warehouse say?' : more.words);
  await at.pass(GONE_OUT + MINUTE);
  page.close();
  return { at, its, phone, item };
}

test('a reply for a number says whether the person has to answer again, and without that nothing is sent', async () => {
  const { at, its, item } = await answered();
  for (const words of [[], ['--settled', '--waits']]) {
    const came = await its.types('reply', item, SAID, ...words);
    assert.deepEqual([came.code, came.says], [2, 'Nothing was sent. Add --waits when they have to answer again, or --settled when nothing is left to answer.']);
  }
  const talk = await its.types('reply', 'W1', 'Done.', '--settled');
  assert.deepEqual([talk.code, talk.says], [2, 'Nothing was sent. Words from the page take neither --settled nor --waits.']);
  assert.ok(!(at.disk.files.get('desk/answers.jsonl') ?? '').includes('"replied"'));
});

test('#words-answered: a settled reply stays over, calls once, counts nowhere, and a touch on the call opens it without options or a field', async () => {
  const { at, its, phone, item } = await answered();
  const before = phone.calls.length;
  const came = await its.types('reply', item, SAID, '--settled');
  assert.deepEqual([came.code, came.says], [0, `Your words stand beside question ${item}, which stays over. Their devices are called.`]);
  await at.pass(3 * MINUTE);
  assert.deepEqual([phone.calls.length - before, phone.calls.at(-1)!.item, phone.calls.at(-1)!.waits], [1, item, 0]);
  assert.deepEqual(await waitsIn(at), []);
  assert.doesNotMatch((await its.types('list')).says, new RegExp(`^${item}  `, 'm'));
  const page = await at.browser('Hanna Wilk', 'phone');
  assert.deepEqual(shownIn(page), []);
  await page.event({ what: 'called', item, unheard: true });
  await at.pass(SOON);
  assert.deepEqual([page.state.open?.id, page.state.open?.end?.why], [item, 'over-by-them']);
  assert.ok(page.says(SAID) && page.says('says it is settled'), page.lines().join('\n'));
  assert.deepEqual(page.buttons().filter(({ act }) => ['pick', 'send', 'when'].includes(act ?? '')), []);
  await at.pass(60 * MINUTE);
  assert.equal(phone.calls.length - before, 1);
});

test('#words-answered: a reply that waits brings the question back, and "Nothing more to say" closes it as it was answered', async () => {
  const { at, its, item } = await answered();
  assert.equal((await its.types('reply', item, 'Which warehouse do you mean?', '--waits')).code, 0);
  await at.pass(SOON);
  assert.deepEqual(await waitsIn(at), [item]);
  const page = await at.browser('Hanna Wilk', 'computer');
  await page.go(item);
  const brought = its.thread.got.length;
  await page.press(NOTHING_MORE);
  await at.pass(3 * MINUTE);
  assert.deepEqual([await waitsIn(at), shownIn(page), its.thread.got.length - brought], [[], [], 1]);
  assert.match(its.thread.got.at(-1)!, new RegExp(`^\\[front-desk ${item}/2\\] Act on it\\. They have nothing more to say to question ${item}\\. Their answer ${item}/1 stands\\.`));
  assert.equal((await its.types('reply', item, 'One thing still.', '--waits')).code, 0);
  await at.pass(SOON);
  assert.deepEqual(await waitsIn(at), [item]);
});

test('closing a consent that was answered in words agrees to nothing, and nothing can be used', async () => {
  const { at, its, item } = await answered({ asks: consent(), words: 'Not before Monday.', button: 'Send' });
  await its.types('reply', item, 'Shall I send it on Monday?', '--waits');
  await at.pass(SOON);
  const page = await at.browser('Hanna Wilk', 'computer');
  await page.go(item);
  await page.press(NOTHING_MORE);
  await at.pass(3 * MINUTE);
  assert.match(its.thread.got.at(-1)!, /Nothing was agreed to\./);
  const used = await its.types('use', item, '--for', 'the mail', '--text', 'mail.txt');
  assert.equal(used.code, 1, used.says);
});

test('a desk of 0.1.19 reads what this one wrote: the question waits again there, and no letter takes a number twice', async () => {
  const { at, its, item } = await answered();
  await its.types('reply', item, 'Which warehouse do you mean?', '--waits');
  const page = await at.browser('Hanna Wilk', 'computer');
  await page.go(item);
  await page.press(NOTHING_MORE);
  await at.pass(3 * MINUTE);
  const brought = its.thread.got.length;
  await runs(at, last.desk);
  its.studio.runs(last as unknown as Program);
  await its.studio.carries();
  await at.pass(3 * MINUTE);
  assert.deepEqual([at.own.failed, its.thread.got.length, (await looks(at)).waits.map(({ item: one }) => one)], [[], brought, [item]]);
  await runs(at);
  its.studio.runs();
  await its.studio.carries();
  await at.pass(SOON);
  assert.deepEqual([at.own.failed, (await looks(at)).waits], [[], []]);
});

test('a computer of 0.1.19 sends neither word, so the question waits again, and its letter of the closing says that the answer counts', async () => {
  const { at, its, item } = await answered();
  its.studio.runs(last as unknown as Program);
  await its.studio.carries();
  await at.pass(SOON);
  assert.equal((await its.types('reply', item, SAID)).code, 0);
  await at.pass(SOON);
  assert.deepEqual(await waitsIn(at), [item]);
  const page = await at.browser('Hanna Wilk', 'computer');
  await page.go(item);
  await page.press(NOTHING_MORE);
  await at.pass(3 * MINUTE);
  assert.deepEqual(await waitsIn(at), []);
  assert.match(its.thread.got.at(-1)!, new RegExp(`^\\[front-desk ${item}/2\\] Look first\\. The answer ${item}/1 to question ${item} counts\\.`));
});

const marks = (got: readonly string[]) => got.map((one) => /^\[front-desk ([^\]]+)\]/.exec(one)![1]);

/** The question waits again, and it stands open on a computer that then sees nothing more of the desk. */
async function left(more: Parameters<typeof answered>[0] = {}) {
  const its = await answered(more);
  await its.its.types('reply', its.item, 'Which warehouse do you mean?', '--waits');
  await its.at.pass(SOON);
  const stale = await its.at.browser('Hanna Wilk', 'computer');
  await stale.go(its.item);
  await stale.sight(false);
  return { ...its, stale };
}

test('"Nothing more to say" after a later answer changes nothing, the page shows how the question ended, and no mark comes twice', async () => {
  const { at, its, phone, item, stale } = await left({ asks: consent(), words: 'Not before Monday.', button: 'Send' });
  const other = await at.browser('Hanna Wilk', 'phone');
  await answers(at, other, item, 'Do not send it');
  await at.pass(GONE_OUT + MINUTE);
  await stale.press(NOTHING_MORE);
  await stale.sight(true);
  await at.pass(3 * MINUTE);
  assert.deepEqual([stale.state.open?.id, stale.state.open?.end?.why], [item, 'by-other'], stale.lines().join('\n'));
  assert.ok(!its.thread.got.some((one) => one.includes('nothing more to say')), its.thread.got.join('\n'));
  assert.match(its.thread.got.at(-1)!, /It replaces the answer of .*If you have begun, say what is done: front-desk reply \d+ "\.\.\." with --settled when nothing is left to answer, or --waits when they have to answer again\./s);
  assert.equal(new Set(marks(its.thread.got)).size, its.thread.got.length);
  phone.close();
});

test('a press closes only what was said before it: a newer reply keeps the question waiting', async () => {
  const { at, its, item, stale } = await left();
  await its.types('reply', item, 'And the second warehouse?', '--waits');
  await stale.press(NOTHING_MORE);
  await stale.sight(true);
  await at.pass(3 * MINUTE);
  assert.deepEqual(await waitsIn(at), [item]);
  assert.ok(!its.thread.got.some((one) => one.includes('nothing more to say')));
});

test('a reply that brings back a settled question calls again, also within ten minutes', async () => {
  const { at, its, phone, item } = await answered();
  const before = phone.calls.length;
  await its.types('reply', item, SAID, '--settled');
  await at.pass(3 * MINUTE);
  assert.equal(phone.calls.length - before, 1);
  await its.types('reply', item, 'One thing after all: which warehouse?', '--waits');
  await at.pass(3 * MINUTE);
  assert.equal(phone.calls.length - before, 2);
});

test('--settled takes the right that taking a question back takes, and the refusal names what to do', async () => {
  const { its, item } = await answered();
  const other = '22222222-2222-4222-8222-222222222222';
  its.studio.threads.opens({ id: other, title: 'Returns portal Elsewhere' });
  const came = await its.typesIn(other, 'reply', item, SAID, '--settled');
  assert.equal(came.code, 1, came.says);
  assert.match(came.says, /^Nothing was sent\. Only whoever asked.*--waits\.$/);
  assert.equal((await its.typesIn(other, 'reply', item, SAID, '--waits')).code, 0);
});

test('the confirmation says how the question stands, not what the word asked for', async () => {
  const used = await answered({ asks: consent(), words: null, button: 'Agree and send' });
  used.its.studio.lays('mail.txt', consent().agree!.text);
  assert.equal((await used.its.types('use', used.item, '--for', 'the mail', '--text', 'mail.txt')).code, 0);
  assert.equal((await used.its.types('reply', used.item, 'It goes out now.', '--waits')).says, `Your words stand beside question ${used.item}. Its answer was used already, so it does not wait again. Their devices are called.`);

  const gone = await answered();
  assert.equal((await gone.its.types('withdraw', gone.item, '--why', 'Not needed.')).code, 0);
  assert.equal((await gone.its.types('reply', `${gone.item}/1`, SAID, '--waits')).says, `Your words stand beside question ${gone.item}, which is closed and does not wait again. Their devices are called.`);

  const changed = await answered();
  const { files: _, agree: __, steps: ___, ...shown } = ASKS.returns().shown as unknown as Parameters<typeof changed.its.asks>[0];
  changed.its.studio.lays('question.json', { ...shown, text: 'How long can a customer send a parcel back?' });
  const came = await changed.its.types('change', changed.item, 'question.json');
  assert.equal(came.code, 0, came.says);
  assert.equal((await changed.its.types('reply', `${changed.item}/1`, SAID, '--waits')).says, `Your words stand beside an answer to the old wording of question ${changed.item}, which was reworded since. They call nobody.`);
});

test('a desk of 0.1.19 refuses --settled, and the command says that it has to be updated and that nothing was sent', async () => {
  const { at, its, item } = await answered();
  await runs(at, last.desk);
  const came = await its.types('reply', item, SAID, '--settled');
  assert.deepEqual([came.says, came.code !== 0], ['Nothing was sent. The desk does not know --settled: it has to be updated to 0.1.20 first.', true]);
  assert.equal((await its.types('reply', item, SAID, '--waits')).code, 0);
});
