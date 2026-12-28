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
const FINGER = 'Sign with your face and send';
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

test('when the page was only a newer version, a second letter says so, and the text may go out', async () => {
  const { at, thread, lies, item, use, studio } = await inDoubt();
  await at.pass(5 * MINUTE);
  assert.deepEqual([thread.got.length, (await use()).code], [1, 1]);
  lies({});
  await at.pass(COMES);
  assert.deepEqual(thread.got.slice(1), [[`[front-desk ${item}/2] Look first. The page was the real one, so the answer ${item}/1 to question ${item} counts.`, 'Can this mail go to three carriers?', 'They agreed to the text.', `You can go on, with front-desk use ${item}`, `To check it: front-desk show ${item}`].join('\n')]);
  assert.equal((await use()).code, 0);
  await at.own.start();
  await studio.carries();
  await at.pass(5 * MINUTE);
  assert.equal(thread.got.length, 2);
});

test('when the page was another one, the agent is told to ask anew, and not before an answer would count again', async () => {
  const { at, thread, lies, item, use, now } = await inDoubt();
  /** It was right again before she answered, on a page that she had opened while it was not. */
  const [since, until] = [130, 115].map((ago) => new Date(Date.parse(now()) - ago * MINUTE).toISOString()) as [string, string];
  lies({ differed: [{ since, until }] });
  await at.pass(4 * MINUTE);
  assert.equal(thread.got.length, 1);
  await at.pass(MINUTE + COMES);
  assert.equal(thread.got[1], [`[front-desk ${item}/2] Ask anew. The answer ${item}/1 to question ${item} does not count.`, 'Can this mail go to three carriers?', `From ${hour(since)} to ${hour(until)} the page was not the real one. Nobody can tell what was signed then from what was signed later, so this does not count, even if it was given on the right page.`, FORGETS(at.own.page, until), 'Ask it as a new question, and say in it why it comes again. With the same words it would be in doubt again.'].join('\n'));
  assert.equal((await use()).code, 1);
  await at.pass(5 * MINUTE);
  assert.equal(thread.got.length, 2);
});

test('the letter does not send anybody to their browser when a file of the page only stayed away', async () => {
  const { at, thread, lies, now } = await inDoubt();
  const [since, until] = [130, 115].map((ago) => new Date(Date.parse(now()) - ago * MINUTE).toISOString()) as [string, string];
  lies({ differed: [{ since, until, silent: true }] });
  await at.pass(5 * MINUTE + COMES);
  const { page } = at.own;
  assert.deepEqual([thread.got.length, /\] Ask anew\./.test(thread.got[1]!), thread.got[1]!.includes(FORGETS(page, until)), /\nFrom .* UTC to .* UTC a file of the page stayed away, so this computer could not check all of it\. Nobody can tell/.test(thread.got[1]!), thread.got[1]!.endsWith('say in it why it comes again.')], [2, true, false, true, true], thread.got[1]);
});

test('a computer that could not check the page says when it could, whatever the answer was', async () => {
  for (const [question, button, words, reads] of [
    [decision(), '30 days', null, /\nChosen: A, 30 days\nYou can go on\.\nTo check it/],
    [decision(), 'Send', 'Ask Omar.', /\nWords:\n  Ask Omar\.\nYou can go on\.\n/],
    [consent(), 'Do not send it', null, /\nThey refused the text\. Nothing goes out\.\nTo check it/],
  ] as const) {
    const its = await asked(question);
    its.lies({ checked: new Date(Date.parse(its.now()) - 3 * HOUR).toISOString() });
    await answers(its.at, its.page, its.item, button, words);
    await its.at.pass(GONE_OUT);
    assert.match(its.thread.got[0]!, /Not signed\. From .* could not check the page\./);
    its.lies({});
    await its.at.pass(COMES);
    assert.equal(its.thread.got.length, 2);
    assert.match(its.thread.got[1]!, /\] Look first\. The page was the real one/);
    assert.match(its.thread.got[1]!, reads);
  }
});

test('no second letter comes about an answer that was taken back, or to a question that reads otherwise now', async () => {
  for (const change of ['back', 'reworded'] as const) {
    const { at, thread, lies, item, types, studio, page, hands } = await (change === 'back' ? inDoubt() : inDoubt(decision(), '30 days'));
    if (change === 'back') assert.deepEqual(await hands({ do: 'take-back', id: page.state.given.log.findLast((one: { item?: string }) => one.item === item).id }), { done: null });
    else { const { files: _, agree: __, steps: ___, ...shown } = decision({ context: 'The form is new.' }); studio.lays('new.json', shown); assert.equal((await types('change', item, 'new.json')).code, 0); }
    await at.pass(COMES);
    const { length } = thread.got;
    lies({});
    await at.pass(3 * MINUTE);
    assert.deepEqual([length, thread.got.length], change === 'back' ? [2, 2] : [1, 1], change);
  }
});

test('a computer that is cut brings the second letter once, and one that doubts anew holds it back without holding up the others', async () => {
  const cut = await inDoubt();
  cut.studio.threads.next = 'loses';
  cut.lies({});
  await cut.at.pass(COMES);
  await cut.studio.carries();
  await cut.at.pass(5 * MINUTE);
  assert.equal(cut.thread.got.length, 2);

  const { at, thread, lies, item, page, asks, since } = await inDoubt();
  /** The letter is made, and before it can go in nobody knows the page any more. */
  thread.asks = true;
  lies({});
  await at.pass(COMES);
  lies({ differed: [{ since, until: null }] });
  thread.asks = false;
  await at.pass(COMES);
  const other = await asks(decision());
  await answers(at, page, other, '30 days');
  await at.pass(COMES);
  assert.deepEqual(thread.got.map((one) => /^\[front-desk (\S+)\]/.exec(one)?.[1]), [`${item}/1`, `${other}/1`]);
  lies({});
  await at.pass(COMES);
  assert.match(thread.got[2]!, new RegExp(`^\\[front-desk ${item}/2\\] Look first\\. The page was the real one`));
});

test('a second letter under which stands no signature that counts says nothing of what it holds', async () => {
  const { at, thread, lies: knows, studio } = await inDoubt();
  const behind = studio.desk.takes;
  studio.desk.takes = async (heard) => {
    const came = await behind(heard);
    if (JSON.parse(new TextDecoder().decode(heard.body)).do !== 'round' || came?.status !== 200) return came;
    const said = JSON.parse(new TextDecoder().decode(came.bytes)) as { letters: Letter[] };
    for (const one of said.letters) if (one.kind === 'clear') (one.answer.proof.text as { person: string }).person = 'Omar Lind';
    return { status: 200, bytes: new TextEncoder().encode(JSON.stringify(said)) };
  };
  knows({});
  await at.pass(COMES);
  assert.equal(thread.got.length, 2);
  assert.match(thread.got[1]!, /\] Look first\. The answer 141\/1 to question 141 still cannot be taken for theirs\./);
  assert.ok(!/go on|agreed|Omar/.test(thread.got[1]!), thread.got[1]);
});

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

test('nobody is told of a question that was brought back before the letter went, or that somebody put off for themselves alone', async () => {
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
  const other = await asked(consent());
  const omar = await other.at.browser('Omar Lind');
  const came = (await omar.asks('hand-in', { do: 'put-off', item: other.item, until: 'computer' }))!.said;
  await other.at.pass(COMES);
  assert.deepEqual([came, other.thread.got], [{ done: null }, []]);
});
