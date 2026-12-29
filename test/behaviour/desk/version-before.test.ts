import assert from 'node:assert/strict';
import test from 'node:test';
import { request, type OpenHouse } from '../../../sim/house.ts';
import { ring } from '../../../sim/things/computer-keys.ts';
import { comparingText, deskText, digitsFrom, endText } from '../../../sim/things/old-texts.ts';
import { ROW } from '../../../sim/worlds/hanna-asks.ts';
import { house, PAGE } from '../../../sim/worlds/hanna-house.ts';
import type { Program } from '../../../sim/command.ts';
import { answers as presses, GONE_OUT, SOON as LATER, studioIn } from '../../../sim/studio.ts';
import { consent } from '../../../sim/worlds/agents-ask.ts';
import { agreesTo, answerText } from '../../../src/shared/both/text.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';
import { answerTo, hand, moment, pageOfBefore, unsigned, waiting } from '../../../sim/past-the-page.ts';
import * as before from '../../saved/programs/0.1.8.mjs';
import * as last from '../../saved/programs/0.1.17.mjs';

const [SOON, MINUTE] = [4_000, 60_000];
const says = async (at: OpenHouse, door: string, what: unknown) => {
  const came = (await at.ask(`${PAGE}/${door}`, await request(door, what, at.clock.now())))!;
  return came.status === 200 ? JSON.parse(new TextDecoder().decode(came.bytes)) : { status: came.status };
};
const runs = async (at: OpenHouse, program?: unknown) => { at.own.runs(program as never, program === last.desk); await at.own.start(); };
const then = async (at: OpenHouse) => runs(at, before.desk);

/** An answer as the page of that version hands it in, signed by a finger. */
async function answers(at: OpenHouse, page: Awaited<ReturnType<typeof pageOfBefore>>, item: string, more: object = {}) {
  const question = await page.waiting(item);
  const text = answerText({ ...page.me, desk: 'attic', area: question.area, item, kind: question.kind, print: question.print, pick: 1, agreed: null, words: null, files: [], at: moment(at), ...more });
  return page.hand({ do: 'answer', id: item, about: null, instead: null, question, proof: { text, signed: await page.signs(text) } });
}

test('what an ended key had signed under 0.1.8 and has not gone out stays back, an answer in its ten seconds and words to the coordinator', async () => {
  const at = await house(['returns']);
  await then(at);
  const held = ring('her old laptop');
  const second = await at.own.lets('Hanna Wilk', held, 'computer');
  at.own.writePeopleDown();
  const phone = await pageOfBefore(at, 'Hanna Wilk');
  const laptop = await pageOfBefore(at, 'Hanna Wilk', { key: second, held, name: 'the laptop' });
  at.coordinator.silent = true;
  for (const [page, words] of [[laptop, 'Stop the returns portal.'], [phone, 'Hello.']] as const) {
    const text = deskText({ what: 'say', words, ...page.me, at: moment(at) });
    assert.deepEqual(await page.hand({ do: 'say', id: words, proof: { text, signed: await page.signs(text) } }), { done: null });
  }
  assert.deepEqual(await answers(at, laptop, ROW.returns), { done: null });
  const end = endText({ person: 'Hanna Wilk', key: second, by: phone.me.key, at: moment(at) });
  assert.deepEqual(await phone.hand({ do: 'end-key', end: { ...end, signed: await phone.signs(end) } }), { done: null });
  await runs(at);
  at.coordinator.silent = false;
  await at.pass(2 * MINUTE);
  assert.deepEqual([at.own.failed, at.projects['returns']!.answers, at.coordinator.got.map(({ text }) => text)], [[], [], ['Hello.']]);
});

test('what another person answered, put off and read under 0.1.8 is that of whoever runs the page, who can take it back', async () => {
  const at = await house(['returns', 'label']);
  await then(at);
  const omar = await pageOfBefore(at, 'Omar Lind');
  const { computer } = at.projects['returns']!;
  computer.silent = true;
  assert.deepEqual(await answers(at, omar, ROW.returns), { done: null });
  assert.deepEqual(await omar.hand({ do: 'put-off', item: ROW.label, until: 'computer' }), { done: null });
  await at.pass(61 * MINUTE);
  const [{ id: news }] = (await omar.look()).news as [{ id: string }];
  assert.deepEqual(await omar.hand({ do: 'opened', id: news }), { done: null });
  await runs(at);
  const { look } = await says(at, 'look', {});
  const [entry] = look.log.filter(({ kind }: { kind: string }) => kind === 'answer');
  assert.deepEqual([look.you.name, entry.item, look.news, look.log.filter(({ kind }: { kind: string }) => kind === 'put-off').length], ['Hanna Wilk', ROW.returns, [], 1]);
  assert.deepEqual(await says(at, 'hand-in', { do: 'take-back', id: entry.id }), { done: null });
  computer.silent = false;
  await at.pass(2 * MINUTE);
  assert.deepEqual([at.own.failed, at.projects['returns']!.answers], [[], []]);
});

test('0.1.8 opens what this version wrote, brings nothing twice, and this one goes on from it', async () => {
  const at = await house(['returns', 'label']);
  const { look } = await says(at, 'look', {});
  const question = look.waits.find(({ item }: { item: string }) => item === ROW.returns);
  assert.deepEqual(await says(at, 'hand-in', { do: 'answer', id: 'one', about: null, instead: null, question, pick: 1, words: null, files: [] }), { done: null });
  await at.pass(12_000 + SOON);
  const { answers } = at.projects['returns']!;
  assert.equal(answers.length, 1);
  await then(at);
  await at.pass(5 * MINUTE);
  await runs(at);
  await at.pass(5 * MINUTE);
  assert.deepEqual([at.own.failed, at.own.noTalk, answers.length], [[], [], 1]);
  assert.ok(!(at.disk.files.get('desk/asked.jsonl') ?? '').includes('"good"'));
});

