import assert from 'node:assert/strict';
import test from 'node:test';
import { pairFor, request, type Browser } from '../../../sim/house.ts';
import { ring } from '../../../sim/things/key-window.ts';
import { house, PAGE } from '../../../sim/worlds/hanna-house.ts';
import { byFinger, deviceOf, hand, knocks, madeOn, meIn, moment, removes, sessionOf, twoKeys, waitsForDevice } from '../../../sim/past-the-page.ts';
import { bytesOf } from '../../../src/shared/both/bytes.js';
import { comparingText, deskText, digitsFrom, endText, vouchText } from '../../../src/shared/both/signed.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';

const [SOON, MINUTE] = [2_000, 60_000];

test('a removed key is named with every computer that may still count it, until each of them has said that it does not', async () => {
  const { at, phone, laptop } = await twoKeys(await house(['returns']));
  const [attic, studio] = [at.own.computer('Attic'), at.own.computer('Studio')];
  const { key } = meIn(laptop);
  studio.learns = false;
  await removes(at, phone, key);
  await at.pass(2 * MINUTE);
  const ended = () => phone.state.given.keys.find(({ id }: { id: string }) => id === key)?.ended;
  const [Attic, Studio, Mill] = ['Attic', 'Studio', 'Mill'].map((on) => ({ on, project: null }));
  assert.deepEqual([ended().left, ended().confirmed, attic.counts.get(key), studio.counts.get(key)], [[Studio], [Attic, Mill], 'ended', null]);
  studio.learns = true;
  await at.pass(2 * MINUTE);
  assert.deepEqual([ended(), phone.state.given.removed.map(({ confirmed }: { confirmed: object[] }) => confirmed)], [undefined, [[Attic, Studio, Mill]]]);
});

test('a session lets no other device in, and neither does a finger that signed for another one', async () => {
  const at = await house(['returns']);
  const hanna = await at.browser('Hanna Wilk');
  const signs = await sessionOf(at, hanna);
  const text = async (name: string) => deskText({ what: 'enter', words: await deviceOf(name), ...meIn(hanna), at: moment(at) });
  const own = await text('a planted device');
  assert.equal(await knocks(at, 'enter', { proof: await signs(own) }, 'a planted device'), 404);
  assert.equal(await knocks(at, 'look', {}, 'a planted device'), 404);
  const good = { proof: { text: own, signed: await byFinger(at, hanna, own) } };
  /** Whoever has seen the proof on its way cannot use it: the request has to come from the device that it names. */
  assert.equal(await knocks(at, 'enter', good, 'another device'), 404);
  assert.equal(await knocks(at, 'enter', good, null), 404);
  const named = await request('enter', good, at.clock.now(), await pairFor('another device'));
  assert.equal((await at.ask(`${PAGE}/enter`, { ...named, headers: { ...named.headers, 'front-desk-device': await deviceOf('a planted device') } }))!.status, 404);
  assert.equal(await knocks(at, 'enter', good, 'a planted device'), 200);
  assert.equal(await knocks(at, 'look', {}, 'a planted device'), 200);
});

test('nobody brings a key in the name of a device that is not theirs, nor one that was made at no moment or long ago, nor for a thing that is no device', async () => {
  const at = await house(['returns']);
  const hanna = await at.browser('Hanna Wilk');
  await waitsForDevice(hanna);
  for (const from of ['whenever', '', '2020-01-01T00:00:00Z', moment(at, 3600)]) assert.equal(await knocks(at, 'ask-to-join', await madeOn(at, 'late', { from }), 'late'), 404, from);
  const own = await madeOn(at, 'odd');
  for (const kind of ['__proto__', 'constructor', 'counter', 'usb', '', 'a sentence of a stranger', ['phone']]) assert.equal(await knocks(at, 'ask-to-join', { ...own, kind }, 'odd'), 404, `${kind}`);
  const under = await madeOn(at, 'in her name', { device: hanna.device });
  const named = await request('ask-to-join', under, at.clock.now(), await pairFor('in her name'));
  assert.equal((await at.ask(`${PAGE}/ask-to-join`, { ...named, headers: { ...named.headers, 'front-desk-device': hanna.device } }))!.status, 404);
  assert.equal(await knocks(at, 'ask-to-join', under, 'in her name'), 404);
  await at.pass(SOON);
  assert.equal(hanna.state.door, null);
  assert.equal(await knocks(at, 'ask-to-join', await madeOn(at, 'in time'), 'in time'), 200);
});

