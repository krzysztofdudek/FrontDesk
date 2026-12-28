import assert from 'node:assert/strict';
import type { IncomingMessage, ServerResponse } from 'node:http';
import test, { type TestContext } from 'node:test';
import { invented } from '../../../sim/ports/asking/desk.ts';
import { makeDeskOfQuestions, type InventedDesk } from '../../../sim/things/desk-of-questions.ts';
import { deskAt } from '../../../src/asking/adapters/desk/https.ts';
import type { DeskLine } from '../../../src/asking/ports/desk.ts';
import { plainFor, proxied, serverFor } from '../../driver/page.ts';

const NOW = '2031-03-10T09:00:00.000Z';
function contract(side: string, make: (t: TestContext, desk: InventedDesk) => Promise<DeskLine>, { isAlone = false } = {}) {
  const named = `${side} desk: ${isAlone ? 'alone on this computer, ' : ''}`;
  const lineTo = (t: TestContext, more: Partial<InventedDesk> = {}) => make(t, { ...makeDeskOfQuestions(() => NOW), ...more });
  test(`${named}is up, and says what its clock shows`, async (t) => {
    assert.deepEqual(await (await lineTo(t)).health(), { at: NOW });
  });
  test(`${named}a call comes to its door with all that was sent, and the answer comes back with its number`, async (t) => {
    const came: unknown[] = [];
    const line = await lineTo(t, { takes: async ({ address, method, headers, body }) => { came.push([address, method, headers['front-desk-at'], new TextDecoder().decode(body)]); return { status: came.length === 1 ? 200 : 404, bytes: new TextEncoder().encode('taken') }; } });
    const sent = { headers: { 'front-desk-at': NOW }, body: new TextEncoder().encode('a call') };
    assert.deepEqual(await line.send('computer', sent), { status: 200, bytes: new TextEncoder().encode('taken') });
    assert.equal((await line.send('computer-bring', sent) as { status: number }).status, 404);
    assert.deepEqual(came, [['/computer', 'POST', NOW, 'a call'], ['/computer/bring', 'POST', NOW, 'a call']]);
  });
  test(`${named}a call to a desk that is silent, or falls silent over it, is never told as taken`, async (t) => {
    const sent = { headers: {}, body: new TextEncoder().encode('a call') };
    assert.equal(await (await lineTo(t, { silent: true })).send('computer', sent), 'could not ask');
    assert.equal(await (await lineTo(t, { takes: async () => null })).send('computer', sent), 'could not ask');
  });
  /** Nobody asks for a name or a certificate on the way to this computer itself. */
  if (!isAlone) test(`${named}a name that nobody has and a certificate that nobody vouches for are told apart from a desk that is off, and nothing goes there`, async (t) => {
    for (const lost of ['no such name', 'unknown certificate'] as const) {
      let calls = 0;
      const line = await lineTo(t, { lost, takes: async () => { calls += 1; return { status: 200, bytes: new Uint8Array() }; } });
      assert.equal(await line.health(), lost);
      assert.deepEqual([await line.send('computer', { headers: {}, body: new TextEncoder().encode('a call') }), calls], ['could not ask', 0]);
    }
  });
  test(`${named}silence is no answer, and neither is what no desk says`, async (t) => {
    assert.equal(await (await lineTo(t, { silent: true })).health(), 'could not ask');
    for (const odd of ['', 'hello', 'null', '[]', '{}', '{"at":"soon"}', '{"at":1}']) assert.equal(await (await lineTo(t, { odd })).health(), 'could not ask', odd);
  });
}
contract('simulated', async (_, desk) => invented(new Map([['https://desk.example.com', desk]]))('https://desk.example.com'));
const LIMITS = { limitMs: 10_000, largest: 1000 };
const answering = (desk: InventedDesk) => async (request: IncomingMessage, response: ServerResponse) => {
  const { url, method } = request;
  if (method === 'POST') {
    const body = new Uint8Array(Buffer.concat(await request.toArray()));
    const came = await desk.takes({ address: url ?? '', method, headers: request.headers as Record<string, string>, body });
    return came === null ? response.destroy() : response.writeHead(came.status).end(came.bytes);
  }
  const isHealth = url === '/health' && method === 'GET';
  response.writeHead(isHealth ? 200 : 404).end(isHealth ? desk.odd ?? JSON.stringify({ at: desk.now(), site: 'example.com' }) : '');
  return undefined;
};
contract('real', async (t, desk) => {
  const { page, close } = await serverFor(t, answering(desk), desk.lost === 'unknown certificate' ? { known: false } : {});
  if (desk.silent) await close();
  return deskAt(LIMITS)(desk.lost === 'no such name' ? 'https://desk.invalid' : page);
});
contract('real', async (t, desk) => {
  const { port, close } = await plainFor(t, answering(desk));
  if (desk.silent) await close();
  return deskAt(LIMITS)(`http://localhost:${port}`);
}, { isAlone: true });

