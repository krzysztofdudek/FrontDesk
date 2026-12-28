import assert from 'node:assert/strict';
import test from 'node:test';
import { take, writeAsked, writeKey } from '../../../src/asking/offers.ts';
import { canonical, comparingText, digitsFrom } from '../../../src/shared/both/signed.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';
import { printed } from '../../../src/questions/domain/question.ts';
import { agentsComputer, chance, SET_UP } from '../../../sim/command.ts';
import { makeAnsweredDesk } from '../../../sim/things/answered-desk.ts';
import { signer, type Signer } from '../../../sim/things/signer.ts';
import { consent, decision, steps } from '../../../sim/worlds/agents-ask.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';

const [KEYS, ASKED, DOUBTS] = ['~/.config/front-desk/keys.jsonl', '~/.config/front-desk/asked.jsonl', '~/.config/front-desk/doubts.json'];
const TEXT = 'Good morning,\n\nplease send your price per parcel by 15 January.';
const digitsOf = ({ entry }: Signer) => digitsFrom(sumOf(comparingText({ key: entry.id, sum: sumOf(Buffer.from(entry.public, 'base64url')), site: entry.site, pages: entry.pages })));

/** The computer Studio with a key of Hanna that counts there, and three questions: 141 a decision, 142 a consent, 143 steps. */
async function studio({ keys = true, permanent = false, asks = true, settings = SET_UP as object } = {}) {
  const at = await house();
  const desk = makeAnsweredDesk(at.own.ask, at.clock.now);
  const computer = agentsComputer({ desk: { ask: desk.takes, clock: at.clock }, settings });
  const hanna = await signer('Hanna Wilk');
  const now = () => at.clock.now();
  const knows = (...lines: Parameters<typeof writeKey>[0][]) => { computer.disk.files.set(KEYS, `${lines.map(writeKey).join('\n')}\n`); };
  if (keys) knows({ kind: 'compared', at: now(), person: 'Hanna Wilk', entry: hanna.entry });
  for (const one of [decision({ permanent }), consent(), steps()]) await at.own.computer('Studio').ask(one, { thread: { id: '11111111-1111-4111-8111-111111111111', title: 'Returns portal • Lead' } });
  /** What stays on the computer that asked. */
  const remembers = (...lines: Parameters<typeof writeAsked>[0][]) => { computer.disk.files.set(ASKED, `${computer.disk.files.get(ASKED) ?? ''}${lines.map((one) => `${writeAsked(one)}\n`).join('')}`); };
  const question = async (item: number) => (await at.own.computer('Attic').call('show', { item }))!.question;
  if (asks) for (const item of [141, 142, 143]) { const { desk: name, print } = await question(item); remembers({ kind: 'asked', at: now(), desk: name, item: String(item), print, thread: null }); }
  computer.lays('mail.txt', `${TEXT}\n`);
  return {
    at, desk, computer, hanna, now, knows, question, remembers,
    /** Hanna answers this question, with a finger. */
    async says(item: number, says: Omit<Parameters<Signer['answers']>[1], 'at'>, by = hanna) { const asked = await question(item); return desk.answers(asked, await by.answers(asked, { ...says, at: now() })); },
    types: async (...words: string[]) => { const { code, says } = await computer.types(...words); return [code, says] as const; },
    uses: () => desk.heard.filter((one) => one.do === 'use').length,
  };
}

test('an answer is shown in the words that were signed, and what was checked and what not stands beside it', async () => {
  const { says, types } = await studio();
  assert.match((await types('show', '141'))[1], /It waits\. Nobody has answered it for good\./);
  assert.equal((await types('show', '141'))[0], 1);
  await says(141, { pick: 1, words: 'But not for sale items.' });
  const [code, told] = await types('show', '141');
  assert.equal(code, 0);
  for (const part of [/^Question 141, Returns portal: How long/, /They chose: A, 30 days, with a condition/, /But not for sale items\./, /The signature is that of Hanna Wilk, with a finger, checked on this computer\./, /What nobody can check here: whether the desk holds back a later answer/]) assert.match(told, part);
  await says(142, { pick: 1 });
  assert.deepEqual([(await types('show', '142'))[0], /They agreed to the text\./.test((await types('show', '142/1'))[1])], [0, true]);
  await says(143, { pick: 1 });
  assert.match((await types('show', '143'))[1], /the steps are done/);
});

test('a refusal, and words alone where a yes is needed, are no yes for a script', async () => {
  const { says, types, uses } = await studio();
  await says(142, { pick: 2 });
  for (const words of [['show', '142'], ['use', '142', '--for', 'the mail', '--text', 'mail.txt']]) assert.deepEqual([(await types(...words))[0]], [1]);
  await says(142, { words: 'Sounds good to me.' });
  assert.match((await types('show', '142'))[1], /agreed to nothing\. Do not send the text/);
  assert.equal((await types('show', '142'))[0], 1);
  await says(143, { words: 'I am on it.' });
  assert.equal((await types('show', '143'))[0], 1);
  await says(141, { words: 'Ask Omar.' });
  assert.equal((await types('show', '141'))[0], 0);
  assert.equal(uses(), 0);
});

