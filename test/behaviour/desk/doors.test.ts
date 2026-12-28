import assert from 'node:assert/strict';
import test from 'node:test';
import { DOORS, pairFor, request } from '../../../sim/house.ts';
import { ROW } from '../../../sim/worlds/hanna-asks.ts';
import { house, PAGE } from '../../../sim/worlds/hanna-house.ts';

const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
test('whoever is no computer of this desk gets the same bytes at every door of a computer, as if nothing were there', async () => {
  const at = await house();
  const [its, stranger] = [await pairFor('the computer Studio'), await pairFor('a stranger')];
  const now = at.clock.now();
  const replies = [await at.ask(`${PAGE}/nothing-of-the-kind`, { method: 'GET', headers: {}, body: new Uint8Array() })];
  for (const { name, path, how, who } of DOORS) {
    const what = name === 'computer' ? { do: 'status' } : '';
    /** A door of the page takes every caller for the person who runs it, so there only the method can be wrong. */
    for (const heard of who !== 'computer' ? [{ ...await request(name, what, now), method: how === 'POST' ? 'GET' : 'POST' }] : [
      { ...await request(name, what, now), method: how },
      { ...await request(name, what, now, stranger), method: how },
      /** The key of a computer of the desk, a moment too old, for another door, and under another body. */
      { ...await request(name, what, '2026-12-23T04:40:00.000Z', its), method: how },
      { ...await request(name === 'computer' ? 'computer-piece' : 'computer', what, now, its), method: how },
      { ...await request(name, what, now, its), method: how, body: new TextEncoder().encode('{"do":"round"}') },
      { ...await request(name, what, now, its), method: 'GET' },
    ]) if (name !== 'health') replies.push(await at.ask(`${PAGE}${path}`, heard));
  }
  assert.ok(replies.length > 20);
  for (const reply of replies) assert.deepEqual([reply?.status, text(reply!.bytes), reply!.headers], [404, 'nothing here', replies[0]!.headers]);
  assert.ok(!at.disk.files.has('desk/answers.jsonl'));
});

test('a page to click opens by a ticket, once and within a minute, in a frame that reaches nothing', async () => {
  const at = await house();
  const page = await at.browser('Hanna Wilk');
  const file = page.state.given.waits.find(({ item }: { item: string }) => item === ROW.label).shown.files.find(({ type }: { type: string }) => type === 'text/html');
  const get = (ticket: string) => at.ask(`${PAGE}/clicked/${ticket}`, { method: 'GET', headers: {}, body: new Uint8Array() });
  const ticket = async () => (await page.asks('ticket', { sha256: file.sha256 }))!.said.done.ticket;
  const first = await ticket();
  const opened = await get(first);
  assert.equal(text(opened!.bytes), `This is ${file.name}, as an agent made it.\n`);
  const { 'content-security-policy': policy, ...others } = opened!.headers;
  assert.match(policy!, /^sandbox allow-scripts; default-src 'none';/);
  assert.doesNotMatch(policy!, /allow-(?!scripts;)|connect-src|https?:|\*/, 'it opens nothing else, and names no address');
  assert.deepEqual(others, { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store', 'content-type': 'text/html; charset=utf-8' });
  assert.equal((await get(first))!.status, 404);
  const late = await ticket();
  await page.sight(false);
  await at.pass(61_000);
  assert.equal((await get(late))!.status, 404);
});
