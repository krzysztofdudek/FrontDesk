import assert from 'node:assert/strict';
import test from 'node:test';
import { answers, GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { signer } from '../../../sim/things/signer.ts';
import { consent, decision, steps } from '../../../sim/worlds/agents-ask.ts';
import { ROW } from '../../../sim/worlds/hanna-asks.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import { writeKey } from '../../../src/asking/offers.ts';

const MINUTE = 60_000;
const [COMPUTER, KEYS, DOUBTS, ASKED, BROUGHT] = ['~/.config/front-desk/computer.json', '~/.config/front-desk/keys.jsonl', '~/.config/front-desk/doubts.json', '~/.config/front-desk/asked.jsonl', '~/.config/front-desk/brought.jsonl'];
/** An agent has asked this, and Hanna has just pressed this button. */
async function answered(question = decision(), button = '30 days', more: Parameters<typeof studioIn>[1] = {}, words: string | null = null) {
  const at = await house([]);
  const its = await studioIn(at, more);
  const page = await at.browser('Hanna Wilk');
  const item = await its.asks(question);
  await answers(at, page, item, button, words);
  const stateOf = () => page.state.given.log.findLast((one: { item?: string }) => one.item === item)?.state;
  return { ...its, page, item, stateOf };
}

test('a letter begins with what comes next, and holds the question and the answer word for word', async () => {
  const cases: readonly (readonly [Parameters<typeof answered>, RegExp])[] = [
    [[decision(), '30 days'], /\] Act on it\. Hanna Wilk answered question 141, .* UTC\.\nHow long can a customer send things back\?\nChosen: A, 30 days\nTo check it: front-desk show 141$/],
    [[decision({ permanent: true, permanent_says: 'The form is printed today.' }), '30 days'], /\] Look first\..*\nChosen: A, 30 days\nJust before it is done: front-desk use 141\n/s],
    [[consent(), 'Do not send it'], /\] Act on it\..*\nThey refused the text\. Nothing goes out\./s],
    [[steps(), 'Done'], /\] Act on it\..*\nThe steps are done\./s],
    [[decision(), 'Send', {}, 'Ask Omar.'], /\] Act on the words\..*\nWords:\n  Ask Omar\.\nNothing was chosen\. If the words ask you something: front-desk reply 141 .*front-desk change 141 <file>/s],
    [[consent(), 'Send', {}, 'Leave out Tern Post.'], /\] Ask anew\..*\nWords:\n  Leave out Tern Post\.\nNothing was agreed to\. Mend the question by the words, then: front-desk change 141 <file>/s],
  ];
  for (const [given, reads] of cases) {
    const { at, thread } = await answered(...given);
    await at.pass(GONE_OUT);
    assert.equal(thread.got.length, 1);
    assert.match(thread.got[0]!, reads);
  }
});

test('a computer that is cut brings the letter once, and so does one whose words nobody can tell arrived', async () => {
  for (const [name, goesWrong, after] of [
    ['cut while it writes down that the answer is good', ({ studio }) => { studio.disk.cutAt(1); }, 1],
    ['taken by T3, and nobody heard', ({ studio }) => { studio.threads.next = 'loses'; }, 1],
    ['lost on the way to T3', ({ studio }) => { studio.threads.next = 'drops'; }, 0],
    ['refused by T3', ({ studio }) => { studio.threads.next = 'refuses'; }, 0],
  ] as readonly (readonly [string, (its: Awaited<ReturnType<typeof answered>>) => void, number])[]) {
    const its = await answered();
    const { at, studio, thread, stateOf, page } = its;
    goesWrong(its);
    await at.pass(GONE_OUT);
    assert.equal(studio.disk.isCut(), name.startsWith('cut'), name);
    if (after === 0) assert.deepEqual(thread.got, [], name);
    await studio.carries();
    await at.pass(4 * MINUTE);
    await page.sight(true);
    assert.deepEqual([thread.got.length, stateOf()], [1, 'arrived'], name);
  }
});

test('a letter that may still be on its way is written again only after two minutes', async () => {
  const { at, studio, thread } = await answered();
  studio.threads.next = 'drops';
  await at.pass(GONE_OUT);
  await at.pass(MINUTE + 30_000);
  assert.deepEqual(thread.got, []);
  await at.pass(MINUTE);
  assert.equal(thread.got.length, 1);
});

