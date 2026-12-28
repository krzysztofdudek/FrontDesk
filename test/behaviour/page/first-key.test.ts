import assert from 'node:assert/strict';
import test from 'node:test';
import { agentsComputer } from '../../../sim/command.ts';
import type { Browser } from '../../../sim/house.ts';
import type { Device } from '../../../sim/page.ts';
import { ring } from '../../../sim/things/key-window.ts';
import { clock } from '../../../sim/worlds/hanna-asks.ts';
import { open } from '../../../sim/worlds/hanna-page.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';
import { twoAreas } from '../../../sim/worlds/two-areas.ts';

const [SOON, MINUTE] = [2_000, 60_000];
const EACH: Device[] = ['phone', 'computer'];
/** A desk whose settings let Studio print the digits, and Hanna, who has run it for long. */
async function sitting() {
  const { at } = await twoAreas({ 'first-keys': ['Studio'] });
  const studio = agentsComputer({ called: 'Studio', desk: { ask: at.own.ask, clock: at.clock }, thread: null });
  const prints = async () => { const { says } = await studio.types('first-key', '--again'); return /  (\d{4} \d{4})  /.exec(says)![1]!; };
  const comes = (name = 'her new phone', keys = ring(name)) => at.browser(null, 'phone', { keys });
  return { at, prints, comes };
}
const types = async (page: Browser, digits: string) => { await page.write('digits', digits); await page.press('first-digits'); };
const wrongOf = (digits: string) => `${digits.slice(0, 8)}${(Number(digits[8]) + 1) % 10}`;
const callsOf = (at: Awaited<ReturnType<typeof sitting>>['at']) => at.own.heard.filter(({ door }) => door === 'first-key').length;
const [NOT_ADDED, NEEDS] = ['This device was not added. Take one that is already in, open More, Your keys, Add a device, and try again here.', 'Adding needs a device of yours that is already in.'];
const toastOf = (page: Browser) => page.state.toast?.name ?? null;

test('#first-phone: the first device types the eight digits, makes its key with one more touch, and is in as whoever runs the page', async () => {
  for (const device of EACH) assert.ok(reach('first-phone', device).says('The digits work once, until 10:57.'));
  const { at, prints, comes } = await sitting();
  const digits = await prints();
  const held = ring('her new phone');
  const phone = await comes(held.name, held);
  assert.ok(phone.says('Nobody runs this page yet'));
  await phone.write('digits', digits.slice(0, 8));
  assert.equal(phone.button('Go on').off, true);
  await phone.write('digits', digits);
  /** Enter does what the button does. */
  await phone.event({ what: 'key', key: 'Enter', field: 'digits' });
  /** No key is made before the digits are good, and nothing asks for a finger by itself. */
  assert.deepEqual([held.keys.length, phone.state.finger, phone.has('make-first')], [0, null, true]);
  await phone.press('make-first');
  assert.deepEqual([phone.state.door, phone.state.given.you.name, phone.state.given.you.runs], [null, 'Hanna Wilk', true]);
  assert.ok(!JSON.stringify([...phone.memory.values()]).includes(digits.replace(' ', '')) && !JSON.stringify([...phone.memory.values()]).includes(digits));
  await phone.reload();
  assert.equal(phone.state.given.you.name, 'Hanna Wilk');
});

test('an iPhone hears of its Home Screen before the digits are asked for, and a browser that can make no key asks for none', async () => {
  const { prints, comes } = await sitting();
  const digits = await prints();
  const phone = await comes();
  phone.notices.can = 'iphone';
  await phone.reload();
  assert.ok(phone.says('Put this page on your Home Screen first') && !phone.says('Nobody runs this page yet'));
  await phone.press('Go on in the browser');
  await types(phone, digits);
  assert.ok(phone.has('make-first'));
  const old = await comes('an old browser');
  await old.event({ what: 'makes', is: 'none' });
  assert.ok(old.says('Open the page in another browser') && !old.says('Nobody runs this page yet'));
});

test('#first-phone-wrong: wrong digits are counted by the desk, and the page says how many tries are left', async () => {
  for (const device of EACH) assert.ok(reach('first-phone-wrong', device).says('You can try 3 more times.'));
  const { prints, comes } = await sitting();
  const digits = await prints();
  const [phone, other] = [await comes(), await comes('another one')];
  for (const page of [phone, other, phone]) await types(page, wrongOf(digits));
  assert.ok(phone.says('These are not the digits. You can try 2 more times.') && phone.button('Go on').off === true);
  await types(phone, digits);
  await phone.press('make-first');
  assert.equal(phone.state.given.you.name, 'Hanna Wilk');
});