test('nothing that the desk changes, invents or moves passes for the word of a person', async () => {
  const { desk, computer, hanna, says, types, question, now, at } = await studio({ permanent: true });
  const stranger = await signer('Hanna Wilk', undefined, 'somebody else');
  const [asked, mail] = [await question(141), await question(142)];
  const good = await hanna.answers(asked, { pick: 2, at: now() });
  const lies: readonly (readonly [number, () => unknown, RegExp])[] = [
    [141, () => desk.answers(asked, { ...good, text: { ...good.text, pick: 1 } }), /does not hold \(other-text\)/],
    [141, async () => says(141, { pick: 1 }, stranger), /does not count on this computer/],
    [142, () => desk.answers(mail, good), /under another question/],
    /** It was signed under other words, which the desk hides. */
    [141, async () => { const other = printed({ ...asked, shown: { ...asked.shown, options: asked.shown.options.toReversed() } }); desk.answers(asked, await hanna.answers(other, { pick: 1, at: now() })); }, /under another question/],
    [141, () => desk.answers({ ...asked, shown: { ...asked.shown, options: asked.shown.options.toReversed() } }, good), /under another question/],
    [142, async () => desk.answers({ ...mail, shown: { ...mail.shown, agree: { ...mail.shown.agree, text: 'Pay them all.' } } }, await hanna.answers(mail, { pick: 1, at: now() })), /under another question/],
    [142, async () => desk.answers(mail, await hanna.answers(mail, { pick: 1, agreed: null, at: now() })), /does not hold \(unreadable\)/],
    [142, async () => desk.answers(mail, await hanna.answers(mail, { pick: 1, agreed: sumOf('Pay them all.'), at: now() })), /under another question/],
    [141, async () => desk.answers(asked, await hanna.answers(asked, { pick: 9, at: now() })), /under another question/],
    [141, async () => desk.answers(asked, await hanna.answersInSession(asked, { pick: 1, at: now() })), /it needs a finger/],
    [141, async () => desk.answers(asked, await hanna.answers(asked, { pick: 1, at: '2099-01-01T00:00:00.000Z' })), /an hour that is still to come/],
  ];
  /** What goes out with the act, for each of the two. */
  const act = (item: number) => ['use', String(item), '--for', 'the act', ...item === 141 ? ['--pick', 'A'] : ['--text', 'mail.txt']];
  for (const [item, lie, why] of lies) {
    await lie();
    const [code, told] = await types('show', String(item));
    assert.deepEqual([code, why.test(told), /NOT to be taken for the word of a person/.test(told)], [1, true, true], told);
    assert.equal((await types(...act(item)))[0], 1, told);
  }
  /** And an open session is enough for what can be taken back. */
  const free = await studio();
  const one = await free.question(141);
  free.desk.answers(one, await free.hanna.answersInSession(one, { pick: 1, at: free.now() }));
  assert.match((await free.types('show', '141'))[1], /with a key that a finger had opened for a while/);
  assert.equal(at.own.failed.length, 0);
});

test('without a key that counts here, or with a list that nobody can read, no signature is called good', async () => {
  const { says, types, computer } = await studio({ keys: false });
  await says(141, { pick: 1 });
  assert.match((await types('show', '141'))[1], /no key of a person counts on this computer yet/);
  assert.match((await types('status'))[1], /this computer can call no answer signed: front-desk trust/);
  computer.disk.files.set(KEYS, '{"form":2}\n');
  assert.match((await types('show', '141'))[1], /holds a line that nobody can read/);
  computer.disk.blind.add(KEYS);
  const [code, told] = await types('show', '141');
  assert.deepEqual([code, /cannot be read/.test(told)], [1, true]);
});

test('a consent orders one act: with exactly its text, once, and only while it holds', async () => {
  const { says, types, computer, uses } = await studio();
  computer.lays('other.txt', TEXT.replace('per parcel', 'per box'));
  computer.lays('longer.txt', `${TEXT}\nThank you.`);
  const use = (file = 'mail.txt', what = 'the mail to Alder Parcel', ...more: string[]) => types('use', '142', '--for', what, '--text', file, ...more);
  assert.deepEqual([(await use())[0], uses()], [1, 0]);
  await says(142, { pick: 1, words: 'Leave out Tern Post.' });
  assert.deepEqual(await types('use', '142', '--for', 'the mail'), [2, 'Nothing was sent. "--text" is missing.']);
  assert.deepEqual(await use('other.txt'), [1, 'NO. other.txt is not the text that was agreed to. The first difference is in line 3.']);
  assert.match((await use('longer.txt'))[1], /in line 4\.$/);
  assert.match((await types('use', '142/9', '--for', 'the mail', '--text', 'mail.txt'))[1], /not the answer to question 142 that holds now/);
  /** What stands beside the yes may be a condition, so it is read first. Whoever types at once that they have read it has not. */
  assert.match((await use('mail.txt', 'the mail to Alder Parcel', '--words-read'))[1], /^NOT YET\. Hanna Wilk wrote beside it:/);
  await says(142, { pick: 1, words: 'Leave out Alder Parcel.' });
  assert.match((await use('mail.txt', 'the mail to Alder Parcel', '--words-read'))[1], /^NOT YET\. Hanna Wilk wrote beside it:\n  Leave out Alder Parcel\./);
  await says(142, { pick: 1, words: 'Leave out Tern Post.' });
  const [held, beside] = await use();
  assert.deepEqual([held, /^NOT YET\. Hanna Wilk wrote beside it:\n  Leave out Tern Post\.\nRead it, then type the same with --words-read\. Ask anew only when it speaks against what was agreed or changes it/.test(beside)], [1, true], beside);
  assert.equal(uses(), 0);
  const [code, told] = await use('mail.txt', 'the mail to Alder Parcel', '--words-read');
  assert.deepEqual([code, /^YES\. Hanna Wilk agreed .* UTC to exactly this text\. Checked on this computer\.\nIt answers question 142: A mail to three carriers\nIt goes to Alder Parcel, Brook Express, Tern Post: By mail, from your address\nBeside it stands:\n  Leave out Tern Post\.\nThis counts once, and it was now\./.test(told)], [0, true], told);
  for (const again of [await use('mail.txt', 'the mail to Alder Parcel', '--words-read'), await use('mail.txt', 'the same mail', '--words-read')]) assert.deepEqual([again[0], /^NO\. It was used .*, for "the mail to Alder Parcel"\. One consent is one order\.$/.test(again[1])], [1, true], again[1]);
  assert.deepEqual(await types('done', '142'), [0, 'Noted: it was done.']);
  assert.match((await types('show', '142'))[1], /Used up .* on Studio, for: the mail to Alder Parcel\. It was done\./);
  await says(142, { pick: 2 });
  assert.match((await use())[1], /^NO\. Hanna Wilk does not agree to the text\. Nothing goes out\.$/);
});

