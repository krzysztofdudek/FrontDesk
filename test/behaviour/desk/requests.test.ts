import assert from 'node:assert/strict';
import test from 'node:test';
import { pairFor, request } from '../../../sim/house.ts';
import { house, PAGE } from '../../../sim/worlds/hanna-house.ts';
import { overTheNetwork, sends } from '../../../sim/past-the-page.ts';
import * as log from '../../../src/words/typed/service.ts';
import { partsNamed } from '../../../src/page/state/parts.js';

const KB = new Uint8Array(1000);
const times = <One>(n: number, one: One) => Array.from({ length: n }, () => one);
const CHUNKED = { 'transfer-encoding': 'chunked' };

test('of whoever is not known a few kilobytes are taken in, whatever the request says of itself, and then its connection ends', async () => {
  const at = await house(['returns']);
  const takes = overTheNetwork(at);
  const each: Record<string, string>[] = [CHUNKED, { ...CHUNKED, 'front-desk-device': 'a stranger' }, { 'content-length': '7000' }];
  for (const headers of each) {
    const one = sends(takes, { address: '/computer', headers, parts: times(9000, KB) });
    await one.ends;
    assert.deepEqual([one.isCut, one.status, one.read], [true, null, 9]);
  }
  const told = sends(takes, { address: '/computer/bring', headers: { 'content-length': '8001' }, parts: times(9, KB) });
  await told.ends;
  assert.deepEqual([told.isCut, told.status, told.read], [true, null, 0]);
  const small = sends(takes, { address: '/computer', headers: { ...CHUNKED, 'front-desk-device': 'a stranger' }, parts: times(8, KB) });
  await small.ends;
  assert.deepEqual([small.isCut, small.status], [false, 404]);
});

test('only so many strangers send at a time, and one who does not come to an end gives the place back', async () => {
  const at = await house(['returns']);
  const takes = overTheNetwork(at);
  const last = Promise.withResolvers<Uint8Array>();
  const slow = times(40, 0).map(() => sends(takes, { address: '/computer', headers: CHUNKED, parts: [KB, last.promise] }));
  const more = sends(takes, { address: '/computer', headers: CHUNKED, parts: [KB] });
  await more.ends;
  assert.deepEqual([more.status, more.read], [null, 0]);
  const page = sends(takes, { method: 'GET', address: '/health' });
  await page.ends;
  assert.equal(page.status, 200, 'whoever sends nothing needs no place');
  last.resolve(KB);
  await Promise.all(slow.map(({ ends }) => ends));
  assert.ok(slow.every(({ status }) => status === 404));
  const next = sends(takes, { address: '/computer', headers: CHUNKED, parts: [KB] });
  await next.ends;
  assert.equal(next.status, 404);

  const short = overTheNetwork(at, () => ({ as: 'strangers', bytes: 8000, atOnce: 1, ms: 1 }));
  const never = sends(short, { address: '/computer', headers: CHUNKED, parts: [KB, new Promise<never>(() => {})] });
  await never.ends;
  const after = sends(short, { address: '/computer', headers: CHUNKED, parts: [KB] });
  await after.ends;
  assert.deepEqual([never.status, after.status], [null, 404]);
});

test('a computer that the desk knows and the page send whole files, up to the largest piece, and the page of one address takes no place from that of another', async () => {
  const at = await house(['returns']);
  const takes = overTheNetwork(at);
  const whole = new Uint8Array(2_000_000);
  whole.set(new TextEncoder().encode(`${JSON.stringify({ sha256: '0'.repeat(64), part: 0 })}\n`));
  const signed = await request('computer-bring', whole, at.clock.now(), await pairFor('the computer Studio'));
  for (const [address, headers] of [['/bring', {}], ['/computer/bring', signed.headers]] as const) {
    const brings = sends(takes, { address, headers: { ...headers, ...CHUNKED }, parts: [whole] });
    await brings.ends;
    assert.equal(brings.status, 200, address);
    const big = sends(takes, { address, headers: { ...headers, ...CHUNKED }, parts: times(20, new Uint8Array(1_000_000)) });
    await big.ends;
    assert.deepEqual([big.isCut, big.status, big.read], [true, null, 10], address);
  }
  const last = Promise.withResolvers<Uint8Array>();
  const from = (address: string) => ({ 'x-forwarded-for': address, ...CHUNKED });
  const slow = times(9, 0).map(() => sends(takes, { address: '/bring', headers: from('192.0.2.7'), parts: [KB, last.promise] }));
  await slow[8]!.ends;
  assert.equal(slow[8]!.read, 0);
  /** The program in front writes the address of the caller last, whatever the caller wrote before it. */
  const other = sends(takes, { address: '/look', headers: from('192.0.2.7, 192.0.2.8'), parts: [KB] });
  await other.ends;
  assert.equal(other.status, 200);
  last.resolve(KB);
  await Promise.all(slow.map(({ ends }) => ends));
});

test('whoever goes away in the middle breaks nothing, and what fails behind a door says outside only that it failed', async () => {
  const at = await house(['returns']);
  const takes = overTheNetwork(at);
  const gone = sends(takes, { address: '/look', headers: CHUNKED, parts: [Promise.reject(new Error('the network is gone'))] });
  await gone.ends;
  assert.deepEqual([gone.status, at.own.failed], [null, []]);
  at.own.desk.health = async () => { throw new Error('a disk that nobody foresaw'); };
  const failed = sends(takes, { method: 'GET', address: '/health' });
  await failed.ends;
  assert.deepEqual([failed.status, new TextDecoder().decode(failed.body), at.own.failed.length], [500, 'failed', 1]);
});

