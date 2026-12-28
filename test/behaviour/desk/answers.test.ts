import assert from 'node:assert/strict';
import test from 'node:test';
import { ROW } from '../../../sim/worlds/hanna-asks.ts';
import { decision } from '../../../sim/worlds/agents-ask.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import type { Browser } from '../../../sim/house.ts';
import { answers, answerTo, waiting } from '../../../sim/past-the-page.ts';
import { canonical, sentText } from '../../../src/shared/both/signed.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';

const TEN_SECONDS = 10_000;
/** Longer than a carrier takes to come, and than the page waits before it asks the desk again. */
const SOON = 4_000;
const has = (page: Browser, words: string) => assert.ok(page.says(words), `the page says ${JSON.stringify(page.lines())}`);
const hasNot = (page: Browser, words: string) => assert.ok(!page.says(words), `the page says ${words}`);
const entries = (page: Browser) => page.state.given.log.filter(({ kind }: { kind: string }) => kind === 'answer') as any[];
async function answered(name: keyof typeof ROW = 'returns', choice = '30 days', project = 'returns') {
  const at = await house(['returns', 'mail', 'money', 'texts', 'label', 'merge']);
  const page = await at.browser('Hanna Wilk');
  await page.go(ROW[name]);
  await page.press(choice);
  return { at, page, project: at.projects[project]!, computer: at.projects[project]!.computer };
}

test('#answer-ten-seconds: an answer is held for ten seconds, and then it stands in the thread that asked, with the signature under it', async () => {
  const { at, page, project } = await answered();
  await at.pass(TEN_SECONDS - SOON);
  assert.equal(project.answers.length, 0);
  assert.ok(page.has('undo'));
  await at.pass(2 * SOON);
  const [answer] = project.answers;
  assert.equal(project.answers.length, 1);
  const { item, pick, words } = answer!.proof.text as Record<string, unknown>;
  assert.deepEqual([answer!.mark, item, pick, words, answer!.person], ['121/1', '121', 1, null, 'Hanna Wilk']);
  assert.notEqual((answer!.proof.signed as { session: unknown }).session, null);
  assert.deepEqual(project.computer.got[0]!.to, { id: 'thread-returns', title: 'Returns portal • Lead' });
  assert.ok(!page.has('undo'));
  assert.equal(entries(page)[0].state, 'arrived');
  await at.pass(60_000);
  assert.equal(project.answers.length, 1);
});

test('an answer that is taken back within ten seconds never leaves the desk, and its question stands there again', async () => {
  const { at, page, project } = await answered();
  await page.press('undo');
  assert.equal(page.state.open.id, ROW.returns);
  await at.pass(60_000);
  assert.equal(project.answers.length, 0);
  assert.ok(page.state.given.waits.some((one: { item: string }) => one.item === ROW.returns));
  assert.deepEqual(entries(page), []);
});

test('what comes twice at once is done once: the same answer, and the same wish to take it back', async () => {
  const { at, page, project } = await answered();
  const [{ id }] = page.state.given.log.length ? page.state.given.log : [page.state.sending[0]];
  const { proof, question } = JSON.parse(new TextDecoder().decode(at.own.heard.findLast(({ door }) => door === 'hand-in')!.asked)) as { proof: unknown; question: unknown };
  await page.sight(false);
  const said = await Promise.all([page.asks('hand-in', { do: 'answer', id, about: null, instead: null, question, proof }), page.asks('hand-in', { do: 'take-back', id }), page.asks('hand-in', { do: 'take-back', id })]);
  assert.deepEqual(said.map((reply) => reply!.said), [{ done: null }, { done: null }, { done: null }]);
  assert.deepEqual(at.disk.files.get('desk/answers.jsonl')!.trimEnd().split('\n').map((line) => JSON.parse(line).kind), ['given', 'back']);
  await at.pass(TEN_SECONDS + SOON);
  assert.equal(project.answers.length, 0);
});

