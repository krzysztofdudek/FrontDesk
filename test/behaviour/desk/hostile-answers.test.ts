import assert from 'node:assert/strict';
import test from 'node:test';
import { type Browser } from '../../../sim/house.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import { answers, answerTo, byFinger, hand, meIn, moment, removes, twoKeys, waiting } from '../../../sim/past-the-page.ts';
import { ROW } from '../../../sim/worlds/hanna-asks.ts';
import { printOf } from '../../../src/questions/offers.ts';
import { deskText } from '../../../src/shared/both/signed.js';

const [SOON, MINUTE] = [2_000, 60_000];
const answerIn = (page: Browser) => page.state.given.log.findLast(({ kind }: { kind: string }) => kind === 'answer');

test('an answer whose key ended before its agent had it does not go out, whether it waited its ten seconds or for a computer that sleeps, and the person reads why', async () => {
  for (const silent of [false, true]) {
    const { at, phone, laptop } = await twoKeys(await house(['returns']));
    const project = at.projects['returns']!;
    await phone.go(ROW.returns);
    await laptop.go(ROW.returns);
    await laptop.write(ROW.returns, 'but show the date.');
    await laptop.press('30 days');
    project.computer.silent = silent;
    if (silent) { await laptop.sight(false); await at.pass(20_000); await laptop.sight(true); assert.deepEqual([answerIn(phone).state, project.answers], ['begun', []]); }
    await removes(at, phone, meIn(laptop).key);
    for (const one of [phone, laptop]) await one.sight(false);
    project.computer.silent = false;
    await at.pass(MINUTE + SOON);
    await phone.sight(true);
    assert.deepEqual(project.answers, []);
    const { state, code, key } = answerIn(phone);
    assert.deepEqual([state, code, key.device], ['refused', 'key-ended', 'computer']);
    /** Its question waits again, and shows what did not go out. */
    assert.ok(phone.says('This answer did not go out') && phone.says('It came from Laptop.'), phone.lines().join('\n'));
    await phone.press('Take the words over');
    assert.equal(phone.state.drafts[ROW.returns], 'A, but show the date.');
    await at.own.start();
    await phone.sight(false);
    await at.pass(MINUTE + SOON);
    assert.deepEqual(project.answers, []);
  }
});

test('an answer whose key ends in its ten seconds is told so when they are over, though no computer comes', async () => {
  const { at, phone, laptop } = await twoKeys(await house(['returns']));
  for (const one of [phone, laptop]) await one.go(ROW.returns);
  await laptop.press('30 days');
  for (const one of at.own.computers.values()) one.silent = true;
  await removes(at, phone, meIn(laptop).key);
  await at.pass(MINUTE);
  assert.deepEqual([answerIn(phone).state, answerIn(phone).code], ['refused', 'key-ended']);
});

test('a computer gets no letter as long as the desk cannot write down that its key has ended', async () => {
  const { at, phone, laptop } = await twoKeys(await house(['returns']));
  const { computer } = at.projects['returns']!;
  computer.silent = true;
  await laptop.go(ROW.returns);
  await laptop.press('30 days');
  await at.pass(20_000);
  at.own.disk.shut.add('desk/answers.jsonl');
  await removes(at, phone, meIn(laptop).key);
  computer.silent = false;
  await at.pass(20_000);
  assert.deepEqual([(await computer.call('round', { counts: [], doubt: null, working: null }))?.refused, computer.got], ['no-disk', []]);
  at.own.disk.shut.clear();
  await at.pass(MINUTE + SOON);
  assert.deepEqual([computer.got, answerIn(phone).code], [[], 'key-ended']);
});

test('an answer that was to change another one and never left, for its key ended, leaves the other one standing, and that one can be changed', async () => {
  const { at, phone, laptop } = await twoKeys(await house(['returns']));
  const picks = () => at.projects['returns']!.answers.map(({ proof }) => proof.text['pick']);
  await phone.go(ROW.returns);
  await phone.press('30 days');
  await at.pass(20_000);
  assert.deepEqual([answerIn(phone).state, picks()], ['arrived', [1]]);
  await laptop.press('Change');
  await laptop.press('60 days');
  await at.pass(SOON);
  await removes(at, phone, meIn(laptop).key);
  await laptop.sight(false);
  for (const again of [false, true]) {
    if (again) { await phone.sight(false); await at.own.start(); await phone.sight(true); }
    await at.pass(20_000);
    const all = phone.state.given.log.filter(({ kind }: { kind: string }) => kind === 'answer');
    assert.deepEqual([all.map(({ pick, state }: { pick: number; state: string }) => [pick, state]).sort(), picks()], [[[1, 'arrived'], [3, 'refused']], [1]]);
    /** Not as one that took the place of the first. */
    assert.ok(phone.lines().includes('C · 60 days'), phone.lines().join('\n'));
    assert.ok(phone.has('Change') && phone.says('It came from Laptop.') && !phone.state.given.waits.some(({ item }: { item: string }) => item === ROW.returns), phone.lines().join('\n'));
  }
  await phone.press('Change');
  await phone.press('60 days');
  await at.pass(20_000);
  assert.deepEqual([answerIn(phone).state, picks()], ['arrived', [1, 3]]);
});

