import assert from 'node:assert/strict';
import test from 'node:test';
import { type Browser } from '../../../sim/house.ts';
import { ASKS, ROW } from '../../../sim/worlds/hanna-asks.ts';
import { house, PAGE } from '../../../sim/worlds/hanna-house.ts';
import { answers, answerTo, byFinger, hand, knocks, madeOn, meIn, moment, waiting, waitsForDevice } from '../../../sim/past-the-page.ts';
import { deskText, endText, vouchText } from '../../../src/shared/both/signed.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';

const [SOON, MINUTE] = [2_000, 60_000];
const HALF = '\ud800';

/** Every way to put something odd in one place of what is handed in. */
function* oddOnes(good: object): Generator<[string, object]> {
  const paths = (one: unknown, path: string[] = []): string[][] => typeof one === 'object' && one !== null ? [...path.length ? [path] : [], ...Object.entries(one).flatMap(([name, value]) => paths(value, [...path, name]))] : [path];
  for (const path of paths(good)) for (const odd of [HALF, { toString: 1 }, null, 1e20]) {
    const copy = structuredClone(good) as any;
    path.slice(0, -1).reduce((on, name) => on[name], copy)[path.at(-1)!] = odd;
    yield [`${path.join('.')} is ${JSON.stringify(odd)}`, copy];
  }
}

test('whatever stands in any place of anything that is handed in, no door breaks, and the desk goes on for everybody', async () => {
  const at = await house(['returns']);
  const [hanna, omar] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind')];
  await waitsForDevice(hanna);
  const text = answerTo(at, omar, ROW.returns);
  const signed = { key: meIn(omar).key, proof: { authenticatorData: 'AAAA', clientDataJSON: 'e30', signature: 'AAAA' }, session: { public: 'AAAA', from: moment(at), until: moment(at, 60), signature: 'AAAA' } };
  const file = { sha256: '0'.repeat(64), bytes: 1, type: 'text/plain', name: 'a.txt', says: null };
  const vouched = { ...vouchText({ person: 'Omar Lind', key: 'AAAA', sum: '0'.repeat(64), site: at.site, pages: [PAGE], by: meIn(omar).key, at: moment(at) }), signed };
  const own = await madeOn(at, 'a stranger');
  const handed: Record<string, readonly object[]> = {
    'hand-in': [
      { do: 'answer', id: 'i', about: 1, instead: 'j', question: { desk: 'attic', item: ROW.returns, project: 'Returns portal', kind: 'decision', since: at.clock.now(), print: 'p', shown: { options: [] } }, proof: { text: { ...text, files: [file] }, signed } },
      { do: 'say', id: 'i', proof: { text, signed } }, { do: 'compare', digits: '1' }, { do: 'let-in', id: 'k', vouched }, { do: 'vouch', ...own, vouched },
      { do: 'end-key', end: { ...endText({ ...meIn(omar), by: meIn(omar).key, at: moment(at) }), signed } }, { do: 'call-me', device: { endpoint: 'https://push.example/a', keys: { p256dh: 'AAAA', auth: 'AAAA' } }, zone: 'Asia/Kathmandu' },
      { do: 'put-off', item: '999', until: 'computer' }, { do: 'bring-back', item: '999' }, { do: 'opened', id: 'x' }, { do: 'take-back', id: 'x' },
    ],
    look: [{ sum: 'x' }], piece: [{ sha256: '0'.repeat(64), from: 0, bytes: 10 }], ticket: [{ sha256: '0'.repeat(64) }],
  };
  let tried = 0;
  /** All odd ones of one call come at once, as from somebody who does not wait for a reply. */
  const atOnce = (good: object, tries: (what: string, odd: object) => Promise<void>) => Promise.all([...oddOnes(good)].map(([what, odd]) => tries(what, odd)));
  for (const [door, all] of Object.entries(handed)) for (const good of all) await atOnce(good, async (what, odd) => {
    const reply = await omar.asks(door, odd).catch((error: unknown) => error);
    assert.ok(reply && typeof reply === 'object' && 'status' in reply && [200, 404].includes(reply.status as number), `${door}: ${what}: ${reply}`);
    tried += 1;
  });
  await atOnce({ sha256: '0'.repeat(64), part: 0 }, async (what, odd) => { assert.ok('refused' in (await omar.asks('bring', `${JSON.stringify(odd)}\nhello`))!.said, what); });
  for (const [door, good] of [['ask-to-join', own], ['enter', { proof: { text, signed } }], ['enter', { key: 'k' }]] as const) await atOnce(good, async (what, odd) => { assert.equal(await knocks(at, door, odd, 'a stranger'), 404, `${door}: ${what}`); });
  /** Deeper than any program can follow by calling itself. */
  const deep = `{"do":${'['.repeat(100_000)}${']'.repeat(100_000)}}`;
  assert.equal(await knocks(at, 'ask-to-join', deep, 'a stranger'), 404);
  for (const door of ['hand-in', 'look', 'piece', 'ticket']) assert.ok([200, 404].includes((await omar.asks(door, deep))!.status), door);
  assert.ok(tried > 300);
  assert.deepEqual([at.own.failed, at.projects['returns']!.answers], [[], []]);
  const { person } = meIn(hanna);
  assert.deepEqual([await hand(hanna, { do: 'stop-waiting' }), await waitsForDevice(hanna), person], [{ done: null }, { done: null }, 'Hanna Wilk']);
  assert.equal(await knocks(at, 'ask-to-join', own, 'a stranger'), 200);
  assert.deepEqual(await answers(at, omar, 'good', text), { done: null });
});