test('#answer-back-late: whoever takes back too late hears that it had arrived', async () => {
  const { at, page } = await answered();
  await page.sight(false);
  const held = at.own.hold('hand-in');
  const press = page.press('undo');
  await held.reached;
  await at.clock.pass(TEN_SECONDS + SOON);
  held.go();
  await press;
  await at.pass(SOON);
  await page.sight(true);
  const [one] = entries(page);
  assert.deepEqual([one.state, one.said.too_late], ['arrived', true]);
});

test('the ten seconds go on after a restart, and nothing is written into the thread twice', async () => {
  const { at, page, project } = await answered();
  await at.own.start();
  assert.equal(project.answers.length, 0);
  await at.pass(TEN_SECONDS + SOON);
  assert.equal(project.answers.length, 1);
  await at.own.start();
  await at.pass(2 * 60_000);
  assert.equal(project.answers.length, 1);
  assert.equal(entries(page)[0].state, 'arrived');
});

test('a desk that is cut in any step loses no answer that it has taken, and the thread has it once', async () => {
  for (let step = 1; step <= 4; step += 1) {
    const { at, page, project } = await answered();
    at.disk.cutAt(step);
    await at.pass(TEN_SECONDS + SOON);
    if (at.disk.isCut()) await at.own.start();
    await page.sight(false);
    await at.pass(4 * 60_000);
    await page.sight(true);
    assert.equal(project.answers.length, 1, `cut in step ${step}`);
    assert.equal(entries(page)[0].state, 'arrived', `cut in step ${step}`);
  }
});

test('of an answer that a computer had begun to carry when the desk was cut nobody claims that it could still be taken back', async () => {
  const { at, page, computer } = await answered();
  /** The first step says that it goes out, the second that a computer writes it into the thread, the third that it stands there. */
  at.disk.cutAt(3);
  await at.pass(TEN_SECONDS + SOON);
  assert.deepEqual([at.disk.isCut(), computer.answers().length], [true, 1]);
  computer.silent = true;
  await at.own.start();
  await at.pass(12_000);
  const [entry] = entries(page);
  assert.equal(entry.state, 'begun');
  assert.ok(!page.has('undo'));
  await page.asks('hand-in', { do: 'take-back', id: entry.id });
  await at.pass(SOON);
  assert.equal(entries(page)[0].state, 'begun');
  await page.sight(false);
  await at.pass(61 * 60_000);
  await page.sight(true);
  assert.deepEqual([entries(page)[0].state, entries(page)[0].held, page.state.given.news], ['unsure', null, []], 'nor that nobody has read it');
});

test('#answer-unknown: a letter whose reply was lost on the way stands in the thread once', async () => {
  const { at, page, project, computer } = await answered();
  computer.loses = true;
  await at.pass(TEN_SECONDS + SOON);
  assert.deepEqual([entries(page)[0].state, project.answers.length], ['begun', 0], 'it began, and nobody heard that it may');
  assert.ok(!page.has('undo'));
  await at.pass(60_000);
  has(page, 'Cannot tell whether it arrived. The computer looks in the thread and sends it again only when it is not there, so nothing can happen twice.');
  computer.loses = false;
  await page.asks('hand-in', { do: 'take-back', id: entries(page)[0].id });
  await at.pass(3 * 60_000);
  assert.deepEqual([entries(page)[0].state, project.answers.length], ['arrived', 1]);
  assert.equal(entries(page)[0].said.too_late, true);
});

test('#answer-computer-silent: an answer for a computer that sleeps waits here, can be taken back, and goes in when that computer is awake', async () => {
  const { at, page, project, computer } = await answered();
  computer.silent = true;
  await at.pass(2 * 60_000);
  const [one] = entries(page);
  assert.deepEqual([one.state, one.held.why, one.held.on], ['begun', 'silent', 'Attic']);
  has(page, 'Nobody has read your answer yet. Attic has been silent since');
  await page.asks('hand-in', { do: 'take-back', id: one.id });
  await at.pass(SOON);
  assert.deepEqual(entries(page), []);
  await page.go(ROW.returns);
  await page.press('60 days');
  await at.pass(TEN_SECONDS + SOON);
  computer.silent = false;
  await at.pass(60_000);
  assert.deepEqual([entries(page)[0].state, project.answers.map(({ proof }) => proof.text['pick'])], ['arrived', [3]]);
});