test('real desk: a call to that of this computer goes to the desk itself, past a proxy and past another program at its second address', async (t) => {
  const says = (what: string) => (_: IncomingMessage, response: ServerResponse) => { response.end(what); };
  const desk = await plainFor(t, says(JSON.stringify({ at: NOW })));
  const [other, proxy] = [await plainFor(t, says('{}'), { at: '::1', port: desk.port }), await plainFor(t, says('{}'))];
  proxied(t, proxy.port);
  assert.deepEqual(await deskAt(LIMITS)(`http://localhost:${desk.port}`).health(), { at: NOW });
  assert.deepEqual([desk.asked, other.asked, proxy.asked], [[`localhost:${desk.port}/health`], [], []]);
});

test('real desk: nothing leaves without a certificate for any other name, however it is spelled', async (t) => {
  const { port, asked } = await plainFor(t, (_, response) => { response.end(JSON.stringify({ at: NOW })); });
  proxied(t, port);
  for (const page of [`http://127.0.0.1:${port}`, `http://desk.example.com:${port}`, `http://localhost.example.com:${port}`, 'http://localhost', `http://somebody@localhost:${port}`, `http://localhost:${port}@desk.example.com`, `http://[::1]:${port}`, `HTTP://LOCALHOST:${port}`]) {
    const line = deskAt(LIMITS)(page);
    assert.deepEqual([await line.health(), await line.send('computer', { headers: {}, body: new TextEncoder().encode('a call') })], ['could not ask', 'could not ask'], page);
  }
  assert.deepEqual(asked, []);
});

test('real desk: one that never ends its answer, or says too much, is silent', async (t) => {
  const never = await serverFor(t, (_, response) => { response.writeHead(200); response.write('{'); });
  assert.equal(await deskAt({ ...LIMITS, limitMs: 20 })(never.page).health(), 'could not ask');
  const long = await serverFor(t, (_, response) => { response.end(JSON.stringify({ at: NOW, more: 'a'.repeat(2000) })); });
  assert.equal(await deskAt(LIMITS)(long.page).health(), 'could not ask');
});

test('real desk: one that drops the first question whether it is up is asked once more, on a new connection', async (t) => {
  const sockets: unknown[] = [];
  const { page } = await serverFor(t, (request, response) => {
    sockets.push(request.socket);
    if (sockets.length === 1) return void response.destroy();
    response.end(JSON.stringify({ at: NOW }));
  });
  assert.deepEqual(await deskAt(LIMITS)(page).health(), { at: NOW });
  assert.deepEqual([sockets.length, sockets[0] === sockets[1]], [2, false]);
  sockets.length = 0;
  assert.deepEqual([await deskAt(LIMITS)(page).health(true), sockets.length], ['could not ask', 1], 'and only once where it is to be asked once');
});

test('real desk: one that answers nonsense has answered, and is not asked a second time', async (t) => {
  let asked = 0;
  const { page } = await serverFor(t, (_, response) => { asked += 1; response.end('hello'); });
  assert.deepEqual([await deskAt(LIMITS)(page).health(), asked], ['could not ask', 1]);
});