test('on a computer a consent that was used under 0.1.8 stays used, and one that was not counts still once', async () => {
  const at = await house([]);
  await then(at);
  const its = await studioIn(at);
  its.studio.runs(before as unknown as Program);
  await its.studio.carries();
  await at.pass(MINUTE);
  const { made: { id, public: whole } } = at.own.keys[0]!;
  const digits = digitsFrom(sumOf(comparingText({ key: id, sum: sumOf(Buffer.from(whole, 'base64url')), site: at.own.site, pages: [at.own.page] })));
  const trusted = await its.types('trust', digits, '--person', 'Hanna Wilk');
  assert.equal(trusted.code, 0, trusted.says);
  const page = await pageOfBefore(at, 'Hanna Wilk');
  const items: string[] = [];
  for (const short of ['The first mail', 'The second mail']) {
    const item = await its.asks(consent({ short }));
    await at.pass(LATER);
    const { kind, shown } = await page.waiting(item);
    assert.equal((await answers(at, page, item, { agreed: sumOf(agreesTo({ kind, shown }, 1)!) })).refused, undefined);
    items.push(item);
  }
  await at.pass(GONE_OUT);
  const [spent, open] = items as [string, string];
  const use = (item: string) => its.types('use', item, '--for', 'the mail', '--text', 'mail.txt');
  const first = await use(spent);
  assert.equal(first.code, 0, first.says);
  const brought = its.thread.got.length;
  await runs(at);
  its.studio.runs();
  await its.studio.carries();
  await at.pass(2 * MINUTE);
  assert.deepEqual([(await use(spent)).code, (await use(open)).code, (await use(open)).code, its.thread.got.length, at.own.failed], [1, 0, 1, brought, []]);
  /** Back to 0.1.8, and here once more. */
  its.studio.runs(before as unknown as Program);
  await then(at);
  await its.studio.carries();
  await at.pass(2 * MINUTE);
  assert.deepEqual([(await use(spent)).code, (await use(open)).code], [1, 1]);
  its.studio.runs();
  await runs(at);
  await its.studio.carries();
  await at.pass(2 * MINUTE);
  assert.deepEqual([(await use(spent)).code, (await use(open)).code, its.thread.got.length, at.own.failed], [1, 1, brought, []]);
});

test('a computer beside the desk of 0.1.8 tells it that every key counts there and that nothing is wrong with the page, for that desk waits for both', async () => {
  const at = await house([]);
  await then(at);
  const its = await studioIn(at);
  const rounds: { counts: unknown; doubt: unknown }[] = [];
  const behind = its.studio.desk.takes;
  its.studio.desk.takes = async (heard) => {
    const said = JSON.parse(new TextDecoder().decode(heard.body).split('\n')[0]!) as { do: string; counts: unknown; doubt: unknown };
    if (said.do === 'round') rounds.push({ counts: said.counts, doubt: said.doubt });
    return behind(heard);
  };
  await at.pass(MINUTE);
  assert.deepEqual(rounds.at(-1), { counts: at.own.keys.map(({ made }) => ({ key: made.id, why: null })), doubt: null });
});

test('the desk and a computer of 0.1.17 go on with what this version wrote, and a used answer stays used', async () => {
  const at = await house([]);
  const its = await studioIn(at);
  const page = await at.browser('Hanna Wilk');
  const item = await its.asks(consent());
  await presses(at, page, item, 'Agree and send');
  await at.pass(GONE_OUT);
  const use = () => its.types('use', item, '--for', 'the mail', '--text', 'mail.txt');
  const first = await use();
  assert.equal(first.code, 0, first.says);
  const brought = its.thread.got.length;
  await runs(at, last.desk);
  its.studio.runs(last as unknown as Program);
  await its.studio.carries();
  await at.pass(5 * MINUTE);
  const again = await use();
  assert.deepEqual([again.code, its.thread.got.length, at.own.failed], [1, brought, []], again.says);
  assert.match(again.says, /was used/);
  assert.equal((await says(at, 'look', {})).look.you.name, 'Hanna Wilk');
});

/** A page hands a question back with what it showed beside it. */
for (const [desk, took] of [['this desk', null], ['0.1.17, and was read by this one', last.desk]] as const) {
  test(`an answer whose question came back with \`now\` is shown on the computer that asked, when it was taken by ${desk}`, async () => {
    const at = await house([]);
    if (took) await runs(at, took);
    const its = await studioIn(at);
    const page = await at.browser('Hanna Wilk');
    const item = await its.asks(consent());
    await at.pass(LATER);
    await page.sight(true);
    const question = { ...waiting(page, item), now: { later: null } };
    assert.deepEqual(await hand(page, { do: 'answer', id: 'one', about: null, instead: null, question, proof: { text: answerTo(at, page, item), signed: unsigned() } }), { done: null });
    await at.pass(GONE_OUT);
    if (took) await runs(at);
    const shown = await its.types('show', item);
    assert.equal(shown.code, 0, shown.says);
    assert.match(shown.says, new RegExp(`Answer ${item}/1`));
  });
}