test('a write that fails in a way nobody foresaw is one failure, and the next one goes on, in every book of the desk', async () => {
  const at = await house(['returns']);
  const hanna = await at.browser('Hanna Wilk');
  await hanna.room('more');
  await hanna.press('Notifications on this device');
  const words = deskText({ what: 'say', words: 'Hello.', ...meIn(hanna), at: moment(at) });
  const proof = { text: words, signed: await byFinger(at, hanna, words) };
  for (const what of [{ do: 'wait-for-device' }, { do: 'put-off', item: ROW.returns, until: 'computer' }, { do: 'say', id: 'one', proof }, { do: 'do-not-call' }]) {
    const { files } = at.disk;
    const put = files.set;
    let broke = 0;
    /** The line stands there, and nobody hears of it. */
    files.set = (name, text) => { broke += 1; files.set = put; files.set(name, text); throw new Error('a disk that nobody foresaw'); };
    await assert.rejects(hanna.asks('hand-in', what), /nobody foresaw/, what.do);
    assert.equal(broke, 1);
    assert.deepEqual(await hand(hanna, what), { done: null }, what.do);
  }
  assert.equal(at.disk.files.get('desk/talk.jsonl')!.trimEnd().split('\n').length, 1, 'the same words once');
});

test('an answer goes out also when a timer comes early, and when somebody sets the clock back in its ten seconds', async () => {
  const early = await house(['returns']);
  const page = await early.browser('Hanna Wilk');
  const { after } = early.clock;
  early.clock.after = (ms, what) => after(ms > SOON ? ms - 2 : ms, what);
  assert.deepEqual(await answers(early, page, 'one', answerTo(early, page, ROW.returns)), { done: null });
  await early.pass(9_000);
  assert.equal(early.projects['returns']!.answers.length, 0);
  await early.pass(2 * SOON);
  assert.equal(early.projects['returns']!.answers.length, 1);
  const back = await house(['returns']);
  const other = await back.browser('Hanna Wilk');
  assert.deepEqual(await answers(back, other, 'one', answerTo(back, other, ROW.returns)), { done: null });
  await back.pass(5_000);
  back.clock.set(new Date(Date.parse(back.clock.now()) - 60_000).toISOString());
  await back.pass(4_000);
  assert.equal(back.projects['returns']!.answers.length, 0);
  await back.pass(2 * SOON);
  assert.equal(back.projects['returns']!.answers.length, 1);
});

test('a service for the calls that fails in a way of its own is asked again, and holds up neither the questions nor an answer', async () => {
  const at = await house(['returns', 'mail']);
  const page = await at.browser('Hanna Wilk');
  await page.room('more');
  await page.press('Notifications on this device');
  Object.defineProperty(at.services, 'silent', { configurable: true, get() { throw new Error('a form nobody expected'); } });
  await page.sight(false);
  await at.projects['returns']!.ask(ASKS.label());
  await at.pass(5 * MINUTE);
  await page.sight(true);
  assert.ok(at.own.failed.length > 1, 'whoever failed is asked again');
  await answers(at, page, 'one', answerTo(at, page, ROW.returns));
  await at.pass(MINUTE);
  assert.equal(at.projects['returns']!.answers.length, 1);
});

test('nobody is taken off the list of calls by somebody who knows the address of their browser', async () => {
  const at = await house(['returns']);
  const [hanna, omar] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind')];
  await hanna.room('more');
  await hanna.press('Notifications on this device');
  const { endpoint, keys } = hanna.notices.place!;
  const list = () => at.disk.files.get('desk/calls.json');
  const before = list();
  assert.deepEqual(await hand(omar, { do: 'call-me', device: { endpoint, keys: { ...keys, auth: 'BBBBBBBBBBBBBBBBBBBBBA' } }, zone: 'Asia/Kathmandu' }), { refused: 'bad-call' });
  assert.equal(list(), before);
});

