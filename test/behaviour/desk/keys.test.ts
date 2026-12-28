import assert from 'node:assert/strict';
import test from 'node:test';
import type { Browser, OpenHouse } from '../../../sim/house.ts';
import { typesDigits, waitsForDevices } from '../../../sim/new-device.ts';
import { ring } from '../../../sim/things/key-window.ts';
import { ROW } from '../../../sim/worlds/hanna-asks.ts';
import { house, PAGE } from '../../../sim/worlds/hanna-house.ts';
import { canonical, endText } from '../../../src/shared/both/signed.js';

const SOON = 2_000;
const MINUTE = 60_000;
const meIn = (page: Browser) => page.memory.get('me') as { person: string; key: string };
const keysOf = (page: Browser) => page.state.given.keys as { id: string; here: boolean; waits: boolean; why: string | null; ended: null | { left: unknown[]; confirmed: unknown[] }; tries: number; device: string; keeper: string | null }[];
/** What the devices are that ask this person to be added. */
const asksOn = (page: Browser) => keysOf(page).filter(({ waits }) => waits).map(({ device }) => device);
const digitsOn = (page: Browser) => page.state.door.digits as string;

/** Hanna waits for a new device, and one of hers asks to be let in. */
async function asking(at: OpenHouse, { by = 'tablet' as const } = {}) {
  const hanna = await at.browser('Hanna Wilk');
  await hanna.room('keys');
  await hanna.press('add-device');
  const other = await at.browser(null, by, { keys: ring('her tablet', 'none') });
  await other.press('add-device');
  await at.pass(SOON);
  return { hanna, other };
}
async function letsIn(at: OpenHouse, hanna: Browser, digits: string) {
  await hanna.press('type-digits');
  await hanna.write('digits', digits);
  await hanna.press('go-on');
  await at.pass(SOON);
}

test('#keys-add: a new device is in once its digits were typed on another one, and every computer hears of its key', async () => {
  const at = await house(['returns']);
  const { hanna, other } = await asking(at);
  assert.deepEqual([other.state.door.kind, digitsOn(other).length], ['device', 20]);
  assert.equal(other.state.given, null);
  const [waits] = keysOf(hanna).filter((key) => key.waits);
  assert.deepEqual([waits!.device, waits!.keeper], ['tablet', null]);
  await letsIn(at, hanna, digitsOn(other));
  assert.match(hanna.window.asked.at(-1)!.said, /"form":"front-desk key 1"/);
  assert.equal(other.state.door, null);
  await at.pass(SOON);
  assert.deepEqual([...at.own.computers.values()].map(({ name, counts }) => [name, counts.get(waits!.id)]), [['Attic', null], ['Studio', null], ['Mill', null]]);
  /** It signs from then on, and its answers count. */
  await other.go(ROW.returns);
  await other.press('30 days');
  await at.pass(12_000);
  assert.deepEqual(at.projects['returns']!.answers.map(({ proof }) => proof.signed['key']), [waits!.id]);
  await other.reload();
  assert.equal(other.state.door, null);
});

test('#keys-compare-wrong #keys-compare-ended: after five wrong tries a device cannot let the new key in, also after a restart, and another one still can', async () => {
  const at = await house(['returns']);
  const { hanna, other } = await asking(at);
  const second = await at.browser('Hanna Wilk', 'computer');
  const digits = digitsOn(other);
  const wrong = `${digits.slice(0, 19)}${(Number(digits[19]) + 1) % 10}`;
  await second.room('keys');
  const tries = () => [hanna, second].map((page) => keysOf(page).find((key) => key.waits)?.tries);
  const types = async (page: Browser, typed: string) => { if (!page.has('go-on')) await page.press('type-digits'); await page.write('digits', typed); await page.press('go-on'); await at.pass(SOON); };
  for (const page of [hanna, second, hanna]) await types(page, wrong);
  await at.own.start();
  await at.pass(SOON);
  assert.deepEqual(tries(), [3, 4]);
  for (let n = 0; n < 3; n += 1) await types(hanna, wrong);
  assert.deepEqual(tries(), [0, 4]);
  assert.deepEqual((await hanna.asks('hand-in', { do: 'compare', digits }))!.said, { refused: 'unknown-key' });
  assert.equal(other.state.given, null);
  await types(second, digits);
  assert.deepEqual([other.state.door, other.state.given.you.name], [null, 'Hanna Wilk']);
});