test('nothing is written into a thread that waits for an input itself, and the letter goes in after that', async () => {
  const { at, thread } = await answered();
  thread.asks = true;
  await at.pass(3 * MINUTE);
  assert.deepEqual(thread.got, []);
  thread.asks = false;
  await at.pass(SOON);
  assert.equal(thread.got.length, 1);
});

test('when the thread that asked is closed, the letter goes to the newest open one of the same lead in the same project, and to nobody else', async () => {
  const { at, studio, thread, page, item } = await answered();
  thread.isOpen = false;
  const [title, since] = [thread.title, '2031-03-10T08:30:00.000Z'];
  const others = [{ id: 'older' }, { id: 'of-another-project', project: 'depots', since: '2031-03-10T08:50:00.000Z' }, { id: 'a-helper', isOwn: false, since: '2031-03-10T08:51:00.000Z' }, { id: 'closed', isOpen: false, since: '2031-03-10T08:52:00.000Z' }].map((one) => studio.threads.opens({ title, since: '2031-03-10T08:10:00.000Z', ...one }));
  const newest = studio.threads.opens({ id: 'newest', title, since });
  await at.pass(GONE_OUT);
  assert.deepEqual([newest.got.length, thread.got, others.flatMap(({ got }) => got)], [1, [], []]);
  await page.sight(true);
  assert.equal(page.state.given.log.find((one: { item?: string }) => one.item === item).state, 'arrived');
});

test('a closed thread whose title is not that of a lead has no other in its place, and the answer waits until it is open again', async () => {
  const { at, studio, thread, stateOf, page } = await answered();
  studio.disk.files.set(COMPUTER, studio.disk.files.get(COMPUTER)!.replace(' • Lead', ' • Desk'));
  thread.isOpen = false;
  studio.threads.opens({ id: 'newest', title: thread.title });
  await at.pass(GONE_OUT);
  await page.sight(true);
  assert.deepEqual([studio.threads.all.flatMap(({ got }) => got), stateOf()], [[], 'begun']);
  thread.isOpen = true;
  await at.pass(MINUTE);
  assert.equal(thread.got.length, 1);
});

test('the invented computer of the other tests says of a letter what the carrier says, and nothing more', async () => {
  const saidOf = (at: Awaited<ReturnType<typeof house>>) => at.own.heard.filter(({ door }) => door === 'computer').map(({ asked }) => JSON.parse(new TextDecoder().decode(asked))).filter((one) => one.do === 'letter').map(({ became, by, thread }) => [became, by, thread !== null]);
  for (const isOpen of [true, false]) {
    const real = await answered();
    if (!isOpen) real.thread.isOpen = false;
    await real.at.pass(GONE_OUT);
    const at = await house(['returns']);
    const { computer } = at.projects['returns']!;
    computer.noThread = !isOpen;
    await answers(at, await at.browser('Hanna Wilk'), ROW.returns, '30 days');
    await at.pass(GONE_OUT);
    const [first] = saidOf(at);
    assert.equal(first?.[0], isOpen ? 'begun' : 'no-thread');
    assert.deepEqual(new Set(saidOf(at).map(String)), new Set(saidOf(real.at).map(String)));
  }
});

test('a letter that another program has begun is left to it, and whoever begins it second hears who has it', async () => {
  const { at, thread, item, stateOf } = await answered();
  const { own, clock } = at;
  const into = { id: thread.id, title: thread.title };
  const says = (by: string, became = 'begun') => own.computer('Studio').call('letter', { mark: `${item}/1`, became, by, thread: into, doubt: null } as never);
  thread.asks = true;
  await at.pass(GONE_OUT);
  assert.equal((await says('waits-1'))?.ok, true);
  const since = clock.now();
  thread.asks = false;
  await at.pass(5 * MINUTE);
  assert.deepEqual(thread.got, []);
  for (const became of ['begun', 'ended', 'no-thread']) {
    const came = await says('waits-2', became);
    assert.deepEqual([came?.refused, came?.['holder']], ['begun', { on: 'Studio', by: 'waits-1', since, thread: into }], became);
  }
  assert.deepEqual([(await says('waits-1', 'ended'))?.ok, (await says('waits-2'))?.refused, (await says('waits-1'))?.ok], [true, 'ended', true]);
  await at.pass(SOON);
  assert.equal(stateOf(), 'arrived', 'what has ended does not begin again');
});