test('nobody puts other bytes in the place of a file that an answer names, and a piece has its size and its number', async () => {
  const at = await house(['returns']);
  const [hanna, omar] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind')];
  const sha256 = sumOf('the file');
  const brings = async (page: Browser, text: string, part: unknown = 0, sum = sha256) => (await page.asks('bring', `${JSON.stringify({ sha256: sum, part })}\n${text}`))!.said;
  assert.deepEqual(await brings(hanna, 'the file'), { done: null });
  const file = { sha256, bytes: 8, type: 'text/plain', name: 'a.txt', says: null };
  assert.deepEqual(await answers(at, hanna, 'one', answerTo(at, hanna, ROW.returns, { files: [file] })), { done: null });
  await brings(omar, 'other bytes');
  assert.equal(at.disk.files.get(`files/${sha256}.0`), 'the file');
  for (const [text, part] of [['x', 1000], ['x', -1], ['x', 0.5], ['x'.repeat(8_000_001), 0]] as const) assert.ok('refused' in await brings(omar, text, part, sumOf('another')), `${text.length} bytes as piece ${part}`);
  assert.equal(await knocks(at, 'bring', `${JSON.stringify({ sha256: sumOf('another'), part: 0 })}\nx`, 'a stranger'), 404);
  /** What Omar brought lies apart, where only he can name it. */
  assert.deepEqual([...at.disk.files].filter(([name]) => name.startsWith('files/')).map(([name, text]) => [name.replace(/(\.0)\.[\da-f]{16}$/, '$1 apart'), text]), [[`files/${sha256}.0`, 'the file'], [`files/${sha256}.0 apart`, 'other bytes']]);
});

test('one name stands for one answer: the same text again hears the same, and another one is refused', async () => {
  const at = await house(['returns']);
  const hanna = await at.browser('Hanna Wilk');
  const [question, one, other] = [waiting(hanna, ROW.returns), answerTo(at, hanna, ROW.returns), answerTo(at, hanna, ROW.returns, { pick: 2 })];
  assert.deepEqual([await answers(at, hanna, 'i', one), await answers(at, hanna, 'i', one), await answers(at, hanna, 'i', other)], [{ done: null }, { done: null }, { refused: 'bad-call' }]);
  /** A second later it is another answer, and the name is taken all the same. */
  const next = { ...other, at: moment(at, 1) };
  const under = async (id: string) => hand(hanna, { do: 'answer', id, about: null, instead: null, question, proof: { text: next, signed: await byFinger(at, hanna, next) } });
  assert.deepEqual([await under('i'), await under('x'.repeat(501)), await under('x'.repeat(500))], [{ refused: 'bad-call' }, { refused: 'bad-call' }, { done: null }]);
});

test('a file is given in pieces of one size at most, from its beginning on, and no door reads more than a page would say', async () => {
  const at = await house(['mail']);
  const hanna = await at.browser('Hanna Wilk');
  const [{ sha256 }] = waiting(hanna, ROW.mail).shown.files;
  const piece = async (from: unknown, bytes: unknown) => (await hanna.asks('piece', { sha256, from, bytes }))!.status;
  assert.deepEqual([await piece(0, 8_000_000), await piece(0, 8_000_001), await piece(-5, 10), await piece(0, 0), await piece(0, -1)], [200, 404, 404, 404, 404]);
  const { key } = meIn(hanna);
  assert.deepEqual([await knocks(at, 'enter', { key }, null), await knocks(at, 'enter', { key, more: 'x'.repeat(64_000) }, null)], [200, 404]);
});

test('what nobody has said cannot be opened, and nothing of it is written down', async () => {
  const at = await house(['returns']);
  const omar = await at.browser('Omar Lind');
  const before = JSON.stringify([...at.disk.files]);
  for (const id of ['no such news', 'x'.repeat(5000)]) assert.ok('refused' in await hand(omar, { do: 'opened', id }));
  assert.equal(JSON.stringify([...at.disk.files]), before);
});

test('a file whose bytes are not those that the question names is not opened', async () => {
  const at = await house(['mail']);
  const page = await at.browser('Hanna Wilk', 'computer');
  await page.go(ROW.mail);
  const [file] = waiting(page, ROW.mail).shown.files;
  const open = () => page.event({ what: 'press', act: 'open-file', value: file.sha256 });
  await open();
  assert.deepEqual(page.opened.map(({ name }) => name), [file.name]);
  at.disk.files.set(`files/${file.sha256}.0`, 'other bytes of the same length'.padEnd(file.bytes).slice(0, file.bytes));
  await open();
  assert.equal(page.opened.length, 1);
});
