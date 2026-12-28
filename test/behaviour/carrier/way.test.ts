import assert from 'node:assert/strict';
import test from 'node:test';
import { answers, GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { consent } from '../../../sim/worlds/agents-ask.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';

test('the whole way: an agent asks, a finger agrees, and the letter stands once in the thread that asked, where the text may go out once', async () => {
  const at = await house([]);
  const { carrier, thread, asks, types } = await studioIn(at);
  const page = await at.browser('Hanna Wilk');
  const item = await asks(consent());
  await answers(at, page, item, 'Sign with your face and send');
  const uses = () => types('use', item, '--for', 'the mail to three carriers', '--text', 'mail.txt');
  assert.deepEqual([(await uses()).code, thread.got], [1, []], 'for ten seconds it can be taken back');
  await at.pass(GONE_OUT);
  assert.equal(thread.got.length, 1);
  const [first = '', ...rest] = thread.got[0]!.split('\n');
  assert.match(first, new RegExp(`^\\[front-desk ${item}/1\\] Look first\\. Hanna Wilk answered question ${item}, `));
  assert.deepEqual(rest, ['Can this mail go to three carriers?', 'They agreed to the text.', `Just before it goes out: front-desk use ${item}`, `To check it: front-desk show ${item}`]);
  assert.deepEqual([page.state.given.log.find((one: { item?: string }) => one.item === item)?.state, carrier.status().trouble], ['arrived', null]);

  const used = await uses();
  assert.equal(used.code, 0, used.says);
  assert.match(used.says, /^YES\. Hanna Wilk agreed .* to exactly this text\./);
  assert.equal((await uses()).code, 1);
  await at.pass(3 * 60_000);
  assert.equal(thread.got.length, 1);
});

test('a letter whose page is in doubt says why it is not signed, and that nothing may be done before the second letter', async () => {
  const at = await house([]);
  const { studio, asks, thread } = await studioIn(at);
  const page = await at.browser('Hanna Wilk');
  const lies = (one: object) => studio.disk.files.set('~/.config/front-desk/doubts.json', JSON.stringify({ form: 1, pages: [{ page: at.own.page, checked: null, differed: [], ...one }] }));
  lies({ checked: at.clock.now() });
  const item = await asks(consent());
  await answers(at, page, item, 'Sign with your face and send');
  const since = at.clock.now();
  lies({ checked: since, differed: [{ print: '1:x', since, until: null }] });
  await at.pass(GONE_OUT);
  const said = thread.got[0]!.split('\n');
  assert.match(said[0]!, /\] Look first\. Hanna Wilk answered question/);
  const hour = `${since.slice(0, 16).replace('T', ' ')} UTC`;
  assert.deepEqual(said.slice(2), ['They agreed to the text.', `Not signed. Since ${hour} the page is not the one this computer knows.`, 'Nothing may be done yet. Wait for a second letter.', `To check it: front-desk show ${item}`]);
});

test('outside a thread the answer comes to whoever waits for it, and the person sees that it arrived', async () => {
  const at = await house([]);
  const { studio, carrier, asks } = await studioIn(at, { thread: null });
  const page = await at.browser('Hanna Wilk');
  const item = await asks(consent());
  const waits = studio.types('wait', item);
  await answers(at, page, item, 'Sign with your face and send');
  await at.pass(GONE_OUT + 13_000);
  const { code, says } = await waits;
  assert.deepEqual([code, /They agreed to the text\./.test(says ?? '')], [0, true], says ?? '');
  await at.pass(SOON);
  assert.deepEqual([page.state.given.log.find((one: { item?: string }) => one.item === item)?.state, carrier.status().trouble], ['arrived', null]);
});

test('outside a thread whoever only looks or acts has the answer as well, and in a thread a look keeps no letter away', async () => {
  for (const [name, words, thread] of [['show', [], null], ['use', ['--for', 'the mail', '--text', 'mail.txt'], null], ['show', [], undefined]] as const) {
    const at = await house([]);
    const its = await studioIn(at, { thread });
    const page = await at.browser('Hanna Wilk');
    const item = await its.asks(consent());
    const stateOf = () => page.state.given.log.find((one: { item?: string }) => one.item === item)?.state;
    await its.types(name, item, ...words);
    await answers(at, page, item, 'Sign with your face and send');
    if (thread !== null) its.thread.asks = true;
    await at.pass(GONE_OUT + SOON);
    const before = stateOf();
    assert.notEqual(before, 'arrived', 'nobody has read it yet');
    assert.equal((await its.types(name, item, ...words)).code, 0);
    await at.pass(SOON);
    assert.equal(stateOf(), thread === null ? 'arrived' : before, name);
    if (thread === null) continue;
    its.thread.asks = false;
    await at.pass(SOON);
    assert.deepEqual([its.thread.got.length, stateOf()], [1, 'arrived']);
  }
});

test('whoever waits for what another thread asked hears the answer, and that thread gets its letter all the same', async () => {
  const at = await house([]);
  const { studio, asks, thread } = await studioIn(at);
  const page = await at.browser('Hanna Wilk');
  const item = await asks(consent());
  const asked = studio.disk.files.get('~/.config/front-desk/asked.jsonl')!;
  assert.ok(asked.includes(thread.id));
  studio.disk.files.set('~/.config/front-desk/asked.jsonl', asked.replaceAll(thread.id, '22222222-2222-4222-8222-222222222222'));
  await answers(at, page, item, 'Sign with your face and send');
  /** The thread waits for an input in its own window, so the carrier comes after the one that waits. */
  thread.asks = true;
  const waits = studio.types('wait', item);
  await at.pass(GONE_OUT + 13_000);
  assert.deepEqual([(await waits).code, thread.got], [0, []]);
  thread.asks = false;
  await at.pass(SOON);
  assert.equal(thread.got.length, 1);
});