test('a letter that another program began after the carrier got its list is left to that one', async () => {
  const { at, thread, item, lies } = await answered();
  thread.asks = true;
  await at.pass(GONE_OUT);
  assert.equal((await at.own.computer('Studio').call('letter', { mark: `${item}/1`, became: 'begun', by: 'waits-1', thread: null, doubt: null } as never))?.ok, true);
  lies((door, said) => { if (door === 'round') for (const one of said.letters) Object.assign(one.way, { state: 'waits', on: null, by: null }); });
  thread.asks = false;
  await at.pass(5 * MINUTE);
  assert.deepEqual(thread.got, []);
});

test('of two carriers on one computer the second does not start', async () => {
  const at = await house([]);
  const { studio } = await studioIn(at);
  studio.disk.held.set('~/.config/front-desk/letters.lock', {});
  assert.deepEqual((await studio.carries()).begun, { ok: false, refused: 'another-writer' });
});

test('an answer under a key that does not count here is told without a word of it, and is good once its digits were typed', async () => {
  const { at, thread, trust, types, item } = await answered(decision(), '14 days', { trusts: false }, 'Only for lamps.');
  await at.pass(GONE_OUT);
  const [letter = ''] = thread.got;
  assert.match(letter, /\] Look first\. Something came as an answer to question 141\.\nThis is NOT to be taken for the word of a person: no key of a person counts on this computer yet/);
  for (const word of ['Hanna', '14 days', 'lamps']) assert.ok(!letter.includes(word), word);
  await trust();
  assert.equal((await types('show', item)).code, 0);
});

test('a desk that somebody has changed brings nothing into a thread that a person did not sign', async () => {
  const cases: readonly (readonly [string, (letter: any) => void, RegExp | null])[] = [
    ['another pick', ({ answer }) => { answer.proof.text.pick = 2; }, /does not hold \(wrong-session-signature\)/],
    ['another question', ({ answer }) => { answer.question.shown.text = 'May everything be deleted?'; }, /stands under another question/],
    ['a question that nobody asked here', (letter) => { letter.mark = '190/1'; letter.answer.mark = '190/1'; }, null],
  ];
  for (const [name, change, reads] of cases) {
    const { at, thread, carrier, lies } = await answered();
    lies((what, said) => { if (what === 'round') for (const letter of said.letters) change(letter); });
    await at.pass(GONE_OUT);
    if (reads === null) { assert.deepEqual([thread.got, carrier.status().trouble], [[], 'no-asker'], name); continue; }
    assert.match(thread.got[0] ?? '', reads, name);
    assert.ok(!/Chosen|deleted|30 days/.test(thread.got[0] ?? ''), name);
  }
});

test('the end of a key that comes with an answer under it is taken in first', async () => {
  const { at, studio, thread, lies } = await answered();
  const page = at.own.page;
  const tablet = await signer('Hanna Wilk', { site: at.own.site, page }, 'tablet');
  studio.disk.files.set(KEYS, `${studio.disk.files.get(KEYS)}${writeKey({ kind: 'compared', at: at.clock.now(), person: 'Hanna Wilk', entry: tablet.entry })}\n`);
  const { made: { id, public: whole } } = at.own.keys[0]!;
  const ended = await tablet.ends({ id, public: whole, site: at.own.site, pages: [page], from: '2026-10-01T08:00:00Z' }, at.clock.now());
  lies((what, said) => { if (what === 'round' && said.letters.length > 0) said.keys = [{ person: 'Hanna Wilk', entry: ended }]; });
  await at.pass(GONE_OUT);
  assert.match(thread.got[0] ?? '', /Something came .*the key that signed it does not count on this computer: it has ended/s);
});

test('an older answer that comes once more after a newer one orders nothing', async () => {
  const { at, thread, page, item, lies } = await answered();
  let first: any = null;
  lies((what, said) => { if (what === 'round') { first ??= structuredClone(said.letters[0] ?? null); if (first && said.letters.length === 0 && thread.got.length === 2) said.letters.push({ ...structuredClone(first), mark: `${item}/9`, answer: { ...first.answer, mark: `${item}/9` } }); } });
  await at.pass(GONE_OUT);
  await page.sight(true);
  await page.press('change');
  await page.press('14 days');
  await at.pass(GONE_OUT);
  assert.match(thread.got[1] ?? '', /\] Act on this one\..*Chosen: B, 14 days\nIt replaces the answer of /s);
  await at.pass(MINUTE);
  for (const letter of thread.got.slice(2)) assert.match(letter, /\] Look first\. Something came .*has seen a later answer/s);
});