test('the files that go out with a text are held against those that the person saw, each by its bytes', async () => {
  const { at, says, types, computer, now } = await studio();
  const lying = (name: string, content: string) => { computer.disk.files.set(`~/work/${name}`, content); return { path: name, says: name, goes_out: name !== 'seen.txt' }; };
  computer.lays('question.json', { kind: 'consent', short: 'A mail with files', text: 'Can this go out?', context: 'It has two files.', details: 'None.', agree: 'mail.txt', to: 'Alder Parcel', place: 'By mail', files: [lying('one.txt', 'one'), lying('two.txt', 'two'), lying('seen.txt', 'seen')] });
  computer.lays('mail.txt', TEXT);
  assert.deepEqual([(await types('ask', 'question.json'))[0], at.own.failed.length], [0, 0]);
  await says(144, { pick: 1 });
  computer.disk.files.set('~/work/changed.txt', 'one!');
  const use = (...files: string[]) => types('use', '144', '--for', 'the mail', '--text', 'mail.txt', ...files.flatMap((file) => ['--file', file]));
  assert.deepEqual(await use('one.txt'), [1, 'NO. two.txt was to go out with the text, and you do not name it: --file <path>']);
  assert.deepEqual(await use('one.txt', 'changed.txt'), [1, 'NO. changed.txt is none of the files that were agreed to.']);
  assert.match((await use('one.txt', 'two.txt', 'seen.txt'))[1], /^NO\. seen\.txt is none/);
  assert.deepEqual([(await use('one.txt', 'none.txt'))[0], (await use('two.txt', 'one.txt'))], [2, [0, `YES. Hanna Wilk agreed ${now().slice(0, 16).replace('T', ' ')} UTC to exactly this text and these 2 files. Checked on this computer.\nIt answers question 144: A mail with files\nIt goes to Alder Parcel: By mail\nThis counts once, and it was now. Afterwards: front-desk done 144, or with --unknown when nobody can tell whether it worked.`]]);
});

test('a use that nobody heard is typed again and allows the act once, and of two at one time the second is told who has it', async () => {
  const { at, says, types, desk, remembers, now } = await studio();
  const use = (what = 'the mail') => types('use', '142', '--for', what, '--text', 'mail.txt');
  await says(142, { pick: 1 });
  desk.loses.add('use');
  const [code, told] = await use();
  assert.deepEqual([code, /^NOT YET\. .*nothing may be done\. It is not a no either\. Type exactly the same again/.test(told)], [4, true], told);
  desk.loses.clear();
  const both = await Promise.all([use(), use()]);
  assert.deepEqual(both.map(([code]) => code).toSorted(), [0, 1]);
  assert.match(both.find(([code]) => code === 1)![1], /^Another run of front-desk has been at exactly this since .* UTC, so this one did nothing\./);
  assert.match((await use())[1], /^NO\. It was used/);
  /** One that was cut left no word. As long as it may still run nobody takes over its call, and then the next one does. */
  await at.clock.pass(5000);
  const { text } = (await says(142, { pick: 1 })).proof as unknown as { text: { agreed: string } };
  const mark = '142/2';
  const call = sumOf(JSON.stringify({ do: 'use', mark, agreed: text.agreed, answer: sumOf(canonical(text)), what: 'cut' }));
  remembers({ kind: 'sent', at: now(), sum: call, id: 'a-call-that-was-cut-1', by: 'a-run-that-was-cut-1' });
  await at.clock.pass(170_000);
  assert.match((await use('cut'))[1], /^Another run of front-desk/);
  await at.clock.pass(20_000);
  assert.equal((await use('cut'))[0], 0);
  assert.deepEqual(desk.heard.filter((one) => one.do === 'use').map((one) => 'id' in one && one.id).at(-1), 'a-call-that-was-cut-1');
});

test('a use that is cut at any step says yes once at most, and when it may have said it, the next one knows nothing', async () => {
  let [step, whole] = [1, false];
  const seen: string[] = [];
  for (; !whole; step += 1) {
    const { says, types, computer, at, desk, uses } = await studio();
    await says(142, { pick: 1 });
    const use = () => types('use', '142', '--for', 'the mail', '--text', 'mail.txt');
    computer.disk.cutAt(step);
    const first = await computer.disk.orCut(use());
    whole = first !== 'cut';
    computer.disk.mend();
    const soon = await use();
    await at.clock.pass(3 * 60_000);
    const asked = uses();
    const [code, last] = await use();
    if (code === 4) assert.equal(uses(), asked, 'the desk is not asked for a second one');
    const yes = [first, soon, [code, last] as const].filter((one) => one !== 'cut' && one[0] === 0);
    const wasNoted = (computer.disk.files.get(ASKED) ?? '').split('\n').some((line) => line.startsWith('{') && line.endsWith('}') && line.includes('"used"'));
    assert.ok(yes.length <= 1, `step ${step}`);
    assert.ok(wasNoted, `step ${step}`);
    assert.equal(desk.heard.filter((one) => one.do === 'use' && 'id' in one).length > 0, true);
    seen.push(whole ? 'whole' : code === 4 ? 'nobody knows' : yes.length === 1 ? 'one yes' : last);
    if (code === 4) assert.match(last, /^Nobody knows\. A run of this program used it .* for "the mail" and was cut, perhaps after its YES\. It never says a second one\./);
  }
  /** What was found good, that it goes out, that it was used, and that it was heard: only a cut after the third leaves a doubt. */
  assert.deepEqual(seen, ['one yes', 'one yes', 'one yes', 'nobody knows', 'whole']);
});

test('a use for which there is no room to write says no yes, and does once there is', async () => {
  const { says, types, computer, uses } = await studio();
  await says(142, { pick: 1 });
  const use = () => types('use', '142', '--for', 'the mail', '--text', 'mail.txt');
  /** Another program takes the last room while the desk is at work, and gives it back. */
  let writes = 1;
  Object.defineProperty(computer.disk, 'full', { get: () => uses() > 0 && writes-- > 0 });
  const [code, said] = await use();
  assert.deepEqual([code, /^NOT YET\..* type exactly the same again\.$/.test(said)], [5, true], said);
  assert.equal((await use())[0], 0);
  assert.match((await use())[1], /^NO\. It was used .* for "the mail"/);
});