test('an answer whose agent has no open thread says so, and goes in once one is open', async () => {
  const { at, page, project, computer } = await answered();
  computer.noThread = true;
  await at.pass(TEN_SECONDS + SOON);
  assert.equal(entries(page)[0].held.why, 'no-thread');
  has(page, 'Nobody has read your answer yet. The thread that asked is closed, and Returns portal has no other for it.');
  computer.noThread = false;
  await at.pass(60_000);
  assert.deepEqual([entries(page)[0].held, entries(page)[0].state, project.answers.length], [null, 'arrived', 1]);
});

test('#answer-arrived: an answer in the thread stays quiet however long nothing more comes of it, and says nothing of whether somebody has read it', async () => {
  const { at, page, computer } = await answered();
  await at.pass(TEN_SECONDS + SOON);
  const quiet = page.lines();
  has(page, 'In the thread of Returns portal since 10:42');
  for (const minutes of [11, 61, 6 * 60]) {
    await page.sight(false);
    await at.pass(minutes * 60_000);
    await page.sight(true);
    assert.deepEqual([page.state.given.news, page.lines()], [[], quiet], `${minutes} minutes later`);
  }
  await computer.call('letter', { mark: '121/1', became: 'read', by: 'carrier', thread: null, doubt: null });
  await at.pass(SOON);
  assert.deepEqual(page.lines(), quiet, 'also when a computer says that somebody has');
});

test('an answer that no computer has fetched for an hour is said above the talk, and no longer once it is in the thread', async () => {
  const { at, page, computer } = await answered();
  const news = () => page.state.given.news.map(({ code }: { code: string }) => code);
  computer.silent = true;
  const looksAfter = async (minutes: number) => { await page.sight(false); await at.pass(minutes * 60_000); await page.sight(true); };
  await looksAfter(58);
  assert.deepEqual(news(), []);
  await looksAfter(3);
  assert.deepEqual(news(), ['not-read']);
  computer.silent = false;
  await looksAfter(1);
  assert.deepEqual([news(), entries(page)[0].state], [[], 'arrived']);
});

test('what an agent says beside an answer stands under it, once, and calls nobody', async () => {
  const { at, page, computer } = await answered();
  await at.pass(TEN_SECONDS + SOON);
  const reply = (id: string) => computer.call('reply', { mark: '121/1', words: 'The mail says it too now.' }, id);
  assert.deepEqual([await reply('the-first-reply-of-it'), await reply('the-first-reply-of-it')], [{ form: 1, ok: true }, { form: 1, ok: true }]);
  await at.pass(SOON);
  assert.deepEqual(entries(page)[0].replies.map(({ words }: { words: string }) => words), ['The mail says it too now.']);
  has(page, 'The mail says it too now.');
  assert.equal((await computer.call('reply', { mark: '121/9', words: 'To nobody.' }))!.refused, 'gone');
});

test('an agent that answers the words of a person brings its question back, and the next answer takes the place of the words', async () => {
  const at = await house(['returns', 'mail']);
  const page = await at.browser('Hanna Wilk');
  const waits = () => page.state.given.waits.map(({ item }: { item: string }) => item);
  await page.go(ROW.returns);
  await page.answer('And what does the warehouse say?');
  await page.press('send');
  await at.pass(TEN_SECONDS + SOON);
  assert.deepEqual(waits(), [ROW.mail]);
  const project = at.projects['returns']!;
  await project.computer.call('reply', { mark: '121/1', words: 'It takes things back for 60 days.' });
  await at.pass(SOON);
  assert.deepEqual(waits(), [ROW.returns, ROW.mail]);
  await page.go(ROW.returns);
  has(page, 'And what does the warehouse say?');
  has(page, 'It takes things back for 60 days.');
  await page.press('60 days');
  await at.pass(TEN_SECONDS + SOON);
  assert.deepEqual([waits(), entries(page).map(({ pick }) => pick)], [[ROW.mail], [3]]);
  assert.deepEqual([project.answers.length, (await project.computer.call('show', { item: 121 }))!['answers'].map(({ mark, ended }: any) => [mark, ended?.why ?? null])], [2, [['121/1', 'replaced'], ['121/2', null]]]);
});