test('a long talk goes out packed to whoever can unpack it, and everything else as it is', async () => {
  const at = await house(['returns', 'label']);
  const page = await at.browser('Hanna Wilk');
  const takes = overTheNetwork(at);
  const looks = async (more: Record<string, string>) => {
    const { headers, body } = await request('look', {}, at.clock.now(), undefined);
    const one = sends(takes, { address: '/look', headers: { ...headers, ...more, 'content-length': `${body.length}` }, parts: [body] });
    await one.ends;
    const said = (name: string) => one.headers[one.headers.indexOf(name) + 1];
    assert.deepEqual([one.status, said('content-length'), said('content-type')], [200, `${one.body.length}`, 'application/json']);
    return { isPacked: one.headers.includes('content-encoding') && said('content-encoding') === 'gzip', body: one.body };
  };
  const phone = { 'accept-encoding': 'gzip, deflate, br' };
  assert.equal((await looks(phone)).isPacked, false, 'a short one is not worth it');
  for (let n = 1; n <= 50; n += 1) at.coordinator.tells(`Word ${n} of the coordinator, and then some more of what stands in every one of them.`.repeat(5));
  await at.pass(60_000);
  const plain = await looks({});
  for (const accepts of ['identity', 'gzip;q=0', 'x-gzipped']) assert.equal((await looks({ 'accept-encoding': accepts })).isPacked, false, accepts);
  const packed = await looks(phone);
  assert.deepEqual([plain.isPacked, packed.isPacked], [false, true]);
  assert.ok(packed.body.length * 5 < plain.body.length);
  assert.deepEqual(await new Response(new Blob([packed.body]).stream().pipeThrough(new DecompressionStream('gzip'))).json(), JSON.parse(new TextDecoder().decode(plain.body)));
});

test('however long its talk is, a page is heard', async () => {
  const at = await house(['returns']);
  const parts = partsNamed(new Map(times(3000, 0).map((_none, n) => [`${n}`.padStart(16, '0'), []])));
  assert.equal(parts.at(-1), '0000000000002999', 'the newest are named');
  const { body } = await request('look', { sum: 'f'.repeat(64), parts }, at.clock.now());
  const one = sends(overTheNetwork(at), { address: '/look', headers: { 'content-length': `${body.length}` }, parts: [body as Uint8Array] });
  await one.ends;
  assert.deepEqual([one.isCut, one.status], [false, 200]);
});

test('a request of a computer counts for five minutes before and after the hour that it names, and no longer', async () => {
  const at = await house(['returns']);
  const its = await pairFor('the computer Studio');
  const asksAt = async (seconds: number) => (await at.ask(`${PAGE}/computer`, await request('computer', { do: 'status' }, new Date(Date.parse(at.clock.now()) + seconds * 1000).toISOString(), its)))!.status;
  for (const [seconds, status] of [[0, 200], [290, 200], [-290, 200], [310, 404], [-310, 404], [86_400, 404]] as const) assert.equal(await asksAt(seconds), status, `${seconds}`);
});

test('a call that took longer than two seconds is told with its time and its kind, and with nothing else of it', async () => {
  const at = await house(['returns']);
  let [now, takes, finds] = [Date.parse('2031-03-10T09:00:00.000Z'), 0, true];
  const told: string[] = [];
  const takesIn = overTheNetwork(at, undefined, { now: () => new Date(now).toISOString(), slow: (door, does, ms) => { told.push(log.slow(door, does, ms)); } });
  const slow = async () => { now += takes; return finds ? {} : null; };
  Object.assign(at.own.desk, { computer: slow, health: slow });
  const comes = async (ms: number, address: string, method = 'POST') => {
    takes = ms;
    await sends(takesIn, { method, address, headers: CHUNKED, parts: method === 'POST' ? [new TextEncoder().encode('{"do":"list","words":"a question"}')] : [] }).ends;
  };
  await comes(2000, '/computer');
  await comes(3400, '/computer');
  await comes(2001, '/health', 'GET');
  finds = false;
  await comes(5000, '/computer');
  assert.deepEqual(told, ['A call took 3.4 s: computer list.', 'A call took 2.0 s: health.', 'A call took 5.0 s: computer.']);
});

test('of a slow call that names none the log says unknown, and nothing of what stood there', async () => {
  const at = await house(['returns']);
  let now = Date.parse('2031-03-10T09:00:00.000Z');
  const told: string[] = [];
  const takesIn = overTheNetwork(at, undefined, { now: () => new Date(now += 2500).toISOString(), slow: (door, does, ms) => { told.push(log.slow(door, does, ms)); } });
  for (const what of [{ do: 'status', form: 1 }, { do: 'list\nA call took 9.0 s: look.', form: 1 }, { do: 'constructor' }, { do: ['status'] }, {}]) {
    const { headers, body } = await request('computer', what, at.clock.now(), await pairFor('the computer Studio'));
    await sends(takesIn, { address: '/computer', headers: { ...headers, ...CHUNKED }, parts: [body] }).ends;
  }
  assert.deepEqual(told, ['A call took 2.5 s: computer status.', ...Array<string>(4).fill('A call took 2.5 s: computer unknown.')]);
});