test('a new device whose digits nobody types waits for ten minutes, and is a stranger again', async () => {
  const at = await house(['returns']);
  const { hanna, other } = await asking(at);
  for (const page of [hanna, other]) await page.sight(false);
  await at.pass(10 * MINUTE);
  await other.sight(true);
  assert.equal(other.state.door.kind, 'stranger');
});

test('"Not my device" takes a new device off this screen alone, and another device of the same person still lets it in', async () => {
  const at = await house(['returns']);
  const { hanna, other } = await asking(at);
  const second = await at.browser('Hanna Wilk', 'computer');
  await second.room('keys');
  await hanna.press('type-digits');
  await hanna.press('not-mine');
  await at.pass(SOON);
  assert.deepEqual([asksOn(hanna), asksOn(second)], [[], ['tablet']]);
  assert.deepEqual((await hanna.asks('hand-in', { do: 'compare', digits: digitsOn(other) }))!.said, { refused: 'unknown-key' });
  await letsIn(at, second, digitsOn(other));
  assert.equal(other.state.door, null);
});

test('the desk counts the wrong tries by itself, whatever a page does with them', async () => {
  const at = await house(['returns']);
  const { hanna, other } = await asking(at);
  await hanna.sight(false);
  const said = [];
  for (let n = 0; n < 6; n += 1) said.push((await hanna.asks('hand-in', { do: 'compare', digits: '0'.repeat(20) }))!.said.refused);
  assert.deepEqual(said, [...Array(5).fill('other-digits'), 'unknown-key']);
  assert.equal((await hanna.asks('hand-in', { do: 'compare', digits: digitsOn(other) }))!.said.refused, 'unknown-key');
});

test('whoever does not want a second key is not asked again at the next answer', async () => {
  const at = await house(['returns', 'money']);
  const hanna = await at.browser('Hanna Wilk');
  const offers = () => hanna.state.given.log.filter(({ kind }: { kind: string }) => kind === 'second-key').length;
  await hanna.go(ROW.returns);
  await hanna.press('30 days');
  assert.equal(offers(), 1);
  await hanna.press('no-second-key');
  assert.equal(offers(), 0);
  await hanna.go(ROW.money);
  await hanna.press('Only for a whole order');
  await at.pass(12_000);
  assert.deepEqual([offers(), at.projects['returns']!.answers.length], [0, 2]);
});

test('nobody can bring a key when nobody waits for one, and one that comes beside keeps nobody else out', async () => {
  const at = await house(['returns']);
  const stranger = await at.browser(null, 'phone', { keys: ring('a stranger') });
  await stranger.press('add-device');
  assert.ok(stranger.says('This device was not added. Take one that is already in, open More, Your keys, Add a device, and try again here.'));
  assert.equal(at.own.heard.findLast(({ door }) => door === 'ask-to-join')!.reply.status, 404);
  const { hanna, other } = await asking(at);
  await stranger.press('add-device');
  await at.pass(SOON);
  assert.deepEqual(asksOn(hanna), ['tablet', 'phone']);
  /** Both stand there, and the digits say which one is hers. */
  await letsIn(at, hanna, digitsOn(other));
  assert.equal(other.state.door, null);
  assert.deepEqual([asksOn(hanna), stranger.state.door.kind, stranger.state.given], [[], 'device', null]);
  /** Nobody waits any more. */
  const late = await at.browser(null, 'phone', { keys: ring('another stranger') });
  await late.press('add-device');
  assert.equal(late.state.door.kind, 'stranger');
});

