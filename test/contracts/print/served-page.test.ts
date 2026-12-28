import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { invented } from '../../../sim/ports/print/served-page.ts';
import { askPage } from '../../../src/print/adapters/served-page/phone.ts';
import type { Served } from '../../../src/print/domain/page.ts';
import type { ServedPage } from '../../../src/print/ports/served-page.ts';
import { savedText } from '../../driver/folder.ts';
import { serverFor } from '../../driver/page.ts';

const LARGEST = 1000;
/** Longer than any answer here takes. */
const LIMIT = 10_000;
const bytesOf = (text: string) => new TextEncoder().encode(text);
const answerOf = (more: Partial<Served> = {}): Served => ({ status: 200, headers: [['content-type', 'text/css; charset=utf-8'], ['x-invented', '1']], bytes: bytesOf('a {}'), whole: true, ...more });

function contract(side: string, make: (t: TestContext, answer: Served | null, comes?: 'not the first time') => Promise<{ port: ServedPage; page: string }>) {
  const ask = async (t: TestContext, answer: Served | null) => { const { port, page } = await make(t, answer); return port.ask(page, '/look/page.css', LIMIT); };
  const given = async (t: TestContext, answer: Served) => { const came = await ask(t, answer); assert.ok(came !== 'could not ask'); return came; };
  test(`${side} served-page: gives the status, every byte and every header, also one that nobody knows`, async (t) => {
    const came = await given(t, answerOf({ bytes: Uint8Array.from({ length: 256 }, (_, byte) => byte) }));
    assert.deepEqual([came.status, came.whole, [...came.bytes]], [200, true, Array.from({ length: 256 }, (_, byte) => byte)]);
    for (const [name, value] of answerOf().headers) assert.equal(new Map(came.headers).get(name), value);
    for (const [name] of came.headers) assert.match(name, /^[a-z-]+$/, 'a name and no value');
  });
  test(`${side} served-page: an answer that says no, or sends elsewhere, is an answer`, async (t) => {
    for (const status of [404, 500, 502]) assert.equal((await given(t, answerOf({ status }))).status, status);
    const sent = await given(t, answerOf({ status: 302, headers: [['location', '/elsewhere']], bytes: bytesOf('') }));
    assert.deepEqual([sent.status, new Map(sent.headers).get('location')], [302, '/elsewhere']);
  });
  test(`${side} served-page: only 502 is the word of the network's program: any other answer without a byte is one`, async (t) => {
    for (const status of [200, 500, 503]) assert.equal((await given(t, answerOf({ status, headers: [], bytes: bytesOf('') }))).status, status);
  });
  test(`${side} served-page: reads no more than the largest size, and says so`, async (t) => {
    assert.equal((await given(t, answerOf({ bytes: new Uint8Array(LARGEST) }))).whole, true);
    const cut = await given(t, answerOf({ bytes: new Uint8Array(LARGEST + 1) }));
    assert.deepEqual([cut.whole, cut.bytes.length], [false, LARGEST]);
  });
  test(`${side} served-page: an answer that takes longer than whoever asks gives it is none, and the next one is looked at anew`, async (t) => {
    const { port, page } = await make(t, answerOf(), 'not the first time');
    assert.equal(await port.ask(page, '/look/page.css', 20), 'could not ask');
    assert.notEqual(await port.ask(page, '/look/page.css', LIMIT), 'could not ask');
  });
  test(`${side} served-page: silence, and the empty 502 of the network's program when the service is down, are no answer`, async (t) => {
    assert.equal(await ask(t, null), 'could not ask');
    assert.equal(await ask(t, answerOf({ status: 502, headers: [], bytes: bytesOf('') })), 'could not ask');
  });
}

contract('simulated', async (_, answer, comes, asked = [Infinity]) => ({ port: invented(new Map([['https://attic.hanna.example', { answer: () => answer, slow: () => comes ? asked.pop() ?? 0 : 0 }]]), { largest: LARGEST }), page: 'https://attic.hanna.example' }));
contract('real', async (t, answer, comes) => {
  let isHeld = comes === 'not the first time';
  const { page, close } = await serverFor(t, (_, response) => { if (isHeld) { isHeld = false; return; } response.writeHead(answer?.status ?? 0, answer?.headers.map(([name, value]) => [name, value])); response.end(answer?.bytes); });
  if (answer === null) await close();
  return { port: askPage(LARGEST), page };
});