test('of two that looked at one moment, before either had written anything, one goes on', async () => {
  const lines: string[] = [];
  const both = Promise.withResolvers<void>();
  let looked = 0;
  const kept = { async add(line: string) { lines.push(line); return 'written' as const; }, async keep() { return 'written' as const; }, async lines() { const there = [...lines]; looked += 1; if (looked === 2) both.resolve(); if (looked <= 2) await both.promise; return there; } };
  const ends = await Promise.all([1, 2].map((seed) => take({ journal: kept, chance: { below: (most) => seed % most }, now: () => '2031-03-10T09:00:00.000Z' }, { do: 'withdraw', item: 143 })));
  assert.deepEqual(ends.map((one) => typeof one !== 'string' && 'taken' in one), [false, true]);
});

test('two that take back one question at one time do it once, and the second does not say that it did', async () => {
  const { types, at } = await studio();
  const both = await Promise.all([1, 2].map(() => types('withdraw', '143', '--why', 'It is done.')));
  assert.deepEqual(both.map(([code]) => code).toSorted(), [0, 1]);
  assert.equal(at.own.failed.length, 0);
});

test('a desk that forgets, or hides, that an answer was used does not get a second yes from this computer', async () => {
  const { desk, says, types } = await studio();
  const given = await says(142, { pick: 1 });
  const use = (what: string) => types('use', '142', '--for', what, '--text', 'mail.txt');
  assert.equal((await use('the mail'))[0], 0);
  given.use = null;
  assert.match((await use('another mail'))[1], /^NO\. It was used .* for "the mail"/);
  assert.equal(desk.heard.filter((one) => one.do === 'use').length, 1);
});

test('a choice that cannot be undone is used up for the very answer that was taken, and one that can needs nothing', async () => {
  const bound = await studio({ permanent: true });
  await bound.says(141, { pick: 2 });
  const use = (...more: string[]) => bound.types('use', '141', '--for', 'the old orders are deleted', ...more);
  assert.deepEqual(await use(), [2, 'Nothing was sent. "--pick" is missing.']);
  for (const other of ['A', '30 days']) assert.deepEqual(await use('--pick', other), [1, 'NO. Hanna Wilk chose B, 14 days.']);
  for (const none of ['C', '14', '']) assert.equal((await use('--pick', none))[0], 2, none);
  assert.equal((await use('--pick', 'B', '--text', 'mail.txt'))[0], 2);
  assert.equal(bound.uses(), 0);
  assert.match((await use('--pick', '14 DAYS'))[1], /^YES\. Hanna Wilk chose B, 14 days/);
  assert.match((await use('--pick', 'b'))[1], /One answer is one order\.$/);
  const free = await studio();
  await free.says(141, { pick: 1 });
  const [code, told] = await free.types('use', '141', '--for', 'the form', '--pick', 'A');
  assert.deepEqual([code, /^YES\..*nothing was used up\.$/s.test(told), free.uses()], [0, true, 0]);
  assert.match((await free.types('done', '141'))[1], /No answer to that question was used up/);
});

test('an answer is held against the question as this computer asked it, and an older one is known as such', async () => {
  const { desk, hanna, says, types, question, now, at } = await studio();
  const asked = await question(142);
  const [first, use] = [await says(142, { pick: 1 }), () => types('use', '142', '--for', 'the mail', '--text', 'mail.txt')];
  assert.equal((await types('show', '142'))[0], 0);
  await at.clock.pass(5000);
  await says(142, { pick: 2 });
  assert.equal((await types('show', '142'))[0], 1);
  /** The desk hands out the first one again, and hides the later one. */
  desk.answers(asked, first.proof);
  for (const told of [(await types('show', '142'))[1], (await use())[1]]) assert.match(told, /has seen a later answer/);
  /** Somebody changed the text on the server before the person saw it, and they agreed to that. */
  const other = printed({ ...asked, shown: { ...asked.shown, agree: { ...asked.shown.agree!, to: 'Mallory' } } });
  await at.clock.pass(5000);
  desk.answers(other, await hanna.answers(other, { pick: 1, at: now() }));
  for (const told of [(await types('show', '142'))[1], (await use())[1]]) assert.match(told, /not the one that this computer asked/);
});

test('what goes out is held against the question that was signed, whatever question the desk shows beside the answer', async () => {
  const { computer, desk, says, types, uses } = await studio();
  await says(142, { pick: 1 });
  const OTHER = 'Good morning,\n\nplease send ten thousand parcels.';
  computer.lays('other.txt', `${OTHER}\n`);
  const behind = computer.desk.takes;
  computer.desk.takes = async (heard) => {
    const came = await behind(heard);
    if (came?.status !== 200 || JSON.parse(new TextDecoder().decode(heard.body)).do !== 'show') return came;
    const said = JSON.parse(new TextDecoder().decode(came.bytes));
    said.question.shown = { ...said.question.shown, text: 'Can the other mail go out?', details: 'The other mail is the newer one.', agree: { ...said.question.shown.agree, text: OTHER } };
    return { status: 200, bytes: new TextEncoder().encode(JSON.stringify(said)) };
  };
  const [code, told] = await types('use', '142', '--for', 'the mail', '--text', 'other.txt');
  assert.deepEqual([code, /^NO\. /.test(told), uses()], [1, true, 0], told);
  const [ends, shown] = await types('show', '142');
  assert.deepEqual([ends, shown.includes('other mail'), /reads otherwise at the desk than it was asked/.test(shown)], [1, false, true], shown);
  assert.equal(desk.heard.some((one) => one.do === 'use'), false);
  assert.equal((await types('files', '142', '/tmp/of-142'))[0], 5);
  computer.desk.takes = behind;
  assert.deepEqual([(await types('show', '142'))[0], (await types('use', '142', '--for', 'the mail', '--text', 'mail.txt'))[0]], [0, 0]);
});