test('an answer that was taken back while the end of its key was being written down is gone, and nothing is said of it', async () => {
  const { at, phone, laptop } = await twoKeys(await house(['returns']));
  assert.deepEqual(await answers(at, laptop, 'one', answerTo(at, laptop, ROW.returns)), { done: null });
  await removes(at, phone, meIn(laptop).key);
  /** The page asks nothing in the second in which the ten seconds end, and the disk is slow in it. */
  await at.pass(9_500);
  await phone.sight(false);
  await laptop.sight(false);
  const { change } = at.disk;
  const [reached, go] = [Promise.withResolvers<void>(), Promise.withResolvers<void>()];
  at.disk.change = async (...what) => { at.disk.change = change; reached.resolve(); await go.promise; return change(...what); };
  const back = hand(phone, { do: 'take-back', id: 'one' });
  await reached.promise;
  const passed = at.pass(2000);
  for (let step = 0; step < 300; step += 1) await null;
  go.resolve();
  await passed;
  assert.deepEqual(await back, { done: null });
  await phone.sight(true);
  assert.deepEqual([answerIn(phone), at.projects['returns']!.answers], [undefined, []]);
});

test('an answer whose key ended while a computer had it in its hands goes in once, for its agent may have it', async () => {
  const { at, phone, laptop } = await twoKeys(await house(['returns']));
  const { computer } = at.projects['returns']!;
  computer.loses = true;
  assert.deepEqual(await answers(at, laptop, 'one', answerTo(at, laptop, ROW.returns)), { done: null });
  await at.pass(12_000);
  await removes(at, phone, meIn(laptop).key);
  await at.pass(SOON);
  assert.equal(answerIn(phone).state, 'begun');
  computer.loses = false;
  for (const one of [phone, laptop]) await one.sight(false);
  await at.pass(3 * MINUTE);
  await phone.sight(true);
  assert.deepEqual([answerIn(phone).state, at.projects['returns']!.answers.length], ['arrived', 1]);
});

test('words to the coordinator that still lie at the desk when their key ends are not carried', async () => {
  const { at, phone, laptop } = await twoKeys(await house(['returns']));
  at.coordinator.silent = true;
  for (const [page, words] of [[laptop, 'Stop the returns portal.'], [phone, 'Hello.']] as const) {
    const text = deskText({ what: 'say', words, ...meIn(page), at: moment(at) });
    assert.deepEqual(await hand(page, { do: 'say', id: words, proof: { text, signed: await byFinger(at, page, text) } }), { done: null });
  }
  await removes(at, phone, meIn(laptop).key);
  at.coordinator.silent = false;
  await at.pass(30_000);
  assert.deepEqual(at.coordinator.got.map(({ text }) => text), ['Hello.']);
});

test('what a finger signed for a question that ended meanwhile goes nowhere, and signs no other text', async () => {
  const at = await house(['mail']);
  const page = await at.browser('Hanna Wilk');
  await page.write('say', 'Hello.');
  await page.press(page.buttons().find(({ act, value }) => act === 'send' && value === 'say')!);
  await page.go(ROW.mail);
  const { signWithFinger } = page.window;
  page.window.signWithFinger = async (...asked) => { const came = await signWithFinger(...asked); await at.projects['rates']!.ends(ROW.mail); await at.clock.pass(MINUTE); return came; };
  await page.press('sign');
  await at.pass(SOON);
  assert.deepEqual([page.state.finger, page.state.sending, at.projects['rates']!.answers], [null, [], []]);
  page.window.signWithFinger = signWithFinger;
  await page.press('close-ended');
  await page.write('say', 'What became of the mail?');
  await page.press(page.buttons().find(({ act, value }) => act === 'send' && value === 'say')!);
  await at.pass(12_000);
  assert.deepEqual(at.coordinator.got.map(({ text }) => text), ['Hello.', 'What became of the mail?']);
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
  const instead = async (id: string, item: string) => { const text = answerTo(at, page, item); return hand(page, { do: 'answer', id, about: null, instead: 'one', question: waiting(page, item), proof: { text, signed: await byFinger(at, page, text) } }); };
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
    assert.deepEqual(await hand(page, { do: 'answer', id: `of ${length}`, about: null, instead: null, question, proof: { text, signed: await byFinger(at, page, text) } }), said);
  }
});