test('a computer that does not know the key takes the answer all the same, and the page says so', async () => {
  const { at, page, computer } = await answered();
  computer.counts.clear();
  computer.learns = false;
  await at.pass(TEN_SECONDS + SOON);
  const [one] = entries(page);
  assert.deepEqual([one.state, one.signed, one.not_signed.why, one.not_signed.on], ['arrived', false, 'unknown-key', 'Attic']);
  has(page, 'Attic does not know this key yet. Type its 20 digits there once.');
  /** Somebody types the digits there, and nothing else happens. */
  computer.counts.set((page.memory.get('me') as { key: string }).key, null);
  await at.pass(SOON);
  assert.deepEqual([entries(page)[0].signed, entries(page)[0].not_signed], [true, null]);
  assert.ok(!page.says('Attic does not know this key yet'));
  /** Whether it counted before it ended there, nobody can tell from here. */
  computer.counts.set((page.memory.get('me') as { key: string }).key, 'ended');
  await page.sight(false);
  await at.pass(60_000);
  await page.sight(true);
  assert.equal(entries(page)[0].signed, false);
});

test('an answer to a question that has changed or gone meanwhile does not count, and the person sees why', async () => {
  for (const [change, code] of [[(project: any) => project.changes(ROW.returns, (shown: { text: string }) => { shown.text += ' And from when?'; }), 'changed'], [(project: any) => project.ends(ROW.returns), 'gone']] as const) {
    const at = await house(['returns', 'label']);
    const page = await at.browser('Hanna Wilk');
    await page.go(ROW.returns);
    await page.sight(false);
    await change(at.projects['returns']);
    await page.press('30 days');
    await page.sight(true);
    await at.pass(TEN_SECONDS + SOON);
    const [one] = entries(page);
    assert.deepEqual([one.state, one.code, at.projects['returns']!.answers], ['refused', code, []]);
    assert.ok(page.state.given.news.some((news: { code: string }) => news.code === 'does-not-count'));
    await page.press('news');
    if (code === 'changed') await page.press('open-again');
    await at.pass(SOON);
    assert.equal(page.state.given.waits.some((item: { item: string }) => item.item === ROW.returns), code === 'changed');
  }
});

test('nobody changes or takes back a question under an answer that its agent has not got yet', async () => {
  const { at, project } = await answered();
  await assert.rejects(project.changes(ROW.returns, (shown) => { shown.text += '?'; }), /answered/);
  await assert.rejects(project.ends(ROW.returns), /answered/);
  await at.pass(TEN_SECONDS + SOON);
  await project.changes(ROW.returns, (shown) => { shown.text += '?'; });
});

test('#question-settled: a question that was settled in a chat closes with the words that settled it, and what was written stays', async () => {
  const at = await house(['returns', 'label']);
  const page = await at.browser('Hanna Wilk');
  await page.go(ROW.returns);
  await page.answer('30 days, but');
  await at.projects['returns']!.ends(ROW.returns, 'Make it 45 days, the warehouse agreed.');
  await at.pass(SOON);
  has(page, 'Make it 45 days, the warehouse agreed.');
  assert.equal(page.state.drafts[ROW.returns], '30 days, but');
  assert.ok(!page.state.given.waits.some((item: { item: string }) => item.item === ROW.returns));
});