test('#first-phone-ended: after five wrong tries or fifteen minutes the page names the command, and takes the new digits as soon as they are there', async () => {
  for (const device of EACH) assert.deepEqual(reach('first-phone-ended', device).buttons().map(({ act, value }) => [act, value]), [['copy', 'front-desk first-key']]);
  const { at, prints, comes } = await sitting();
  const digits = await prints();
  const phone = await comes();
  for (let n = 0; n < 5; n += 1) await types(phone, wrongOf(digits));
  assert.ok(phone.says('These digits no longer work'));
  const next = await prints();
  await at.pass(2 * SOON);
  assert.ok(phone.says('Nobody runs this page yet'));
  await at.pass(15 * MINUTE);
  assert.ok(phone.says('These digits no longer work'));
  const last = await prints();
  await at.pass(2 * SOON);
  assert.notEqual(last, next);
  await types(phone, last);
  await phone.press('make-first');
  assert.equal(phone.state.given.you.name, 'Hanna Wilk');
});

test('#keys-taken-away: a device whose key was taken away says when, forgets what was written on it, and leads to the new digits', async () => {
  for (const device of EACH) assert.ok(reach('keys-taken-away', device).says('Somebody did it on 23 December at 10:44'));
  const { at, prints, comes } = await sitting();
  const [hanna, laptop] = [await at.browser('Hanna Wilk'), await at.browser('Hanna Wilk', 'computer')];
  await hanna.write('say', 'The gate is open.');
  const digits = await prints();
  await at.pass(2 * SOON);
  assert.ok(hanna.says('All your keys were taken away') && laptop.says('If it was not you, go to that computer first.'));
  assert.ok(!JSON.stringify([...hanna.memory.values()]).includes('The gate is open.'));
  await hanna.reload();
  await hanna.press('new-digits');
  await types(hanna, digits);
  await hanna.press('make-first');
  assert.equal(hanna.state.given.you.name, 'Hanna Wilk');
  /** The other one has no digits any more, and asks to be added like any device. */
  await laptop.press('new-digits');
  assert.ok(laptop.says('These digits no longer work'));
  await laptop.reload();
  assert.ok(laptop.says(NEEDS));
  await laptop.press('Add this device');
  assert.deepEqual([laptop.state.door.kind, toastOf(laptop), laptop.says(NOT_ADDED), laptop.says(NEEDS)], ['taken', null, true, false], 'nobody waits for it');
  await hanna.asks('hand-in', { do: 'wait-for-device' });
  await laptop.press('Add this device');
  assert.equal(laptop.state.door.kind, 'device');
  /** Nobody else is asked for digits. */
  const stranger = await comes('a stranger');
  assert.equal(stranger.state.door.kind, 'stranger');
});

test('digits that are printed while the page lies open come with the next look at it, and take nothing from a device that asks to be added', async () => {
  const { at, prints, comes } = await sitting();
  const hanna = await at.browser('Hanna Wilk');
  await hanna.asks('hand-in', { do: 'wait-for-device' });
  const [phone, tablet] = [await comes(), await comes('a tablet')];
  await tablet.press('add-device');
  await prints();
  for (const page of [phone, tablet]) { await page.sight(false); await page.sight(true); }
  assert.deepEqual([phone.state.door.kind, tablet.state.door.kind], ['digits', 'device']);
});

test('when an answer is lost the same key goes there once more, and no second one is made', async () => {
  const { at, prints, comes } = await sitting();
  const digits = await prints();
  const held = ring('her new phone');
  const phone = await comes(held.name, held);
  at.own.loses.add('first-key');
  await types(phone, digits);
  assert.deepEqual([toastOf(phone), phone.state.door.person], ['cannotTell', null]);
  at.own.loses.clear();
  await phone.press('first-digits');
  at.own.loses.add('first-key');
  await phone.press('make-first');
  assert.deepEqual([toastOf(phone), phone.state.door.kind, held.keys.length], ['cannotTell', 'digits', 1]);
  /** The desk has taken the key. Neither the look at the page nor the end of the minutes sends the person away. */
  at.own.loses.clear();
  await phone.sight(false);
  await phone.sight(true);
  await at.pass(16 * MINUTE);
  await phone.press('make-first');
  assert.deepEqual([phone.state.given.you.name, held.keys.length, callsOf(at)], ['Hanna Wilk', 1, 4]);
});

test('an iPhone hears of its Home Screen before it is asked for digits, and a browser that can make no key uses none up', () => {
  const page = open({ who: 'hanna', device: 'phone' }, () => {}, { door: { kind: 'stranger' }, homeFirst: true });
  const digits = (one: typeof page) => { one.event({ what: 'digits-wait', until: clock('10:57'), ends: Date.parse(clock('10:57')) }); };
  digits(page);
  assert.ok(page.says('Put this page on your Home Screen first') && !page.says('Nobody runs this page yet'));
  page.press('Go on in the browser');
  assert.ok(page.says('Nobody runs this page yet'));
  const unlocked = open({ who: 'hanna', device: 'phone' }, () => {}, { door: { kind: 'stranger' } });
  unlocked.event({ what: 'makes', is: 'no-lock' });
  digits(unlocked);
  unlocked.write('digits', '4821 9035');
  unlocked.press('first-digits');
  assert.ok(unlocked.says('Set a lock on this device') && !unlocked.wanted.some((one: { want: string }) => one.want === 'first-digits'));
});