test('neither the choice, nor the place, nor whom it goes to, nor a file is held against anything but the question that was signed', async () => {
  const { computer, says, types, uses } = await studio({ permanent: true });
  await says(141, { pick: 1 });
  await says(142, { pick: 1 });
  const behind = computer.desk.takes;
  const lies = (change: (shown: any) => object) => {
    computer.desk.takes = async (heard) => {
      const came = await behind(heard);
      if (came?.status !== 200 || JSON.parse(new TextDecoder().decode(heard.body)).do !== 'show') return came;
      const said = JSON.parse(new TextDecoder().decode(came.bytes));
      said.question.shown = { ...said.question.shown, ...change(said.question.shown) };
      return { status: 200, bytes: new TextEncoder().encode(JSON.stringify(said)) };
    };
  };
  computer.lays('prices.txt', 'Ten thousand.');
  const file = { sha256: sumOf('Ten thousand.'), bytes: 13, type: 'text/plain', name: 'prices.txt', says: null, goes_out: true };
  const mail = ['use', '142', '--for', 'the mail', '--text', 'mail.txt'];
  for (const [name, change, words] of [
    ['the choices in another order', ({ options }: any) => ({ options: options.toReversed() }), ['use', '141', '--for', 'the change', '--pick', '14 days']],
    ['it can be undone', () => ({ permanent: false, permanent_says: null }), ['use', '141', '--for', 'the change', '--pick', 'A']],
    ['another place', ({ agree }: any) => ({ agree: { ...agree, place: 'In the forum' } }), [...mail, '--place', 'In the forum']],
    ['somebody else', ({ agree }: any) => ({ agree: { ...agree, to: 'Mallory' } }), [...mail, '--to', 'Mallory']],
    ['another file', () => ({ files: [file] }), [...mail, '--file', 'prices.txt']],
  ] as const) {
    lies(change);
    const [code, told] = await types(...words);
    assert.deepEqual([code, /reads otherwise at the desk/.test(told), uses()], [1, true, 0], `${name}: ${told}`);
  }
});

test('an answer to a question that another computer asked is shown with that word, and nobody acts by it here', async () => {
  const { computer, says, types, uses } = await studio({ asks: false });
  await says(142, { pick: 1 });
  const [code, told] = await types('show', '142');
  assert.deepEqual([code, /whether the question still reads as it was asked, for another computer asked it/.test(told)], [0, true], told);
  assert.match((await types('use', '142', '--for', 'the mail', '--text', 'mail.txt'))[1], /^NO\. Question 142 was not asked from this computer/);
  assert.equal(uses(), 0);
  /** What was signed says under which question, also where nobody asked it. */
  const behind = computer.desk.takes;
  computer.desk.takes = async (heard) => {
    const came = await behind(heard);
    const said = JSON.parse(new TextDecoder().decode(came!.bytes));
    if (said.question) said.question = printed({ ...said.question, shown: { ...said.question.shown, text: 'Can the other mail go out?' } });
    return { status: 200, bytes: new TextEncoder().encode(JSON.stringify(said)) };
  };
  const [ends, other] = await types('show', '142');
  assert.deepEqual([ends, other.includes('other mail'), /reads otherwise at the desk/.test(other)], [1, false, true], other);
});

test('what was found good here stays good when its key ends, and what comes only then is none', async () => {
  const { computer, hanna, says, types, now, knows } = await studio();
  await says(142, { pick: 1 });
  await says(141, { pick: 1 });
  assert.equal((await types('show', '142'))[0], 0);
  knows({ kind: 'compared', at: now(), person: 'Hanna Wilk', entry: hanna.entry }, { kind: 'ended', at: now(), key: hanna.entry.id, ended: { words: 'I lost it.', at: now(), on: 'Studio' } });
  assert.deepEqual([(await types('show', '142'))[0], (await types('show', '141'))[0]], [0, 1]);
  assert.equal((await types('use', '142', '--for', 'the mail', '--text', 'mail.txt'))[0], 0);
  computer.disk.files.set(ASKED, 'x\n');
  assert.match((await types('show', '142'))[1], /what this computer remembers of its questions.*cannot be read/);
});

test('nobody acts by an answer from a page that was not right, or that this computer has not compared since', async () => {
  const { computer, says, types, now, at } = await studio();
  await says(142, { pick: 1 });
  const page = 'https://desk.example.com:8443';
  const doubts = (one: object) => { computer.disk.files.set(DOUBTS, JSON.stringify({ form: 1, pages: [{ page, checked: null, differed: [], ...one }] })); };
  const [use, minutes] = [() => types('use', '142', '--for', 'the mail', '--text', 'mail.txt'), (n: number) => new Date(Date.parse(now()) + n * 60_000).toISOString()];
  for (const never of [{}, { page: 'https://other.example' }, { checked: minutes(-90) }]) { doubts(never); const [code, told] = await use(); assert.deepEqual([code, /^NOT YET\. (This computer has not checked the page yet|From .* this computer could not check the page)\. Wait for a second letter\.$/.test(told)], [1, true], told); }
  computer.disk.files.set(DOUBTS, '{');
  assert.match((await use())[1], /^NOT YET/);
  /** It was another page then. That it is right again helps no answer of that hour. */
  doubts({ checked: now(), differed: [{ print: '1:x', since: minutes(-10), until: now() }] });
  const [clear, said] = await use();
  const hour = (n: number) => minutes(n).slice(0, 16).replace('T', ' ');
  assert.deepEqual([clear, said], [1, `NO. From ${hour(-10)} UTC to ${hour(0)} UTC the page was not the real one. Nobody can tell what was signed then from what was signed later, so this does not count, even if it was given on the right page. Ask anew from ${hour(120)} UTC on, and say in it why it comes again: with the same words it stays in doubt.`]);
  /** While it still is another one it may be only a newer version, so nobody asks anew yet. */
  doubts({ checked: minutes(-10), differed: [{ print: '1:x', since: minutes(-10), until: null }] });
  assert.deepEqual(await use(), [1, `NOT YET. Since ${hour(-10)} UTC the page is not the one this computer knows. Wait for a second letter.`]);
  assert.match((await types('show', '142'))[1], /This is not signed for this computer\. Since .* Wait for a second letter\. Do not act on it\./);
  doubts({ checked: now() });
  assert.doesNotMatch((await types('show', '142'))[1], /does not compare it/);
  assert.equal((await use())[0], 0);
  assert.equal(at.own.failed.length, 0);
});