test('a new device is shown to everybody who waits for one, hears no name, and belongs to whoever typed its digits', async () => {
  const at = await house(['returns']);
  const [hanna, omar] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind')];
  for (const page of [hanna, omar]) { await page.room('keys'); await page.press('add-device'); }
  const tablet = await at.browser(null, 'tablet', { keys: ring('her tablet', 'none') });
  await tablet.press('add-device');
  await at.pass(SOON);
  assert.deepEqual([asksOn(hanna), asksOn(omar)], [['tablet'], ['tablet']]);
  assert.ok(!tablet.everything().some((line) => /Hanna|Omar/.test(line)) && !/Hanna|Omar/.test(new TextDecoder().decode(at.own.heard.findLast(({ door }) => door === 'ask-to-join')!.reply.bytes)));
  /** Omar types something else five times. He cannot let it in any more, and Hanna has all her tries. */
  const wrong = async (times: number) => { for (let n = 0; n < times; n += 1) assert.deepEqual((await omar.asks('hand-in', { do: 'compare', digits: '1'.repeat(20) }))!.said, { refused: 'other-digits' }); await at.pass(SOON); };
  await wrong(3);
  assert.deepEqual([keysOf(hanna).at(-1)!.tries, keysOf(omar).at(-1)!.tries], [5, 2]);
  await wrong(2);
  await omar.asks('hand-in', { do: 'wait-for-device' });
  await at.pass(SOON);
  assert.deepEqual([asksOn(hanna), asksOn(omar), keysOf(hanna).at(-1)!.tries, keysOf(omar).at(-1)!.tries], [['tablet'], ['tablet'], 5, 0]);
  assert.deepEqual((await omar.asks('hand-in', { do: 'compare', digits: digitsOn(tablet) }))!.said, { refused: 'unknown-key' });
  assert.deepEqual((await hanna.asks('hand-in', { do: 'compare', digits: '1'.repeat(20) }))!.said, { refused: 'other-digits' });
  /** Another one comes for him, and Hanna sees both. When he waits no longer, it goes on waiting for her. */
  const phone = await at.browser(null, 'phone', { keys: ring('his phone') });
  await phone.press('add-device');
  await at.pass(SOON);
  assert.deepEqual([asksOn(hanna), asksOn(omar)], [['tablet', 'phone'], ['tablet', 'phone']]);
  await letsIn(at, hanna, digitsOn(tablet));
  assert.deepEqual([tablet.state.door, tablet.state.given.you.name, meIn(tablet).person], [null, 'Hanna Wilk', 'Hanna Wilk']);
  assert.deepEqual([asksOn(hanna), asksOn(omar)], [[], ['phone']]);
  await letsIn(at, omar, digitsOn(phone));
  assert.deepEqual([phone.state.door, phone.state.given.you.name, meIn(phone).person], [null, 'Omar Lind', 'Omar Lind']);
  await phone.reload();
  assert.equal(phone.state.given.you.name, 'Omar Lind');
});

test('a new device is shown to nobody whose waiting had ended before it came', async () => {
  const at = await house(['returns']);
  const [hanna, omar] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind')];
  await omar.asks('hand-in', { do: 'wait-for-device' });
  for (const page of [hanna, omar]) await page.sight(false);
  await at.pass(10 * MINUTE);
  for (const page of [hanna, omar]) await page.sight(true);
  await hanna.asks('hand-in', { do: 'wait-for-device' });
  const tablet = await at.browser(null, 'tablet', { keys: ring('her tablet', 'none') });
  await tablet.press('add-device');
  await at.pass(SOON);
  assert.deepEqual([asksOn(hanna), asksOn(omar)], [['tablet'], []]);
});

test('of a device whose digits were typed nobody else sees anything, also before the finger was given', async () => {
  const at = await house(['returns']);
  const [hanna, omar] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind')];
  for (const page of [hanna, omar]) await page.asks('hand-in', { do: 'wait-for-device' });
  const tablet = await at.browser(null, 'tablet', { keys: ring('his tablet', 'none') });
  await tablet.press('add-device');
  assert.deepEqual((await omar.asks('hand-in', { do: 'compare', digits: digitsOn(tablet) }))!.said, { done: null });
  await at.pass(SOON);
  assert.deepEqual([asksOn(hanna), asksOn(omar), tablet.state.given], [[], ['tablet'], null]);
  assert.deepEqual((await hanna.asks('hand-in', { do: 'compare', digits: digitsOn(tablet) }))!.said, { refused: 'unknown-key' });
  /** The same digits again are the same yes. */
  assert.deepEqual((await omar.asks('hand-in', { do: 'compare', digits: digitsOn(tablet) }))!.said, { done: null });
});