test('real served-page: every request is the one that the browser of a phone sends for that file, and nothing more', async (t) => {
  const saved = JSON.parse(await savedText('print/phone/1.json')) as { origin: string; requests: Readonly<Record<string, Readonly<Record<string, string>>>> };
  const seen: Record<string, unknown> = {};
  const { page } = await serverFor(t, ({ url, headers }, response) => { const { host: _, connection: __, ...said } = headers; seen[url ?? ''] = said; response.end(); });
  for (const address of Object.keys(saved.requests)) await askPage(LARGEST).ask(page, address, LIMIT);
  assert.deepEqual(seen, Object.fromEntries(Object.entries(saved.requests).map(([address, said]) => [address, { ...said, ...(said['origin'] === saved.origin ? { origin: page } : {}) }])));
});

test('real served-page: a header that comes twice, and one that comes ahead of the answer, are both given', async (t) => {
  const { page } = await serverFor(t, (_, response) => {
    response.writeEarlyHints({ link: '</other.js>; rel=preload; as=script' }, () => { response.writeHead(200, ['x-invented', '1', 'x-invented', '2']); response.end(); });
  });
  const came = await askPage(LARGEST).ask(page, '/', LIMIT);
  assert.ok(came !== 'could not ask');
  assert.deepEqual(came.headers.filter(([name]) => ['link', 'x-invented'].includes(name)), [['link', '</other.js>; rel=preload; as=script'], ['x-invented', '1'], ['x-invented', '2']]);
});

test('real served-page: a computer that cannot prove its name is no page', async (t) => {
  let asked = 0;
  const { page } = await serverFor(t, (_, response) => { asked += 1; response.end(); }, { known: false });
  assert.deepEqual([await askPage(LARGEST).ask(page, '/', LIMIT), asked], ['could not ask', 0]);
});

test('real served-page: nothing but the limit of whoever asks ends an answer, also when that is two minutes', async (t) => {
  const { page } = await serverFor(t, (_, response) => { response.end(); });
  const limit = t.mock.method(AbortSignal, 'timeout');
  for (const ms of [20_000, 120_000]) assert.notEqual(await askPage(LARGEST).ask(page, '/', ms), 'could not ask');
  assert.deepEqual(limit.mock.calls.map((one) => one.arguments), [[20_000], [120_000]]);
});

test('real served-page: an answer that never ends is cut by the limit', async (t) => {
  const { page } = await serverFor(t, (_, response) => { response.writeHead(200); response.write('a'); });
  assert.equal(await askPage(LARGEST).ask(page, '/', 20), 'could not ask');
});

test('real served-page: an answer that never said its length and is cut by the limit is no answer, however good its first bytes', async (t) => {
  const { page } = await serverFor(t, ({ socket }) => { socket.write('HTTP/1.1 200 OK\r\ncontent-type: text/css; charset=utf-8\r\n\r\na {}'); });
  assert.equal(await askPage(LARGEST).ask(page, '/look/page.css', 100), 'could not ask');
});

test('real served-page: of an answer without an end it reads the largest size, and does not wait for the limit', async (t) => {
  const { page } = await serverFor(t, (_, response) => { const more = (failed?: Error | null) => { if (!failed) response.write('a'.repeat(400), more); }; more(); });
  const came = await askPage(LARGEST).ask(page, '/', LIMIT);
  assert.ok(came !== 'could not ask');
  assert.deepEqual([came.whole, came.bytes.length], [false, LARGEST]);
});

test('real served-page: a byte more that comes later than the largest size is seen', async (t) => {
  const { page } = await serverFor(t, (_, response) => { response.writeHead(200); response.write('a'.repeat(LARGEST), () => { response.end('a'); }); });
  const came = await askPage(LARGEST).ask(page, '/', LIMIT);
  assert.ok(came !== 'could not ask');
  assert.deepEqual([came.whole, came.bytes.length], [false, LARGEST]);
});

test('real served-page: another way to talk is no answer, and neither is a server that says "soon" for ever', async (t) => {
  const SOON = `HTTP/1.1 103 Early Hints\r\nx-invented: ${'1'.repeat(100)}\r\n\r\n`;
  for (const text of ['HTTP/1.1 101 Switching Protocols\r\nupgrade: x\r\nconnection: upgrade\r\n\r\n', `${SOON.repeat(20)}HTTP/1.1 200 OK\r\ncontent-length: 0\r\n\r\n`, 'hello\r\n\r\n']) {
    const { page } = await serverFor(t, ({ socket }) => { socket.write(text); });
    assert.equal(await askPage(LARGEST).ask(page, '/', LIMIT), 'could not ask', text.slice(0, 40));
  }
});