test('a new key is let in only when its digits were typed as they are, and it waits for them no longer than its person', async () => {
  const at = await house(['returns']);
  const hanna = await at.browser('Hanna Wilk');
  const brings = async (name: string) => { await waitsForDevice(hanna); assert.equal(await knocks(at, 'ask-to-join', await madeOn(at, name), name), 200); await at.pass(SOON); return hanna.state.given.keys.find(({ waits }: { waits: boolean }) => waits); };
  const vouches = async (key: { id: string; sum: string }) => {
    const text = vouchText({ person: 'Hanna Wilk', key: key.id, sum: key.sum, site: at.site, pages: [PAGE], by: meIn(hanna).key, at: moment(at) });
    return hand(hanna, { do: 'let-in', id: key.id, vouched: { ...text, signed: await byFinger(at, hanna, text) } });
  };
  const first = await brings('a tablet');
  assert.deepEqual(await vouches({ id: first.id, sum: sumOf('x') }), { refused: 'not-compared' });
  await hand(hanna, { do: 'stop-waiting' });
  await at.pass(SOON);
  assert.deepEqual(hanna.state.given.keys.filter(({ waits }: { waits: boolean }) => waits), []);
  assert.equal(await knocks(at, 'look', {}, 'a tablet'), 404);
  const second = await brings('another tablet');
  await hanna.sight(false);
  await at.pass(10 * MINUTE);
  await hanna.sight(true);
  assert.deepEqual(hanna.state.given.keys.filter(({ waits }: { waits: boolean }) => waits), []);
  assert.deepEqual(await hand(hanna, { do: 'compare', digits: '0'.repeat(20) }), { refused: 'unknown-key' });
  assert.equal(await knocks(at, 'ask-to-join', await madeOn(at, 'a late tablet'), 'a late tablet'), 404, 'nobody waits any more');
  const third = await brings('a third tablet');
  const { id, entry: { public: whole, site, pages } } = third;
  assert.deepEqual(await hand(hanna, { do: 'compare', digits: digitsFrom(sumOf(comparingText({ key: id, sum: sumOf(bytesOf(whole)), site, pages }))) }), { done: null });
  await hanna.sight(false);
  await at.pass(10 * MINUTE);
  assert.deepEqual(await vouches({ id, sum: sumOf(bytesOf(whole)) }), { refused: 'unknown-key' });
});

test('a request counts for five minutes before and after the hour that it names, and no longer', async () => {
  const at = await house(['returns']);
  const hanna = await at.browser('Hanna Wilk');
  const looksAt = async (seconds: number) => (await at.ask(`${PAGE}/hand-in`, await request('hand-in', { do: 'stop-waiting' }, new Date(Date.parse(at.clock.now()) + seconds * 1000).toISOString(), hanna.memory.get('device') as CryptoKeyPair)))!.status;
  for (const [seconds, status] of [[0, 200], [290, 200], [-290, 200], [310, 404], [-310, 404], [86_400, 404]] as const) assert.equal(await looksAt(seconds), status, `${seconds}`);
});

test('the end of a key is confirmed by a computer that says so, and not by nobody saying anything', async () => {
  const { at, phone, laptop } = await twoKeys(await house(['returns']));
  const [attic, studio] = [at.own.computer('Attic'), at.own.computer('Studio')];
  const { key } = meIn(laptop);
  attic.silent = true;
  studio.counts.clear();
  await at.own.start();
  await removes(at, phone, key);
  const isGone = () => at.disk.files.get('desk/people.jsonl')!.includes('"kind":"gone"');
  await at.pass(2 * MINUTE);
  assert.equal(isGone(), false);
  attic.silent = false;
  await at.pass(2 * MINUTE);
  assert.equal(isGone(), true);
});

test('a key that has ended lets nobody in, also by a signature from before its end', async () => {
  const { at, phone, laptop } = await twoKeys(await house(['returns']));
  await waitsForDevice(phone);
  const tablet = await at.browser(null, 'tablet', { keys: ring('her tablet', 'none') });
  await tablet.press('add-device');
  await at.pass(SOON);
  const key = phone.state.given.keys.find(({ waits }: { waits: boolean }) => waits);
  assert.deepEqual(await hand(phone, { do: 'compare', digits: tablet.state.door.digits }), { done: null });
  const { public: whole, site, pages } = key.entry;
  const vouchedBy = async (page: Browser, seconds = 0) => { const text = vouchText({ person: 'Hanna Wilk', key: key.id, sum: sumOf(Buffer.from(whole, 'base64url')), site, pages, by: meIn(page).key, at: moment(at, seconds) }); return { do: 'let-in', id: key.id, vouched: { ...text, signed: await byFinger(at, page, text) } }; };
  const [before, old] = [await vouchedBy(laptop), await vouchedBy(phone, -301)];
  await at.pass(SOON);
  await removes(at, phone, meIn(laptop).key);
  assert.ok('refused' in await hand(phone, before));
  assert.deepEqual(await hand(phone, old), { refused: 'too-late' });
  assert.deepEqual(await hand(phone, await vouchedBy(phone)), { done: null });
});

test('nobody ends, compares, lets in or throws away the key of somebody else, and an end is good for five minutes', async () => {
  const { at, phone, laptop } = await twoKeys(await house(['returns']));
  const omar = await at.browser('Omar Lind');
  const before = at.disk.files.get('desk/people.jsonl');
  const { key } = meIn(laptop);
  const end = async (page: Browser, seconds = 0) => { const text = endText({ person: 'Hanna Wilk', key, by: meIn(page).key, at: moment(at, seconds) }); return { do: 'end-key', end: { ...text, signed: await byFinger(at, page, text) } }; };
  for (const what of [await end(omar), { do: 'compare', digits: '1' }, { do: 'not-mine', id: key }, { do: 'was-me', id: key }]) assert.ok('refused' in await hand(omar, what), what.do);
  for (const seconds of [-301, 120]) assert.deepEqual(await hand(phone, await end(phone, seconds)), { refused: 'too-late' });
  assert.equal(at.disk.files.get('desk/people.jsonl'), before);
});