test('what came for two goes only when both are through with it, and of many strangers the oldest gives way', async () => {
  const at = await house(['returns']);
  const [hanna, omar] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind')];
  const waits = async (...pages: Browser[]) => { for (const page of pages) assert.deepEqual((await page.asks('hand-in', { do: 'wait-for-device' }))!.said, { done: null }); };
  const lines = () => at.disk.files.get('desk/people.jsonl')!.split('\n').filter((line) => line.includes('"kind":"thrown"')).length;
  await waits(hanna, omar);
  /** Whoever has asked looks no more: what matters here is what the others see. */
  const tablet = await at.browser(null, 'tablet', { keys: ring('a tablet', 'none') });
  await tablet.press('add-device');
  await tablet.sight(false);
  await omar.asks('hand-in', { do: 'stop-waiting' });
  await waits(omar);
  await at.pass(SOON);
  assert.deepEqual([asksOn(hanna), asksOn(omar), lines()], [['tablet'], [], 0]);
  await hanna.asks('hand-in', { do: 'stop-waiting' });
  await at.pass(SOON);
  assert.deepEqual([asksOn(hanna), lines()], [[], 1]);
  const strangers = [];
  for (let n = 0; n < 6; n += 1) { const one = await at.browser(null, n === 0 ? 'tablet' : 'phone', { keys: ring(`stranger ${n}`, 'none') }); await one.press('add-device'); await one.sight(false); strangers.push(one); await at.pass(10); }
  await at.pass(SOON);
  assert.deepEqual(asksOn(omar), Array(5).fill('phone'));
  /** One that begins anew stands there once. */
  await strangers[5]!.sight(true);
  await strangers[5]!.press('leave-door');
  await strangers[5]!.press('add-device');
  await at.pass(SOON);
  assert.equal(asksOn(omar).length, 5);
});

test('#keys-second: a second key is made and vouched for in one go, and is offered once', async () => {
  const at = await house(['returns']);
  const hanna = await at.browser('Hanna Wilk');
  await hanna.go(ROW.returns);
  await hanna.press('30 days');
  assert.equal(hanna.state.given.log.filter(({ kind }: { kind: string }) => kind === 'second-key').length, 1);
  hanna.window.elsewhere = ring('a small key', 'none');
  await hanna.press('second-key');
  assert.deepEqual(hanna.window.asked.slice(-2).map(({ said }) => /"form":"([^"]+)"/.exec(said)![1]), ['front-desk joins 1', 'front-desk key 1']);
  await at.pass(3 * SOON);
  assert.deepEqual(keysOf(hanna).map(({ why, waits, ended }) => [why, waits, ended]), [[null, false, null], [null, false, null]]);
  assert.equal(at.own.computer('Attic').counts.size, 3);
  assert.equal(hanna.state.given.log.filter(({ kind }: { kind: string }) => kind === 'second-key').length, 0);
});

test('#keys-removed: a key that was removed opens nothing at once, its device hears it, and it is gone when every computer has confirmed it', async () => {
  const at = await house(['returns']);
  const { hanna, other } = await asking(at);
  await letsIn(at, hanna, digitsOn(other));
  const id = meIn(other).key;
  /** Every computer has taken the new key in before one of them sleeps. */
  await at.pass(SOON);
  const studio = at.own.computer('Studio');
  studio.silent = true;
  await hanna.room('keys');
  await hanna.press(hanna.buttons().find((one) => one.act === 'ask-remove' && one.value === id)!);
  await hanna.press('remove-key');
  assert.match(hanna.window.asked.at(-1)!.said, /"form":"front-desk end 1"/);
  /** A computer hears of the end at one round and says at the next that it counts the key no more. */
  await at.pass(3 * SOON);
  assert.deepEqual([other.state.door.kind, other.state.door.from], ['removed', 'phone']);
  assert.equal(other.state.given, null);
  assert.equal((await other.asks('hand-in', { do: 'no-second-key' }))!.status, 404);
  const [key] = keysOf(hanna).filter((one) => one.ended);
  assert.deepEqual([key!.ended!.left, key!.ended!.confirmed], [[{ on: 'Studio', project: null }], [{ on: 'Attic', project: null }, { on: 'Mill', project: null }]]);
  studio.silent = false;
  await at.pass(MINUTE);
  assert.deepEqual(keysOf(hanna).map((one) => one.id), [meIn(hanna).key]);
  assert.equal(hanna.state.given.removed[0].id, id);
  await other.reload();
  assert.equal(other.state.door.kind, 'removed');
});