test('while the page is in doubt the letter goes all the same, and says that nothing may be done yet', async () => {
  for (const [question, button, reads] of [
    [consent(), 'Sign with your face and send', /\] Look first\..*They agreed to the text\.\nNot signed\. Since .* the page is not the one this computer knows\.\nNothing may be done yet\. Wait for a second letter\.\nTo check it/s],
    [decision(), '30 days', /\] Look first\..*Chosen: A, 30 days\nNot signed\. Since .*\nTo check it/s],
  ] as const) {
    const { at, studio, thread, carrier, types, item } = await answered(question, button);
    const [page, since] = [at.own.page, new Date(Date.parse(at.clock.now()) - MINUTE).toISOString()];
    studio.disk.files.set(DOUBTS, JSON.stringify({ form: 1, pages: [{ page, checked: since, differed: [{ print: `1:${'0'.repeat(64)}`, since, until: null }] }] }));
    await at.pass(GONE_OUT);
    assert.match(thread.got[0] ?? '', reads);
    assert.equal(carrier.status().trouble, null);
    assert.equal((await types('show', item)).code, 1);
  }
});

test('before the digits are typed the page and the letter say the same: nothing is done yet', async () => {
  const { at, page, thread } = await answered(decision(), '30 days', { trusts: false });
  await at.pass(GONE_OUT + SOON);
  assert.match(thread.got[0] ?? '', /\] Look first\..*no key of a person counts on this computer yet.*Do not act on it\./s);
  await at.pass(MINUTE);
  assert.ok(page.says('This waits for the digits of your key') && !page.says('works all the same'), page.lines().join('\n'));
});

test('when T3 cannot be reached, status says so before any letter waits, and no longer once it answers', async () => {
  const { at, studio, carrier, types } = await studioIn(await house([]));
  assert.equal((await types('status')).code, 0);
  studio.threads.silent = true;
  await studio.carries();
  const since = at.clock.now();
  await at.pass(SOON);
  const { code, says } = await types('status');
  assert.deepEqual([code, says.includes(`Since ${since.slice(0, 16).replace('T', ' ')} UTC no answer comes into a thread of this computer: the service finds no program t3 on its path, or cannot read ~/.t3/userdata.`)], [5, true], says);
  studio.threads.silent = false;
  await at.pass(MINUTE);
  assert.deepEqual([(await types('status')).code, carrier.status().trouble], [0, null]);
});

test('a computer that cannot do its part says why, and brings the letter when it can again', async () => {
  const cases: readonly (readonly [string, (its: Awaited<ReturnType<typeof answered>>) => () => void])[] = [
    ['no-answer', ({ studio }) => { studio.desk.silent = true; return () => { studio.desk.silent = false; }; }],
    ['no-memory', ({ studio }) => { studio.disk.blind.add(ASKED); return () => { studio.disk.blind.delete(ASKED); }; }],
    ['no-memory', ({ studio }) => { studio.disk.blind.add(BROUGHT); return () => { studio.disk.blind.delete(BROUGHT); }; }],
    ['no-memory', ({ studio }) => { studio.disk.files.set(BROUGHT, 'x\n'); return () => { studio.disk.files.delete(BROUGHT); }; }],
    ['closed-threads', ({ studio }) => { studio.threads.silent = true; return () => { studio.threads.silent = false; }; }],
    ['closed-list', ({ studio }) => { studio.disk.blind.add(KEYS); return () => { studio.disk.blind.clear(); }; }],
  ];
  for (const [trouble, breaks] of cases) {
    const its = await answered();
    const mends = breaks(its);
    await its.at.pass(GONE_OUT);
    assert.deepEqual([its.thread.got, its.carrier.status().trouble], [[], trouble]);
    mends();
    await its.at.pass(MINUTE);
    assert.deepEqual([its.thread.got.length, its.carrier.status()], [1, { trouble: null, since: null }], trouble);
  }
});