test('of two people who answer the same, the second hears who was first', async () => {
  const at = await house(['returns']);
  const [hanna, omar] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind')];
  await hanna.go(ROW.returns);
  await omar.go(ROW.returns);
  await hanna.press('30 days');
  await omar.press('14 days');
  const [one] = entries(omar);
  assert.deepEqual([one.state, one.code, one.said.person, one.said.pick], ['refused', 'answered', 'Hanna Wilk', 1]);
  await at.pass(TEN_SECONDS + SOON);
  assert.deepEqual(at.projects['returns']!.answers.map(({ person }) => person), ['Hanna Wilk']);
});

test('what cannot be undone is signed by the finger for this one answer, and that finger opens no session', async () => {
  const at = await house(['money', 'returns']);
  const page = await at.browser('Hanna Wilk');
  await page.sight(false);
  await at.pass(2 * 3_600_000);
  await page.sight(true);
  await at.pass(SOON);
  await page.go(ROW.money);
  const before = page.window.asked.length;
  await page.press('Only for a whole order');
  assert.equal(page.window.asked.length, before + 1);
  assert.match(page.window.asked.at(-1)!.said, /"form":"front-desk says 1".*"item":"128"/);
  await at.pass(TEN_SECONDS + SOON);
  const [answer] = at.projects['returns']!.answers;
  assert.equal((answer!.proof.signed as { session: unknown }).session, null);
  await page.go(ROW.returns);
  await page.press('30 days');
  assert.match(page.window.asked.at(-1)!.said, /"form":"front-desk opens 1"/);
});

test('a finger that is refused hands nothing in', async () => {
  const at = await house(['money']);
  const page = await at.browser('Hanna Wilk');
  await page.go(ROW.money);
  page.window.refuses = true;
  await page.press('Only for a whole order');
  has(page, 'Not confirmed. Nothing happened.');
  await at.pass(TEN_SECONDS + SOON);
  assert.equal(at.projects['returns']!.answers.length, 0);
  assert.equal(page.state.open.id, ROW.money);
});

test('what a finger signed is not lost when the desk and the page start anew, and nobody has to touch again', async () => {
  const at = await house(['money']);
  const page = await at.browser('Hanna Wilk');
  await page.go(ROW.money);
  const held = at.own.hold('hand-in');
  const pressed = page.press('Only for a whole order');
  await held.reached;
  at.own.silent = true;
  held.go();
  await pressed;
  const touches = page.window.asked.length;
  await page.reload();
  at.own.silent = false;
  await at.start();
  await at.pass(TEN_SECONDS + SOON);
  const [answer, ...more] = at.projects['returns']!.answers;
  assert.match(page.window.asked.at(-1)!.said, /"item":"128"/);
  assert.equal((answer!.proof.signed as { session: unknown }).session, null);
  assert.deepEqual(more, []);
  assert.equal(page.window.asked.length, touches);
});

test('#no-network: an answer that was given without a network is signed at once, survives the page, and goes out with the network', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk');
  await page.go(ROW.returns);
  await page.network(false);
  await page.answer('Forty days, please.');
  await page.press('Send');
  const { said } = await page.window.asked.at(-1)!;
  assert.match(said, /opens/);
  await page.reload();
  hasNot(page, 'Open with my key');
  await page.network(true);
  await at.pass(TEN_SECONDS + SOON);
  assert.deepEqual(at.projects['returns']!.answers.map(({ proof }) => proof.text['words']), ['Forty days, please.']);
});

test('an answer whose reply was lost is handed in once more, and counts once', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk');
  await page.go(ROW.returns);
  at.own.loses.add('hand-in');
  await page.press('30 days');
  at.own.loses.clear();
  await page.reload();
  await at.pass(TEN_SECONDS + SOON);
  assert.equal(at.projects['returns']!.answers.length, 1);
  assert.deepEqual(page.state.sending, []);
});