test('nobody loses the last key, whatever the page sends, and of two removals at once one key stays', async () => {
  const at = await house(['returns']);
  const { hanna, other } = await asking(at);
  const end = async (page: Browser, key: string, moment: string) => { const { person, key: by } = meIn(page); const text = endText({ person, key, by, at: moment }); const { signed } = await page.window.signWithFinger(canonical(text), { site: at.site, keys: [] }); return { do: 'end-key', end: { ...text, signed: { ...signed, session: null } } }; };
  assert.deepEqual((await hanna.asks('hand-in', await end(hanna, meIn(hanna).key, '2026-12-23T04:57:20Z')))!.said, { refused: 'last-key' });
  await letsIn(at, hanna, digitsOn(other));
  const [one, two] = [await end(hanna, meIn(other).key, '2026-12-23T04:57:20Z'), await end(other, meIn(hanna).key, '2026-12-23T04:57:20Z')];
  /** Both stand at the door and go in at the same moment. */
  const first = at.own.hold('hand-in');
  const asked = [hanna.asks('hand-in', one)];
  await first.reached;
  const second = at.own.hold('hand-in');
  asked.push(other.asks('hand-in', two));
  await second.reached;
  first.go();
  second.go();
  const said = await Promise.all(asked);
  assert.equal(said.filter((reply) => reply!.said.done === null).length, 1);
  assert.equal(said.filter((reply) => reply!.status === 200).length <= 2, true);
  for (const page of [hanna, other]) await page.sight(false);
  await at.pass(MINUTE);
  for (const page of [hanna, other]) await page.sight(true);
  const left = hanna.state.door ? other : hanna;
  assert.equal(keysOf(left).length, 1);
});

test('a computer that knows no key of a person wants its digits, and only whoever runs the page hears the names of the computers', async () => {
  const at = await house(['returns']);
  const attic = at.own.computer('Attic');
  attic.learns = false;
  const [hanna, omar] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind')];
  await at.pass(MINUTE);
  assert.deepEqual([hanna.state.given.unknownKey, omar.state.given.unknownKey], [null, null]);
  attic.counts.clear();
  await at.pass(MINUTE);
  const { digits, ...asked } = hanna.state.given.unknownKey;
  assert.match(digits, /^\d{20}$/);
  assert.deepEqual(asked, { project: null, computers: [{ name: 'Attic', has: false }, { name: 'Studio', has: true }, { name: 'Mill', has: true }] });
  assert.deepEqual({ ...omar.state.given.unknownKey, digits: '' }, { project: 'Returns portal', digits: '', computers: [] });
  assert.ok(!JSON.stringify(omar.state.given).includes('Attic'));
});

test('a browser that lost its memory asks its key whose it is, and a key that nobody knows opens nothing', async () => {
  const at = await house(['returns']);
  const hanna = await at.browser('Hanna Wilk');
  assert.deepEqual(hanna.window.asked.map(({ said }) => /"kind":"([^"]+)"/.exec(said)?.[1] ?? said), ['', 'enter']);
  await hanna.reload();
  assert.equal(hanna.state.door, null);
  assert.equal(hanna.window.asked.length, 2);
  const nobody = ring('a stranger');
  const other = await at.browser(null, 'phone', { keys: nobody });
  await other.window.makeKey('for another page', { site: at.site, name: 'x', keys: [] });
  await other.press('sign-in');
  assert.equal(other.state.door.kind, 'stranger');
  assert.ok(other.says('Not confirmed. Nothing happened.'));
  const reply = await at.ask(`${PAGE}/enter`, { method: 'POST', headers: {}, body: new TextEncoder().encode(JSON.stringify({ key: nobody.keys[0]!.id })) });
  assert.equal(reply!.status, 404);
});

test('a browser says before the first touch what it cannot do: call from a tab of an iPhone, or make a key', async () => {
  const at = await house(['returns']);
  const page = await at.browser(null, 'phone');
  assert.ok(page.has('Open with my key'));
  page.notices.can = 'iphone';
  await page.reload();
  assert.ok(page.says('Put this page on your Home Screen first'));
  page.notices.can = 'ready';
  page.window.can = 'none';
  await page.reload();
  assert.ok(page.says('This browser cannot make a key'));
});

test('where each touch opens one window, a browser without a memory finds its key with the first one, says so, and is in with the second', async () => {
  const at = await house(['returns']);
  await at.browser('Hanna Wilk');
  const page = await at.browser(null, 'phone', { keys: at.rings.get('Hanna Wilk')! });
  page.window.isStrict = true;
  await page.press('sign-in');
  assert.ok(page.says('Touch once more') && page.says('Your key is found. Your browser wants one more touch before you are in.'));
  assert.ok(!page.says('Nothing happened') && !page.says('This page opens with a key'));
  page.window.refuses = true;
  await page.press('Open with my key');
  assert.ok(page.says('Not confirmed. Nothing happened.') && page.says('Touch once more'));
  page.window.refuses = false;
  await page.press('Open with my key');
  assert.equal(page.state.door, null);
  assert.equal(page.state.given.you.name, 'Hanna Wilk');
});