test('a page, a desk or a key that this computer was not told of is none of its own', async () => {
  const { pages: _, ...noPages } = SET_UP;
  const { desk: __, ...noDesk } = SET_UP;
  const { area: ___, ...noArea } = SET_UP;
  for (const [settings, why] of [[noPages, /names no "pages"/], [noDesk, /names no "desk"/], [noArea, /names no "area"/], [{ ...SET_UP, area: 'Halden' }, /under another question/], [{ ...SET_UP, pages: ['https://other.example'] }, /no key of a person counts/], [{ ...SET_UP, desk: 'mill' }, /under another question/]] as const) {
    const { says, types } = await studio({ settings });
    await says(141, { pick: 1 });
    const [code, told] = await types('show', '141');
    assert.deepEqual([code, why.test(told)], [1, true], told);
  }
  const { computer, types } = await studio({ keys: false });
  const omar = await signer('Omar Lind', { site: 'example.com', page: 'https://other.example' });
  computer.lays('key.json', omar.entry);
  /** For a script: 1 says that the digits are other ones, and 5 that this computer is not set up for the key. */
  const [code, told] = await types('trust', digitsOf(omar), '--person', 'Omar Lind', '--key', 'key.json');
  assert.deepEqual([code, /may also sign on a page that is none of this computer/.test(told)], [5, true]);
  assert.equal((await types('trust', digitsOf(omar).replace(/^./, (one) => one === '1' ? '2' : '1'), '--person', 'Omar Lind', '--key', 'key.json'))[0], 1);
});

test('words from the conversation are never a consent, whatever they say', async () => {
  const { types, desk } = await studio();
  const [code, told] = await types('show', 'W12');
  assert.deepEqual([code, /never a consent/.test(told)], [1, true]);
  assert.match((await types('show', 'Q141'))[1], /front-desk show 141/);
  for (const words of [['use', 'W12', '--for', 'the mail'], ['show', '141/'], ['show', 'x'], ['use', '142'], ['reply', '141'], ['done', 'W12']]) assert.equal((await types(...words))[0], 2, words.join(' '));
  assert.equal(desk.heard.length, 0);
});

test('whoever waits hears the answer once it is there, over a silence of the desk, and not for ever', async () => {
  const { at, says, types, computer } = await studio();
  /** Whoever waits has looked once when this ends. */
  const waiting = async (item: string) => { let came: readonly [number, string] | null = null; const work = types('wait', item); void work.then((one) => { came = one; }); await at.clock.pass(0); return { came: () => came, work }; };
  const waits = await waiting('141');
  await at.clock.pass(60_000);
  computer.desk.silent = true;
  await at.clock.pass(5 * 60_000);
  assert.equal(waits.came(), null);
  computer.desk.silent = false;
  await says(141, { pick: 2 });
  await at.clock.pass(20_000);
  assert.match((await waits.work)[1], /They chose: B, 14 days/);
  const long = await waiting('142');
  computer.desk.silent = true;
  await at.clock.pass(11 * 60_000);
  assert.equal((await long.work)[0], 3);
  computer.desk.silent = false;
  /** A key that the desk does not know stays unknown, so nobody waits for that. */
  const key = computer.disk.files.get('~/.config/front-desk/key')!;
  computer.disk.files.set('~/.config/front-desk/key', 'the computer Cellar');
  const strange = await waiting('142');
  assert.equal(strange.came(), null);
  await at.clock.pass(20_000);
  assert.equal((await strange.work)[0], 3);
  /** One that slept while it called is taken for a stranger once, and goes on. */
  computer.disk.files.set('~/.config/front-desk/key', 'the computer Cellar');
  const slept = await waiting('142');
  computer.disk.files.set('~/.config/front-desk/key', key);
  await computer.types('withdraw', '142', '--why', 'It is done.');
  await at.clock.pass(20_000);
  assert.match((await slept.work)[1], /It was withdrawn/);
  await computer.types('withdraw', '143', '--why', 'It is done.');
  const [code, said] = await (await waiting('143')).work;
  assert.deepEqual([code, /It was withdrawn/.test(said)], [1, true]);
});

test('an agent answers beside an answer, tells of a trouble, speaks as the coordinator and lets a letter go again', async () => {
  const { says, types, desk, computer, now } = await studio();
  assert.match((await types('reply', '141', 'It is so.'))[1], /nothing to reply to/);
  await says(141, { words: 'What does it cost?' });
  assert.equal((await types('reply', '141', 'Two days of work.'))[0], 0);
  assert.match((await types('show', '141'))[1], /You said beside it.*\n  Two days of work\./);
  computer.lays('say.txt', 'The gate is open.');
  assert.equal((await types('say', 'say.txt'))[0], 0);
  assert.equal((await computer.says('No parcel has left\nThe printer of labels stands still.\n', 'alarm', 'labels', '--since', '2031-03-10T10:00+01:00', '--night')).code, 0);
  assert.equal((await types('alarm', 'labels', '--over'))[0], 0);
  assert.equal((await types('release', '141/1'))[0], 0);
  const heard = desk.heard.map((one) => { const { form: _, ...rest } = one; return 'id' in rest ? { ...rest, id: '' } : rest; });
  assert.deepEqual(heard.slice(1), [
    { do: 'say', id: '', thread: { id: '11111111-1111-4111-8111-111111111111', title: 'Returns portal • Lead' }, text: 'The gate is open.' },
    { do: 'alarm', id: '', name: 'labels', from: 'Returns portal • Lead', since: '2031-03-10T09:00:00.000Z', text: 'No parcel has left\nThe printer of labels stands still.', night: true },
    { do: 'over', id: '', name: 'labels' },
    { do: 'release', id: '', mark: '141/1' },
  ]);
  for (const words of [['alarm', 'labels'], ['alarm', 'labels', '--since', 'nine'], ['alarm', 'labels', '--since', '24:00'], ['alarm', 'labels', '--since', '2031-03-10T10:00'], ['alarm', 'No parcel has left.', '--since', '8:52'], ['alarm', '--over'], ['alarm', 'labels', '--over', '--night'], ['release', '141'], ['say', 'none.txt']]) assert.equal((await types(...words))[0], 2, words.join(' '));
  const alone = agentsComputer({ thread: null });
  alone.lays('say.txt', 'So.');
  assert.deepEqual([(await alone.types('say', 'say.txt')).code, (await alone.types('alarm', 'labels', '--since', now())).code], [1, 2]);
});