test('#answer-files: files go to the desk in pieces before the answer that names them', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk');
  await page.go(ROW.returns);
  await page.files(ROW.returns, { name: 'Contract.txt', type: 'text/plain', text: 'Up to 60 days.' });
  await page.answer('As the contract says.');
  await page.press('Send');
  await at.pass(TEN_SECONDS + SOON);
  const [answer] = at.projects['returns']!.answers;
  const files = answer!.proof.text['files'] as { name: string; bytes: number; type: string; sha256: string }[];
  assert.deepEqual(files.map(({ name, bytes, type }) => [name, bytes, type]), [['Contract.txt', 14, 'text/plain']]);
  assert.equal(at.disk.files.get(`files/${files[0]!.sha256}.0`), 'Up to 60 days.');
});

test('a disk without room: the desk takes nothing, the page keeps the answer, and it goes in when there is room', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk');
  await page.go(ROW.returns);
  at.disk.full = true;
  await page.press('30 days');
  await at.pass(SOON);
  assert.equal(page.state.given.log.length, 0);
  assert.equal(page.state.sending.length, 1);
  at.disk.full = false;
  await at.pass(TEN_SECONDS + SOON);
  assert.equal(at.projects['returns']!.answers.length, 1);
});

test('a full disk is told on the page and in the log, once each time, and neither says that the computer sleeps', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk', 'computer');
  const BAND = 'Front Desk cannot write anything down: the disk of the computer it runs on is full or out of order.';
  await page.go(ROW.returns);
  /** So little is left that only what has to be written goes there. */
  at.disk.free = 199_999_999;
  await at.pass(TEN_SECONDS + SOON);
  has(page, BAND);
  await page.press('30 days');
  await at.pass(SOON);
  has(page, 'Front Desk has no room for your answer yet. It stays here and goes out by itself.');
  hasNot(page, 'may be asleep');
  assert.deepEqual([page.state.desk, at.own.room], ['answers', ['full']]);
  const sent = () => at.own.heard.filter(({ door }) => door === 'hand-in').length;
  const once = sent();
  await at.pass(TEN_SECONDS);
  assert.equal(sent(), once, 'and nothing goes there again while there is no room');
  assert.equal((await at.projects['returns']!.computer.call('ask', { project: 'Returns portal', thread: null, for: null, put_off: null, question: decision() }))!.refused, 'no-room');
  at.disk.free = 200_000_000;
  await at.pass(2 * TEN_SECONDS);
  hasNot(page, BAND);
  hasNot(page, 'has no room');
  /** Words go again, and files only once there is more. */
  assert.deepEqual([at.projects['returns']!.answers.length, at.own.room], [1, ['full', 'short']]);
  at.disk.free = 5_000_000_000;
  await at.pass(TEN_SECONDS);
  assert.deepEqual(at.own.room.splice(0), ['full', 'short', 'enough']);
  /** A folder that refuses to be written has room by its number. */
  at.disk.shut.add('desk/talk.jsonl').add('files');
  await page.write('say', 'Are you there?');
  await page.press(page.buttons().find((one) => one.act === 'send' && one.value === 'say')!);
  await at.pass(SOON);
  has(page, BAND);
  has(page, 'Front Desk has no room for it yet. It stays here and goes out by itself.');
  at.disk.shut.clear();
  await at.pass(TEN_SECONDS);
  hasNot(page, BAND);
  assert.deepEqual([at.own.coordinator.got.map(({ text }) => text), at.own.room], [['Are you there?'], ['closed', 'enough']]);
});

test('what is taken back while the disk is full says so, and is taken back when there is room', async () => {
  const { at, page, project } = await answered('mail', 'sign', 'rates');
  await at.pass(TEN_SECONDS + SOON);
  at.disk.full = true;
  await page.press('stop');
  await at.pass(SOON);
  has(page, 'Taking it back is not written down yet, because Front Desk has no room.');
  at.disk.full = false;
  await at.pass(TEN_SECONDS);
  hasNot(page, 'not written down yet');
  assert.equal(entries(page).at(-1).state, 'taken-back');
  assert.equal(project.answers.length, 1);
});

