import assert from 'node:assert/strict';
import test from 'node:test';
import { request, type OpenHouse } from '../../../sim/house.ts';
import { house, PAGE } from '../../../sim/worlds/hanna-house.ts';
import { readDesk } from '../../../src/people/forms/desk.ts';
import { addressOf } from '../../../src/people/offers.ts';
import saved from '../../saved/people/desk/1.json' with { type: 'json' };

const [LISTED, OTHER] = ['192.0.2.31', '192.0.2.7'];
const from = (address: string, origin = PAGE) => ({ 'x-forwarded-for': address, origin });
/** One call of the page as it comes to the doors, with these headers beside what it signs. */
const calls = async (at: OpenHouse, door: string, headers: Record<string, string>, { method = 'POST', what = {} as unknown } = {}) => {
  const heard = method === 'POST' ? await request('look', what, at.clock.now()) : { method, headers: {}, body: new Uint8Array() };
  const reply = (await at.ask(`${PAGE}/${door}`, { ...heard, method, headers: { ...heard.headers, ...headers } }))!;
  return { status: reply.status, text: new TextDecoder().decode(reply.bytes), headers: reply.headers };
};
async function shut(list: readonly string[] | null) {
  const at = await house(['returns']);
  at.own.noPageFor = list;
  await at.own.start();
  return at;
}

test('a computer that the settings name gets at every address of the page what a door that was never there says, and nothing is written', async () => {
  const at = await shut([LISTED]);
  const never = await calls(at, 'nothing-of-the-kind', from(OTHER), { method: 'GET' });
  assert.equal(never.status, 404);
  const files = [...at.disk.files];
  for (const forwarded of [LISTED, `${OTHER}, ${LISTED}`, `::ffff:${LISTED}`]) {
    for (const door of ['', 'start.js']) assert.deepEqual(await calls(at, door, from(forwarded), { method: 'GET' }), never, `${forwarded} ${door}`);
    for (const door of ['look', 'hand-in', 'bring', 'piece', 'ticket', 'computers']) assert.deepEqual(await calls(at, door, from(forwarded)), never, `${forwarded} ${door}`);
    assert.deepEqual(await calls(at, 'clicked/abc', from(forwarded), { method: 'GET' }), never);
  }
  assert.deepEqual([...at.disk.files], files);
  assert.equal((await calls(at, 'look', from(`${LISTED}, ${OTHER}`))).status, 200);
  assert.equal((await calls(at, 'health', from(LISTED), { method: 'GET' })).status, 200);
});

test('a page from elsewhere gets nothing: a call that gives out or takes anything comes from the desk\'s own address', async () => {
  const at = await shut([]);
  for (const origin of ['https://elsewhere.example.com', 'null', '', `${PAGE}/`, PAGE.replace('https', 'http')]) {
    for (const door of ['look', 'hand-in', 'bring', 'piece', 'ticket', 'computers']) assert.equal((await calls(at, door, { origin })).status, 404, `${origin} ${door}`);
  }
  assert.equal((await calls(at, 'look', { origin: PAGE })).status, 200);
});

test('several areas and no list open the page for nobody, and a list and a call without an address open nothing to that call', async () => {
  const at = await shut(null);
  assert.equal((await calls(at, 'look', from(OTHER))).status, 404);
  const listed = await shut([LISTED]);
  for (const forwarded of ['', '127.0.0.1', '::1', `${OTHER}:80`, `${OTHER},`]) assert.equal((await calls(listed, 'look', from(forwarded))).status, 404, forwarded);
  assert.deepEqual(listed.own.shut.at(-1), 'no-address');
  assert.equal((await calls(listed, 'look', from(OTHER))).status, 200);
  assert.deepEqual([listed.own.shut.at(-1), at.own.shut.at(-1)], [null, 'no-list']);
});

test('a call without an address is told for ten minutes after the last such call, and then no more', async () => {
  const at = await shut([LISTED]);
  const told = async () => (await at.own.computer('Attic').call('status', {}))!.page;
  await calls(at, 'look', from(''));
  await at.pass(9 * 60_000);
  await calls(at, 'look', from(''));
  await at.pass(9 * 60_000);
  assert.equal(await told(), 'no-address');
  await at.pass(60_000);
  assert.equal(await told(), undefined);
  await calls(at, 'look', from(''));
  assert.deepEqual(at.own.shut.slice(-3), ['no-address', null, 'no-address']);
});

test('the computer of the desk alone hears in `status` why the page stays shut and which computer of another area the list leaves out', async () => {
  const at = await shut([LISTED]);
  const status = async (name: string) => (await at.own.computer(name).call('status', {}))!;
  await calls(at, 'look', from(''));
  const headers = { 'x-forwarded-for': OTHER };
  const { ask } = at.own;
  at.own.ask = (heard) => ask({ ...heard, headers: { ...heard.headers, ...heard.address.startsWith('/computer') ? headers : {} } });
  await at.pass(60_000);
  const [own, other] = [await status('Attic'), await status('Studio')];
  assert.deepEqual([own.page, own.opens_on], ['no-address', [{ computer: 'Mill', area: 'Halden', from: OTHER }]]);
  assert.deepEqual([other.page, other.opens_on], [undefined, undefined]);
  assert.ok(!JSON.stringify([...at.disk.files]).includes(OTHER));
});

test('an entry of the list that is no address of a device stops the start with its line', () => {
  const read = (more: object) => readDesk(JSON.stringify({ ...saved, ...more }, null, 2));
  assert.equal(read({ no_page_for: [LISTED, '2001:db8::31'] }).ok, true);
  for (const entry of ['127.0.0.1', `${LISTED}:80`, `${OTHER}/24`, 'mill.example.com']) {
    const came = read({ no_page_for: [LISTED, entry] });
    assert.deepEqual(!came.ok && [came.why, came.field], ['no-device-address', 'no_page_for.2'], entry);
  }
  assert.equal(addressOf('2001:db8::31'.toUpperCase()), '2001:db8::31');
});