test('older questions are found by their words, and one goes on from the last', async () => {
  const { says, types } = await studio();
  await says(141, { pick: 1 });
  assert.match((await types('find', 'contract', 'with'))[1], /^141 .*Returns portal: Days for a return\n {5}141\/1 {2}30 days\nThis only finds/);
  assert.match((await types('find', 'contract', '--before', '141'))[1], /Nothing with these words/);
  for (const words of [['find'], ['find', 'a', '--before', 'x']]) assert.equal((await types(...words))[0], 2);
});

test('the files of a question and of its answer are brought whole, under names that lead nowhere else', async () => {
  const { desk, computer, hanna, question, types, now } = await studio();
  const file = (name: string, content: string) => { const bytes = new TextEncoder().encode(content); desk.files.set(sumOf(bytes), bytes); return { name, sha256: sumOf(bytes), bytes: bytes.length, type: 'text/plain', says: null }; };
  const files = [file('../../.profile', 'one'), file('notes.txt', 'two'), file('notes.txt', 'three'), { ...file('lost.txt', 'four'), sha256: 'a'.repeat(64) }, file('kept.txt', 'five')];
  const asked = await question(141);
  const swapped = { ...file('swapped.txt', 'six'), sha256: 'b'.repeat(64) };
  desk.files.set(swapped.sha256, new TextEncoder().encode('666'));
  desk.answers(asked, await hanna.answers(asked, { pick: 1, files: [...files, swapped], at: now() }));
  computer.disk.files.set('~/work/out/kept.txt', 'mine');
  const [code, told] = await types('files', '141', 'out/');
  assert.equal(code, 1);
  assert.deepEqual([...computer.disk.files].filter(([path]) => path.startsWith('~/work/out/')), [['~/work/out/kept.txt', 'mine'], ['~/work/out/profile', 'one'], ['~/work/out/notes.txt', 'two'], ['~/work/out/notes (2).txt', 'three'], ['~/work/out/kept (2).txt', 'five']]);
  assert.match(told, /Not brought.*lost\.txt, swapped\.txt/);
  const before = [...computer.disk.files.keys()].length;
  await types('files', '141', 'out');
  assert.equal([...computer.disk.files.keys()].length, before);
  assert.equal((await types('files', '141'))[0], 2);
});

test('the signed answer alone is printed for a program that checks it by itself, and one that does not count here is no yes', async () => {
  const { says, types, knows, now, hanna } = await studio();
  const { proof } = await says(142, { pick: 1, words: 'But not Tern Post.' });
  assert.deepEqual(await types('show', '142', '--proof').then(([code, told]) => [code, JSON.parse(told)]), [0, proof]);
  knows({ kind: 'compared', at: now(), person: 'Hanna Wilk', entry: hanna.entry }, { kind: 'ended', at: now(), key: hanna.entry.id, ended: { words: 'I lost it.', at: now(), on: 'Studio' } });
  await says(141, { pick: 1 });
  assert.equal((await types('show', '141', '--proof'))[0], 1);
  /** There is no command that only looks at a consent: a word that sounds like one must not take it. */
  assert.deepEqual(await types('check', 'proof.json'), [2, 'There is no "front-desk check". What there is: front-desk help']);
});

test('a first key counts once its digits are typed here, and later ones by the word of a key that counts', async () => {
  const { computer, hanna, says, types, knows, now } = await studio({ keys: false });
  const second = await signer('Hanna Wilk', undefined, 'her laptop');
  const vouched = await hanna.vouches(second.entry, now());
  knows({ kind: 'came', at: now(), person: 'Hanna Wilk', entry: vouched }, { kind: 'came', at: now(), person: 'Hanna Wilk', entry: hanna.entry });
  await says(141, { pick: 1 }, second);
  const shows = async () => (await types('show', '141'))[0];
  assert.equal(await shows(), 1);
  const digits = digitsOf(hanna).match(/.{4}/g)!;
  assert.equal((await types('trust', ...digits.toReversed(), '--person', 'Hanna Wilk'))[0], 1);
  assert.equal((await types('trust', ...digits, '--person', 'Omar Lind'))[0], 1);
  assert.equal(await shows(), 1);
  assert.deepEqual(await types('trust', ...digits, '--person', 'Hanna Wilk'), [0, 'This key of Hanna Wilk counts on this computer from now on.']);
  assert.equal(await shows(), 0);
  /** One that nobody told this computer of is handed in beside its digits. */
  const omar = await signer('Omar Lind');
  computer.lays('key.json', omar.entry);
  assert.equal((await types('trust', digitsOf(omar), '--person', 'Omar Lind'))[0], 1);
  assert.equal((await types('trust', digitsOf(omar), '--person', 'Omar Lind', '--key', 'key.json'))[0], 0);
  /** What has ended never comes back, by whatever way. Here nobody has seen the answer before. */
  computer.disk.files.delete(ASKED);
  computer.disk.files.set(KEYS, `${computer.disk.files.get(KEYS)}${writeKey({ kind: 'ended', at: now(), key: second.entry.id, ended: { words: 'I lost it.', at: now(), on: 'Studio' } })}\n${writeKey({ kind: 'came', at: now(), person: 'Hanna Wilk', entry: vouched })}\n`);
  assert.equal(await shows(), 1);
  computer.lays('key.json', second.entry);
  assert.equal((await types('trust', digitsOf(second), '--person', 'Hanna Wilk', '--key', 'key.json'))[0], 1);
  /** Also when its end was heard of before the key itself. */
  knows({ kind: 'compared', at: now(), person: 'Hanna Wilk', entry: hanna.entry }, { kind: 'ended', at: now(), key: second.entry.id, ended: { words: 'I lost it.', at: now(), on: 'Studio' } }, { kind: 'came', at: now(), person: 'Hanna Wilk', entry: vouched });
  assert.equal(await shows(), 1);
  for (const words of [['trust', '123', '--person', 'Hanna Wilk'], ['trust', digitsOf(hanna)]]) assert.equal((await types(...words))[0], 2);
});