test('"Not now" hides a question from its person alone, until its hour', async () => {
  const at = await house(['returns']);
  const [page, omar] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind')];
  await page.go(ROW.returns);
  await page.press('when');
  await page.press('In an hour');
  await at.pass(SOON);
  assert.notEqual(page.state.given.waits[0].now.later, null);
  assert.equal(omar.state.given.waits[0].now.later, null);
  await omar.sight(false);
  await page.sight(false);
  await at.pass(3_600_000);
  await page.sight(true);
  assert.equal(page.state.given.waits[0].now.later, null);
});

test('#answer-changed-mind: an ordinary answer is given anew over the one that has arrived, and the thread hears which one it replaces', async () => {
  const { at, page, project, computer } = await answered();
  await at.pass(TEN_SECONDS + SOON);
  const [first] = entries(page);
  await page.press('change');
  await page.press(page.buttons().find((one) => one.act === 'pick' && one.value === '2')!);
  await at.pass(SOON);
  assert.deepEqual(entries(page).map(({ pick, state, before }) => [pick, state, before?.pick]), [[2, 'kept', 1]]);
  await at.pass(TEN_SECONDS + SOON);
  assert.deepEqual(project.answers.map(({ mark, proof }) => [mark, proof.text['pick']]), [['121/1', 1], ['121/2', 2]]);
  const { answers: all } = (await computer.call('show', { item: 121 }))!;
  assert.deepEqual(all.map(({ mark, ended }: any) => [mark, ended?.why ?? null]), [['121/1', 'replaced'], ['121/2', null]]);
  assert.notEqual(entries(page)[0].id, first.id);
});

test('a consent names all that goes out, and one that names another text, place, recipient or file is no answer', async () => {
  const at = await house(['mail']);
  const page = await at.browser('Hanna Wilk');
  const question = waiting(page, ROW.mail);
  const { print, shown: { agree, files } } = question;
  const sent = (more = {}) => sumOf(sentText({ ...agree, files: files.filter(({ goes_out }: { goes_out: boolean }) => goes_out).map(({ sha256 }: { sha256: string }) => sha256), ...more }));
  const consent = (agreed: string | null) => answerTo(at, page, ROW.mail, { kind: 'consent', print, agreed });
  assert.equal((await answers(at, page, 'other', consent(null), ROW.mail)).refused, 'bad-signature');
  for (const agreed of [sumOf(agree.text), sent({ text: `${agree.text} And more.` }), sent({ to: 'Tern Post' }), sent({ place: 'By letter' }), sent({ files: [] })]) assert.equal((await answers(at, page, 'other', consent(agreed), ROW.mail)).refused, 'bad-call');
  assert.equal((await answers(at, page, 'this one', consent(sent()), ROW.mail)).refused, undefined);
  await at.pass(TEN_SECONDS + SOON);
  assert.equal(at.projects['rates']!.answers.length, 1);
});

test('a consent orders one act: it is used up once, for the very text, and the person sees when it was done', async () => {
  const { at, page, project, computer } = await answered('mail', 'sign', 'rates');
  await at.pass(TEN_SECONDS + SOON);
  const [{ mark, proof }] = project.answers as [any];
  const use = (more = {}, id = 'the-one-use-of-this') => computer.call('use', { mark, agreed: proof.text.agreed, answer: sumOf(canonical(proof.text)), what: 'The mail to three carriers.', ...more }, id);
  assert.equal((await use({ agreed: sumOf('Another text.') }))!.refused, 'other-text');
  assert.equal((await use({ mark: '122/7' }))!.refused, 'gone');
  /** Nobody takes an answer that they have not checked. */
  assert.equal((await use({ answer: sumOf('Another answer.') }))!.refused, 'ended');
  assert.equal((await computer.call('done', { mark, known: false }))!.refused, 'no-consent');
  assert.deepEqual(await use(), { form: 1, ok: true });
  assert.deepEqual((await computer.call('show', { item: 122 }))!['answers'][0].use, { at: at.clock.now(), on: 'Studio', what: 'The mail to three carriers.', late: false, done: null });
  /** The same call once more hears the same, and another one that it was used. */
  assert.deepEqual([(await use())!.ok, (await use({}, 'another-use-of-this'))!.refused], [true, 'used']);
  await at.pass(SOON);
  has(page, 'Begun at 10:42. No word since.');
  assert.ok(!page.has('stop'));
  assert.equal((await computer.call('done', { mark, known: true }))!.ok, true);
  await at.pass(SOON);
  has(page, 'Carrier rates says it went out at 10:42.');
});