test('a device whose clock is hours wrong reads and signs by the hour of the desk', async () => {
  const at = await house(['returns']);
  const hanna = await at.browser('Hanna Wilk');
  hanna.clockIs(3 * 3_600_000);
  await hanna.reload();
  assert.equal(hanna.state.door, null);
  hanna.clockIs(-26 * 3_600_000);
  await at.pass(SOON);
  assert.equal(hanna.state.door, null);
  await hanna.reload();
  await hanna.go(ROW.returns);
  await hanna.press('30 days');
  await at.pass(12_000);
  assert.equal(at.projects['returns']!.answers.length, 1);
});

test('a device whose key was removed forgets everything that was written on it, and knows only that it was removed', async () => {
  const at = await house(['returns', 'money']);
  const { hanna, other } = await asking(at);
  await letsIn(at, hanna, digitsOn(other));
  const { key } = meIn(other);
  await other.network(false);
  await other.files('say', { name: 'Prices.txt', type: 'text/plain', text: 'one, two' });
  await other.go(ROW.returns);
  await other.files(ROW.returns, { name: 'Days.txt', type: 'text/plain', text: 'thirty' });
  await other.answer('Thirty, as the warehouse says.');
  await other.press('Send');
  await other.go(ROW.money);
  await other.write(ROW.money, 'Ask the warehouse first.');
  assert.ok([...other.memory.keys()].some((name) => name.startsWith('file ')) && JSON.stringify([...other.memory]).includes('Ask the warehouse'));
  await hanna.press(hanna.buttons().find((one) => one.act === 'ask-remove' && one.value === key)!);
  await hanna.press('remove-key');
  const isEmpty = () => {
    assert.equal(other.state.door.kind, 'removed');
    assert.deepEqual([[...other.memory.keys()].sort(), other.memory.get('me')], [['device', 'kept', 'me'], { gone: true }]);
    assert.doesNotMatch(JSON.stringify([other.memory.get('kept'), other.state.drafts, other.state.sending, other.state.files]), /warehouse|Days|Prices|121/);
  };
  await other.network(true);
  await at.pass(SOON);
  isEmpty();
  await other.reload();
  await at.pass(SOON);
  isEmpty();
  /** It can come back as a new device. */
  await hanna.press('add-device');
  await other.press('add-device');
  await at.pass(SOON);
  assert.equal(other.state.door.kind, 'device');
});

test('whoever tries the demo hears what was wrong with the digits, types them again, and gets in', async () => {
  const at = await house(['returns']);
  const hanna = await at.browser('Hanna Wilk', 'computer');
  await waitsForDevices(at, hanna);
  const types = (typed: string) => typesDigits(at, hanna, typed);
  assert.match(await types('1234'), /^Those are 4 digits, and the new device shows 20\./);
  assert.match(await types('1'.repeat(20)), /^No device waits here\./);
  const adds = async (word: string) => { const other = await at.browser(null, 'computer', { keys: ring(word, 'none') }); await other.press('add-device'); return other; };
  const other = await adds('the first one');
  const digits = digitsOn(other);
  const wrong = `${digits.slice(0, 19)}${(Number(digits[19]) + 1) % 10}`;
  assert.match(await types(wrong), /^Those are not its digits\..* 4 tries are left\.$/);
  assert.equal(await types(digits.replace(/.{4}/g, '$& ')), 'The new device is in.');
  assert.equal(other.state.door, null);
  /** A second one comes later than anybody waits who has pressed the button once. */
  await at.pass(11 * MINUTE);
  const late = await adds('the second one');
  assert.equal(await types(digitsOn(late)), 'The new device is in.');
  assert.equal(late.state.door, null);
  const third = await adds('the third one');
  const all = [];
  for (let n = 0; n < 5; n += 1) all.push(await types(`${digitsOn(third).slice(1)}0`));
  assert.match(all[3]!, /One try is left\.$/);
  assert.match(all[4]!, /no try is left/);
  await third.press('Back');
  await third.press('add-device');
  assert.equal(await types(digitsOn(third)), 'The new device is in.');
  assert.equal(third.state.door, null);
});