test('#first-phone-right: once the digits are right the page still says until when they work', () => {
  for (const device of EACH) { const page = reach('first-phone-right', device); assert.ok(page.says('The digits are right') && page.has('make-first') && page.says('The digits work once, until 10:57.')); }
});

test('#first-phone-own-key: from the door for a key the way leads back to the digits, with the tries that were left, for as long as they wait', async () => {
  for (const device of EACH) { const page = reach('first-phone-own-key', device); assert.ok(page.says('This page opens with a key') && page.has('Back')); page.press('Back'); assert.ok(page.says('Nobody runs this page yet')); }
  const { at, prints, comes } = await sitting();
  const digits = await prints();
  const phone = await comes();
  await types(phone, wrongOf(digits));
  await phone.press('has-key');
  await phone.sight(false);
  await phone.sight(true);
  await phone.press('Back');
  assert.ok(phone.says('You can try 4 more times.'));
  await phone.press('has-key');
  await at.pass(15 * MINUTE);
  assert.deepEqual([phone.has('Back'), phone.has('sign-in')], [false, true]);
  /** New ones are there, with all their tries. */
  const next = await prints();
  await phone.sight(false);
  await phone.sight(true);
  await phone.press('Back');
  assert.ok(phone.says('Nobody runs this page yet') && !phone.says('more times'));
  await types(phone, next);
  await phone.press('make-first');
  assert.equal(phone.state.given.you.name, 'Hanna Wilk');
});

test('#first-open-early, #device-removed: a device that nobody waits for hears what to do, and the same button works as soon as one waits', async () => {
  for (const device of EACH) assert.ok(reach('first-open-early', device).says(NOT_ADDED));
  const { at, comes } = await sitting();
  const [hanna, tablet] = [await at.browser('Hanna Wilk'), await comes('a tablet')];
  assert.ok(tablet.says(NEEDS) && !tablet.says(NOT_ADDED));
  await tablet.press('add-device');
  assert.ok(tablet.says(NOT_ADDED) && !tablet.says(NEEDS));
  await hanna.asks('hand-in', { do: 'wait-for-device' });
  await tablet.press('add-device');
  assert.equal(tablet.state.door.kind, 'device');
  const removed = reach('device-removed', 'phone');
  assert.ok(!removed.says(NOT_ADDED) && !removed.says(NEEDS));
  removed.press('add-device');
  removed.finger();
  removed.event({ what: 'key-made', key: null });
  assert.ok(removed.says('This device was removed') && removed.says(NOT_ADDED));
});

test('somebody else who has a key comes in with a new browser while the digits wait', async () => {
  const { at, prints } = await sitting();
  await prints();
  const omar = await at.browser(null, 'computer', { keys: at.rings.get('Omar Lind')! });
  await omar.press('has-key');
  await omar.sight(false);
  await omar.sight(true);
  await omar.press('sign-in');
  assert.deepEqual([omar.state.door, omar.state.given.you.name], [null, 'Omar Lind']);
});

test('a finger that is not given makes no key, and without a network nothing is said to be over', async () => {
  const { prints, comes, at } = await sitting();
  const hanna = await at.browser('Hanna Wilk');
  const digits = await prints();
  const held = ring('her new phone');
  const phone = await comes(held.name, held);
  await types(phone, digits);
  phone.window.refuses = true;
  await phone.press('make-first');
  assert.deepEqual([toastOf(phone), phone.has('make-first'), held.keys.length], ['notConfirmed', true, 0]);
  await at.pass(2 * SOON);
  at.own.silent = true;
  await hanna.press('new-digits');
  assert.deepEqual([hanna.state.door.kind, toastOf(hanna)], ['taken', 'notSent']);
});

test('#first-open-no-site: a browser that allows no keys for the name in this address says why, stays there, and nobody looks at a window that never comes', async () => {
  for (const device of EACH) { const page = reach('first-open-no-site', device); assert.equal(page.state.finger, null); page.press('Copy for an agent'); assert.match(page.copied!, /the address of Front Desk, ask\.hannawilk\.example, for/); }
  const { at, prints, comes } = await sitting();
  const digits = await prints();
  const phone = await comes();
  phone.window.isShared = true;
  await types(phone, digits);
  await phone.press('make-first');
  await at.pass(MINUTE);
  assert.ok(phone.says('Browsers allow no keys at this address') && phone.says('The name in attic.hanna.example:8443 is shared by many networks'));
  assert.deepEqual([phone.state.finger, phone.has('make-first')], [null, false]);
});

test('a browser that fails in a way nobody foresaw says that nothing happened, and lets the person try again', async () => {
  const { prints, comes } = await sitting();
  const digits = await prints();
  const phone = await comes();
  await types(phone, digits);
  const { makeKey } = phone.window;
  phone.window.makeKey = async () => { throw new TypeError('older than the page'); };
  await phone.press('make-first');
  assert.deepEqual([phone.state.finger, toastOf(phone)], [null, 'notConfirmed']);
  phone.window.makeKey = makeKey;
  await phone.press('make-first');
  assert.equal(phone.state.given.you.name, 'Hanna Wilk');
});