test('an answer that can be taken back orders nothing, and neither does a refusal', async () => {
  const { at, project, computer } = await answered();
  await at.pass(TEN_SECONDS + SOON);
  const use = (mark: string, on = computer) => on.call('use', { mark, agreed: null, answer: sumOf(''), what: 'Something.' });
  assert.equal((await use(project.answers[0]!.mark))!.refused, 'no-consent');
  const no = await answered('mail', 'Do not send it', 'rates');
  await no.at.pass(TEN_SECONDS + SOON);
  assert.equal((await use(no.project.answers[0]!.mark, no.computer))!.refused, 'no-consent');
});

test('#consent-stopped: a consent whose agent has it is taken back as long as nothing has begun, and its thread hears of it', async () => {
  const { at, page, project, computer } = await answered('mail', 'sign', 'rates');
  await at.pass(TEN_SECONDS + SOON);
  await page.press('stop');
  await at.pass(SOON);
  assert.equal(entries(page)[0].state, 'taken-back');
  assert.deepEqual(computer.got.map(({ kind, mark }) => [kind, mark]), [['answer', '122/1'], ['back', '122/2']]);
  const [{ mark, proof }] = project.answers as [any];
  assert.equal((await computer.call('use', { mark, agreed: proof.text.agreed, answer: sumOf(canonical(proof.text)), what: 'The mail to three carriers.' }))!.refused, 'ended');
  has(page, 'Nothing went out.');
});

test('a consent that is taken back after its act has begun is too late, and the page says so', async () => {
  const { at, page, project, computer } = await answered('mail', 'sign', 'rates');
  await at.pass(TEN_SECONDS + SOON);
  const [{ mark, proof }] = project.answers as [any];
  await page.sight(false);
  await computer.call('use', { mark, agreed: proof.text.agreed, answer: sumOf(canonical(proof.text)), what: 'The mail to three carriers.' });
  await page.asks('hand-in', { do: 'take-back', id: entries(page)[0].id });
  await computer.call('done', { mark, known: true });
  await page.sight(true);
  await at.pass(SOON);
  assert.equal(entries(page)[0].state, 'arrived');
  has(page, 'Too late to take it back: Carrier rates says it went out at 10:42.');
});

test('a question that was changed between the desk and the page is not shown there either', async () => {
  const at = await house(['returns', 'label']);
  at.own.changed.set('look', ({ look }) => { for (const one of look?.waits ?? []) if (one.item === ROW.returns) one.shown.options.reverse(); });
  const page = await at.browser('Hanna Wilk');
  assert.ok(page.state.given.waits.length > 0);
  assert.ok(!page.state.given.waits.some(({ item }: { item: string }) => item === ROW.returns));
  assert.deepEqual(page.state.given.odd.map(({ why, project }: { why: string; project: string }) => [why, project]), [['print', 'Returns portal']]);
});

test('a question whose print is not that of its words is not shown, and the page says that something is wrong with it', async () => {
  const at = await house(['returns', 'label']);
  const journal = at.disk.files.get('desk/questions.jsonl')!;
  at.disk.files.set('desk/questions.jsonl', journal.replace('How long can a customer', 'How often can a customer'));
  await at.own.start();
  const page = await at.browser('Hanna Wilk');
  assert.deepEqual(page.state.given.waits.map(({ item }: { item: string }) => item).includes(ROW.returns), false);
  assert.deepEqual(page.state.given.odd.map(({ why, project }: { why: string; project: string }) => [why, project]), [['print', 'Returns portal']]);
});
