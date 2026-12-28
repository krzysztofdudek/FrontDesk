import assert from 'node:assert/strict';
import test from 'node:test';
import { agentsComputer } from '../../../sim/command.ts';
import { decision } from '../../../sim/worlds/agents-ask.ts';
import { COORDINATOR, twoAreas } from '../../../sim/worlds/two-areas.ts';
import { REPLIES } from '../../../src/questions/offers.ts';

const QUESTION = { kind: 'decision', short: 'Days for a return', text: 'How long can a customer send things back?', context: 'The form tells a customer how many days are left.', options: [{ choice: '30 days', leads: 'A later return goes to a person.' }, { choice: '14 days', leads: 'The shortest the law allows.' }], details: 'Up to 60 are allowed.', permanent: false };

/** The real command on the computer Studio, with a desk for two areas behind it. */
async function studio(rights?: Parameters<typeof twoAreas>[0], thread: string | null = null) {
  const its = await twoAreas(rights);
  const computer = agentsComputer({ desk: { ask: its.at.own.ask, clock: its.at.clock }, thread });
  return { ...its, computer, asks: (what: object) => { computer.lays('question.json', what); return computer.types('ask', 'question.json', '--project', 'Returns portal'); } };
}

test('a list that comes in parts is put together, and a desk that never ends it is told as one of another version', async () => {
  const { computer, asks } = await studio();
  for (const short of ['One', 'Two', 'Three']) await asks({ ...QUESTION, short });
  const { takes } = computer.desk;
  const change = (how: (said: { questions: { item: number }[]; more: boolean }, call: { after: number | null }) => void) => { computer.desk.takes = async (heard) => {
    const [call, came] = [JSON.parse(new TextDecoder().decode(heard.body)), await takes(heard)];
    if (call.do !== 'list' || !came) return came;
    const said = JSON.parse(new TextDecoder().decode(came.bytes));
    how(said, call);
    return { ...came, bytes: new TextEncoder().encode(JSON.stringify(said)) };
  }; };
  change((said) => { said.more = said.questions.length > 1; said.questions = said.questions.slice(0, 1); });
  assert.deepEqual((JSON.parse((await computer.types('list', '--all', '--json')).says) as { questions: { item: number }[] }).questions.map(({ item }) => item), [1001, 1002, 1003]);
  const whole: { item: number }[] = [];
  change((said) => { if (whole.length === 0) whole.push(...said.questions); said.questions = whole; said.more = true; });
  assert.equal((await computer.types('list', '--all')).code, 5);
  change((said) => { said.questions = []; said.more = true; });
  assert.equal((await computer.types('list', '--all')).code, 5);
});

test('the coordinator closes a question by the number of the one that was answered before, and anybody else is told that this is not theirs', async () => {
  const { at, attic, studio: asker, computer: other } = await studio(undefined, '11111111-1111-4111-8111-111111111111');
  const attics = agentsComputer({ desk: { ask: at.own.ask, clock: at.clock }, turn: { title: COORDINATOR.title } });
  attics.disk.files.set('~/.config/front-desk/key', 'the computer Attic');
  const page = await at.browser('Hanna Wilk');
  const before = (await attic.ask(decision(), { thread: COORDINATOR }))!.item!;
  const { item } = (await asker.ask(decision({ short: 'Sale items' })))!;
  const close = (on: typeof attics) => on.types('close', `${item}`, '--cites', `${before}`);
  const early = await close(attics);
  assert.deepEqual([early.code, /The question that you cite has no answer here that holds, so nothing was closed/.test(early.says)], [1, true], early.says);
  await page.sight(true);
  await page.go(`${before}`);
  await page.press('30 days');
  await at.pass(20_000);
  const { code, says } = await close(other);
  assert.deepEqual([code, /not yours to do/.test(says)], [1, true], says);
  assert.deepEqual(await close(attics), { code: 0, says: `Question ${item} is closed. Whoever asked it gets a letter with the answer to question ${before}, which is no answer to theirs.` });
  assert.equal((await close(attics)).code, 1);
});

test('a program gets every answer since a moment at once, signed as it was, and a desk that never ends them is told as one of another version', async () => {
  const its = await studio({ answers: ['Studio'], alarms: [] });
  const { computer, at, studio: asker } = its;
  const page = await at.browser('Hanna Wilk');
  for (const short of ['One', 'Two', 'Three']) await asker.ask(decision({ short }));
  await page.sight(true);
  for (const item of [1001, 1002, 1003]) { await page.go(`${item}`); await page.press('30 days'); }
  await at.pass(20_000);
  const types = () => computer.types('answers', '--since', '2026-12-23T00:00+01:00', '--json');
  const { takes } = computer.desk;
  let ends = true;
  computer.desk.takes = async (heard) => {
    const [call, came] = [JSON.parse(new TextDecoder().decode(heard.body)), await takes(heard)];
    if (call.do !== 'answers' || !came) return came;
    const said = JSON.parse(new TextDecoder().decode(came.bytes));
    /** One in each reply, from a desk that has room for no more. */
    if (said.answers.length > 1 || !ends) { said.answers = said.answers.slice(0, 1); said.next = { at: ends ? said.answers[0].at.replace(/:\d\d\./, ':59.') : '2026-12-23T00:00:00.000Z', mark: said.answers[0]?.mark ?? '1001/1' }; }
    return { ...came, bytes: new TextEncoder().encode(JSON.stringify(said)) };
  };
  const { code, says } = await types();
  const said = JSON.parse(says) as { form: number; answers: { mark: string; proof: object }[]; more: boolean };
  assert.deepEqual([code, Object.keys(said), said.form, said.more, said.answers[0]!.mark], [0, ['form', 'answers', 'keys', 'more'], 1, false, '1001/1']);
  assert.deepEqual(said.answers[0]!.proof, { ...(await asker.call('show', { item: 1001 }))!['answers'][0].proof, signed: null });
  ends = false;
  assert.equal((await types()).code, 5);
  computer.desk.silent = true;
  assert.equal((await types()).code, 3);
});

test('a computer without the right to all answers hears which setting names those that have it', async () => {
  const { computer } = await studio();
  assert.deepEqual(await computer.types('answers', '--since', '2026-12-23T00:00Z', '--json'), { code: 1, says: 'This computer does not get all answers of its area at once. The settings of the desk name those that do, under "answers". front-desk show gives one question with its answers.' });
});

test('a line that is typed wrongly closes nothing, fetches nothing and says how it is typed, and what once moved a question to another desk is known no more', async () => {
  const { computer, at } = await studio();
  computer.lays('question.json', QUESTION);
  const before = at.own.heard.length;
  for (const [words, how] of [
    [['close', '143'], /--cites 96/], [['close', '--cites', '96'], /--cites 96/], [['answers', '--json'], /--since 2031/], [['answers', '--since', 'yesterday', '--json'], /--since 2031/], [['answers', '--since', '2026-12-23T00:00Z'], /--json/],
    [['ask', 'question.json', '--was', '87'], /takes no "--was"/], [['ask', 'question.json', '--put-off', '2026-12-23T18:00Z'], /takes no "--put-off"/], [['withdraw', '141', '--why', 'It moved.', '--crossing'], /takes no "--crossing"/], [['left'], /left/],
  ] as const) {
    const { code, says } = await computer.types(...words);
    assert.deepEqual([code, how.test(says)], [2, true], `${words.join(' ')}: ${says}`);
  }
  assert.equal(at.own.heard.slice(before).filter(({ asked }) => /"do":"(ask|close|withdraw)"/.test(new TextDecoder().decode(asked))).length, 0);
});