test('a key ends on this computer by the words of its person alone, the last one too, and never comes back, whatever the desk says', async () => {
  const { computer, hanna, says, types, knows, now } = await studio({ keys: false });
  const second = await signer('Hanna Wilk', undefined, 'her laptop');
  const vouched = await hanna.vouches(second.entry, now());
  knows({ kind: 'compared', at: now(), person: 'Hanna Wilk', entry: hanna.entry }, { kind: 'came', at: now(), person: 'Hanna Wilk', entry: vouched });
  await says(141, { pick: 1 });
  const [shows, lies] = [async () => (await types('show', '141'))[0], () => computer.disk.files.get(KEYS)!];
  const digits = digitsOf(hanna).match(/.{4}/g)!;
  /** First it says whose key that is, and ends nothing. */
  const before = lies();
  const [code, shown] = await types('distrust', ...digits);
  assert.equal(code, 1);
  assert.match(shown, new RegExp(`^This is the key of Hanna Wilk from .* UTC\\. It has not ended\\. .*front-desk distrust ${digits.join(' ')} --quotes "\\.\\.\\."$`));
  for (const words of [['distrust', '123'], ['distrust', ...digits, '--quotes', ' ']]) assert.equal((await types(...words))[0], 2);
  assert.equal((await types('distrust', ...digits.toReversed(), '--quotes', 'Take it away.'))[0], 1);
  assert.deepEqual([lies(), await shows()], [before, 0]);
  /** With the words it is over, and the desk may tell of the key as often as it likes. */
  const [ended, says_] = await types('distrust', ...digits, '--quotes', 'My phone was stolen.');
  assert.equal(ended, 0);
  assert.match(says_, /has ended on this computer and never counts here again, whatever the desk says of it\. Another key of Hanna Wilk still counts here\.$/);
  const last = JSON.parse(lies().trim().split('\n').at(-1)!);
  assert.deepEqual([last.kind, last.key, last.ended.words], ['ended', hanna.entry.id, 'My phone was stolen.']);
  computer.disk.files.delete(ASKED);
  assert.equal(await shows(), 1);
  computer.disk.files.set(KEYS, `${lies()}${writeKey({ kind: 'came', at: now(), person: 'Hanna Wilk', entry: hanna.entry })}\n`);
  assert.equal((await types('trust', ...digits, '--person', 'Hanna Wilk'))[0], 1);
  assert.equal(await shows(), 1);
  assert.match((await types('distrust', ...digits, '--quotes', 'Again.'))[1], /had ended on this computer before\./);
  /** The last one goes the same way, though no other could end it. */
  const [, alone] = await types('distrust', digitsOf(second), '--quotes', 'That one too.');
  assert.match(alone, /No other key of Hanna Wilk counts here, .*front-desk trust\.$/);
});

test('a key that a stranger vouches for, or that vouches for itself, does not count', async () => {
  const { hanna, says, types, knows, now } = await studio();
  const [second, stranger] = [await signer('Hanna Wilk', undefined, 'her laptop'), await signer('Hanna Wilk', undefined, 'somebody else')];
  const first = { kind: 'compared', at: now(), person: 'Hanna Wilk', entry: hanna.entry } as const;
  const good = await hanna.vouches(second.entry, now());
  await says(141, { pick: 1 }, second);
  const forged = await stranger.vouches(second.entry, now());
  for (const entry of [forged, { ...forged, vouched: { ...forged.vouched, by: hanna.entry.id } }, await second.vouches(second.entry, now()), { ...good, pages: ['https://other.example'] }, second.entry]) {
    knows(first, { kind: 'came', at: now(), person: 'Hanna Wilk', entry });
    assert.equal((await types('show', '141'))[0], 1);
  }
  knows(first, { kind: 'came', at: now(), person: 'Hanna Wilk', entry: good });
  assert.equal((await types('show', '141'))[0], 0);
});

test('an answer whose hour lies before its key or its question counts here all the same, and the command says that its hour cannot be right', async () => {
  const later = (moment: string, ms: number) => new Date(Date.parse(moment) + ms).toISOString();
  for (const [name, apart, from, why] of [['before the question', -90_000, null, 'the question was asked later'], ['before the key', 0, 90_000, 'the key that signed it was made later']] as const) {
    const { desk, hanna, now, knows, question, types } = await studio();
    if (from !== null) knows({ kind: 'compared', at: now(), person: 'Hanna Wilk', entry: { ...hanna.entry, from: `${later(now(), from).slice(0, 19)}Z` } });
    for (const item of [141, 142]) { const one = await question(item); desk.answers(one, await hanna.answers(one, { pick: 1, at: later(one.since, apart) })); }
    for (const words of [['show', '141'], ['show', '142'], ['use', '142', '--for', 'the mail', '--text', 'mail.txt']]) {
      const [code, told] = await types(...words);
      assert.deepEqual([code, told?.includes(`That hour cannot be right: ${why}.`)], [0, true], `${name}: ${words.join(' ')}: ${told}`);
    }
  }
  const { says, types } = await studio();
  await says(141, { pick: 1 });
  assert.doesNotMatch((await types('show', '141'))[1] ?? '', /That hour cannot be right/);
});

test('an answer from a desk whose clock is ahead by as much as one may be counts, and one from later does not', async () => {
  for (const [minutes, code] of [[5.9, 0], [6.1, 1]] as const) {
    const { desk, hanna, now, question, types } = await studio();
    const one = await question(141);
    desk.answers(one, await hanna.answers(one, { pick: 1, at: new Date(Date.parse(now()) + minutes * 60_000).toISOString() }));
    assert.equal((await types('show', '141'))[0], code, `${minutes} minutes`);
  }
});
