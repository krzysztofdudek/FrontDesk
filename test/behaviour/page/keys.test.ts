import assert from 'node:assert/strict';
import test from 'node:test';
import type { Device, Page } from '../../../sim/page.ts';
import type { Given } from '../../../sim/things/given.ts';
import { clock, key } from '../../../sim/worlds/hanna-asks.ts';
import { open, type Who } from '../../../sim/worlds/hanna-page.ts';
import { DIGITS, reach } from '../../../sim/worlds/hanna-states.ts';

const EACH: Device[] = ['phone', 'computer'];
const BOTH: Who[] = ['hanna', 'omar'];
const MINUTE = 60_000;
const did = (page: Page) => page.desk.sent.map(({ do: what }) => what);
const removable = (page: Page) => page.buttons().filter(({ act }) => act === 'ask-remove').map(({ value }) => value);
/** Your keys, of somebody whose keys stand in the given way. */
const ring = (change: (given: Given) => void, who: Who = 'hanna', device: Device = 'phone') => { const page = open({ who, device }, change); page.press('go'); page.press('Your keys'); return page; };
const press = (page: Page, act: string, value: string) => { const one = page.buttons().find((found) => found.act === act && found.value === value); assert.ok(one, `${act} ${value}`); page.after(800); page.pressNow(one); };
const end = (page: Page, id: string) => { press(page, 'ask-remove', id); page.press('remove-key'); page.finger(); };
const toastOf = (page: Page) => page.state.toast?.name ?? null;

test('#keys, #keys-full: each key with its last use and its keeper', () => {
  for (const device of EACH) {
    const page = reach('keys', device);
    for (const says of ['This device. Since 3 November', 'Kept by Apple', 'Last used yesterday, 21:40', 'Kept by Google']) assert.ok(page.says(says), says);
    assert.ok(reach('keys-full', device).says('Work laptop with a very long name'));
    page.press('More');
    assert.equal(page.state.place, 'more');
  }
});

test('the page names the way back without any key: at the computer of the desk for whoever runs it, and from them for everybody else', () => {
  const ways = BOTH.map((who) => ring(() => {}, who).lines().filter((line) => line.includes('Lost a device?') || line.includes('If no key is left')));
  assert.deepEqual(ways, [['Lost a device? Remove it here from another one. If no key is left, the computer this page runs on can let you in again.'], ['Lost a device? Remove it here from another one. If no key is left, ask Hanna Wilk for a new link.']]);
});

test('#keys-remove: it asks once, says on which devices the key is, and names each key that it had let in', () => {
  for (const device of EACH) {
    const page = reach('keys-remove', device);
    for (const says of ['This key is on every device with your Google account. All of them are locked out.', 'Answers that a project already has still count. Others do not go out.', 'on 12 December, and that key stays. If it was not you, remove it.']) assert.ok(page.says(says), says);
    page.press('Leave it');
    assert.deepEqual([page.state.sure, did(page)], [null, []]);
    const own = reach('keys-remove', device, 'omar');
    assert.ok(own.says('This is the device you are using. The page will close here at once. This key is on every device with your Apple account.'));
    const next = reach('keys-remove', device);
    next.press('Remove Tablet');
    assert.equal(next.state.sure, 'let in');
    assert.ok(next.says('This key may be on other devices of yours too. They are locked out with it.'), 'nobody knows who keeps it');
  }
});

test('only the finger ends a key', () => {
  for (const who of BOTH) {
    const page = reach('keys-remove', 'phone', who);
    page.press('remove-key');
    assert.deepEqual([page.state.finger.why, did(page)], ['endKey', []]);
    page.finger(false);
    assert.deepEqual([did(page), page.state.door], [[], null]);
    page.press('remove-key');
    page.finger();
    assert.deepEqual(did(page), ['end-key']);
  }
});

test('who keeps a key is said only when it is known, and a key that lies in one place is on no other', () => {
  const said: [string, Partial<Given['keys'][number]>, string | null][] = [
    ['an account', { keeper: 'Google' }, 'This key is on every device with your Google account.'], ['nobody knows', { keeper: null }, 'This key may be on other devices of yours too.'],
    ['nobody said whether it can be copied', { keeper: null, copies: undefined as never }, 'This key may be on other devices of yours too.'],
    ['one computer', { keeper: null, copies: false }, null], ['a USB key', { device: 'usb', keeper: null, copies: false }, null],
  ];
  for (const [what, change, says] of said) {
    const page = ring((given) => { Object.assign(given.keys[1]!, change); });
    press(page, 'ask-remove', page.desk.given.keys[1]!.id);
    if (says) assert.ok(page.says(says), what);
    else assert.ok(page.says('This device will no longer open the page. Answers that a project already has still count. Others do not go out.') && !page.says('This key'), what);
    assert.ok(!page.says('Kept by null') && !page.says('Kept by undefined'), what);
  }
});

test('#keys-last: the last key that counts has no Remove, and no way past the page takes it', () => {
  for (const device of EACH) for (const who of BOTH) {
    const page = reach('keys-last', device, who);
    const own = `key of ${device}`;
    assert.ok(page.says(who === 'hanna' ? 'This is your only key. Add a second one first, or tell the coordinator to remove it.' : 'This is your only key. Add a second one first, or ask Hanna Wilk to remove it.'));
    assert.deepEqual(removable(page), []);
    page.event({ what: 'press', act: 'ask-remove', value: own });
    page.event({ what: 'press', act: 'remove-key', value: own });
    assert.deepEqual([page.state.sure, page.state.finger, did(page)], [null, null, []]);
  }
  assert.ok(ring((given) => { given.keys.length = 1; given.you.coordinator = false; }).says('or tell an agent to remove it.'));
});

test('a key that does not count yet is no second one', () => {
  const never: [string, (given: Given) => void][] = [
    ['waits for its digits', ({ keys }) => { keys[1]!.why = 'waits-for-digits'; }], ['nobody says whether it counts', ({ keys }) => { keys[1]!.why = undefined as never; }], ['waits to be let in', ({ keys }) => { keys[1]!.waits = true; }],
    ['has ended', ({ keys }) => { keys[1]!.ended = { at: clock('10:41'), left: [], confirmed: [] }; }], ['is that of a counter', ({ keys }) => { keys[1]!.device = 'counter'; }],
  ];
  for (const [what, change] of never) {
    const page = ring(change);
    assert.ok(!removable(page).includes('key of phone') && page.says('This is your only key.'), what);
  }
});

test('a key that stops counting while its removal stands open can no longer be the way out', () => {
  const page = reach('keys-remove', 'phone', 'omar');
  page.desk.given.keys[1]!.why = 'waits-for-digits';
  page.give();
  page.event({ what: 'press', act: 'remove-key', value: 'key of phone' });
  assert.deepEqual([page.state.finger, did(page)], [null, []]);
});

test('#key-ended: until each computer has confirmed the end nothing says that the key is removed', () => {
  for (const device of EACH) for (const who of BOTH) {
    const page = reach('key-ended', device, who);
    assert.ok(page.says(who === 'hanna' ? 'Ended at 10:42. Studio has not confirmed it yet. There the key still works.' : 'Ended at 10:42. The computer of Returns portal has not confirmed it yet. There the key still works.'));
    assert.ok(!page.says('is removed') && !page.says('Studio has confirmed'));
    page.desk.confirms(page.desk.given.keys[1]!.id);
    page.give();
    assert.ok(page.says(who === 'hanna' ? 'is removed. Attic and Studio have confirmed it.' : 'is removed. The computer of Returns portal has confirmed it.'));
    assert.equal(page.desk.given.keys.length, 1);
  }
});

test('a key that is gone without a word of who confirmed it is not called removed', () => {
  const page = reach('key-ended');
  page.desk.given.keys.splice(1, 1);
  page.give();
  assert.equal(toastOf(page), null);
});

test('#key-end-late: after ten minutes somebody has to look', () => {
  for (const device of EACH) {
    const page = reach('key-end-late', device);
    assert.ok(page.says('Ended at 10:31. Studio has not confirmed it for 11 minutes. There the key still works. Somebody has to look there. Tell the coordinator.'));
    assert.ok(reach('key-end-late', device, 'omar').says('The computer of Returns portal has not confirmed it for 11 minutes. There the key still works. Somebody has to look there. Tell Hanna Wilk.'));
    const ends = reach('key-ended', device);
    ends.after(9 * MINUTE);
    assert.ok(ends.says('Studio has not confirmed it yet.') && !ends.says('Somebody has to look there.'));
    ends.after(MINUTE);
    assert.ok(ends.says('Studio has not confirmed it for 10 minutes.') && ends.says('Somebody has to look there.'));
  }
  const alone = ring((given) => { given.you.coordinator = false; given.keys[1]!.ended = { at: clock('10:31'), left: [{ on: 'Studio', project: null }], confirmed: [] }; });
  assert.ok(alone.says('Studio has not confirmed it for 11 minutes.') && alone.says('Somebody has to look there. Tell an agent.'));
});

test('#keys-let-in: a key that a removed one had let in stands there with both ways out', () => {
  for (const device of EACH) for (const who of BOTH) {
    const page = reach('keys-let-in', device, who);
    assert.ok(page.says(`${device === 'phone' ? 'Laptop' : 'Phone'}, whose key has ended, let this one in on 12 December. If it was not you, remove it.`));
    page.press('It was me');
    assert.deepEqual([did(page), page.says('whose key has ended')], [['was-me'], false]);
    assert.ok(removable(page).includes('let in'), 'it is a key like the others from now on');
    const not = reach('keys-let-in', device, who);
    end(not, 'let in');
    assert.deepEqual(did(not), ['end-key']);
  }
  const page = reach('keys-remove');
  page.press('remove-key');
  page.finger();
  assert.ok(page.says('Laptop, whose key has ended, let this one in on 12 December.'), 'as soon as the old one has ended');
});

test('#stranger: the key of this device closes the page here, and a counter goes at once', () => {
  for (const device of EACH) {
    const page = reach('stranger', device);
    assert.ok(page.says('This page opens with a key') && !page.says('Hanna'));
    page.press('Open with my key');
    page.finger();
    assert.equal(did(page).at(-1), 'enter');
    const counter = ring((given) => { given.keys.push(key('counter', null, { computer: 'Studio' })); }, 'hanna', device);
    assert.ok(counter.says('Counter on “Studio”') && counter.says('Sees how many questions wait and which projects ask'));
    press(counter, 'ask-remove', 'key of counter');
    assert.ok(counter.says('The counter will stop showing how many questions wait.') && !counter.says('Answers given with it'));
    counter.press('remove-key');
    counter.finger();
    assert.ok(!counter.says('Counter') && !counter.says('has not confirmed'));
  }
});

test('#keys-one, #second-key: one keeper for all is said with what it means, and a key kept elsewhere ends that', () => {
  for (const device of EACH) {
    const page = reach('keys-one', device);
    assert.ok(page.says('All your keys are kept by Apple.') && page.says('A key kept by Apple is on every device of that account. When you lose one of them and remove the key, all are locked out.'));
    assert.ok(reach('second-key', device).says('A key kept by Apple is on every device of that account.'));
    page.press('Make a second key');
    page.finger();
    page.event({ what: 'key-made', key: 'a new key' });
    assert.deepEqual(did(page), [], 'the present key has to vouch for it');
    page.finger();
    assert.deepEqual([did(page), toastOf(page)], [['vouch'], 'haveSecond']);
    assert.ok(!page.says('All your keys are kept by') && page.says('Kept on the key itself'));
  }
  for (const [what, change, says] of [
    ['nobody knows the keepers', ({ keys }: Given) => { for (const one of keys) one.keeper = null; }, false], ['each lies on one device', ({ keys }: Given) => { for (const one of keys) { one.keeper = 'Apple'; one.copies = false; } }, false],
    ['the only one, of which nobody knows the keeper', ({ keys }: Given) => { keys.length = 1; keys[0]!.keeper = null; }, true],
  ] as const) {
    const page = ring(change);
    assert.equal(page.says('you cannot come back by yourself'), says, what);
    assert.ok(!page.says('is on every device of that account'), what);
  }
});

test('a second key that was not made, or that the present one does not vouch for, is none', () => {
  const page = reach('keys-one');
  page.press('Make a second key');
  page.finger();
  page.event({ what: 'key-made', key: null });
  assert.deepEqual([did(page), toastOf(page), page.state.finger], [[], 'notConfirmed', null]);
  page.press('Make a second key');
  page.finger();
  page.event({ what: 'key-made', key: 'a new key' });
  page.finger(false);
  assert.deepEqual(did(page), []);
});

test('#key-not-known: whoever runs the page types the digits and sees which computer lacks them, and a member reads them out', () => {
  for (const device of EACH) {
    const page = reach('key-not-known', device);
    for (const says of ['Some computers do not know your key yet. Type these 20 digits once on each of them. Until then your answers there wait.', 'Attic has them.', 'Studio does not have them yet.', DIGITS]) assert.ok(page.says(says), says);
    const omar = reach('key-not-known', device, 'omar');
    for (const says of ['The computer of Returns portal does not know your keys yet.', 'Read them to whoever leads it over the phone, not in a message.', DIGITS]) assert.ok(omar.says(says), says);
    assert.ok(!omar.says('Attic') && !omar.says('Studio'), 'the names of the computers are for whoever runs the page');
  }
  const nobody = ring((given) => { given.unknownKey = { project: null, digits: DIGITS, computers: [{ name: 'Attic', has: undefined as never }] }; });
  assert.ok(nobody.says('Attic does not have them yet.'));
});

test('#first-open: an iPhone hears first how the page comes to its Home Screen, and may go on in the browser', () => {
  for (const device of ['phone', 'tablet'] as const) {
    const page = reach('first-open', device);
    assert.ok(page.says('Put this page on your Home Screen first') && page.says('Tap Share, then “Add to Home Screen”') && !page.has('Open with my key'));
    page.press('Go on in the browser');
    assert.ok(page.says('This page opens with a key') && page.has('Open with my key'));
  }
  assert.ok(reach('first-open', 'computer').has('Open with my key'));
});

test('#first-open-key: whoever has the address reads that the page opens with a key, and nothing else', () => {
  for (const device of EACH) {
    const page = reach('first-open-key', device);
    assert.deepEqual(page.buttons().map(({ act }) => act), ['sign-in', 'add-device']);
    assert.ok(page.says('Adding needs a device of yours that is already in.') && !page.says('Hanna'));
    page.press('Open with my key');
    page.finger();
    assert.deepEqual(did(page), ['enter']);
  }
});

test('#first-open-no-key: a browser that cannot make a key gives the address for another one, and a phone without a lock can go back', () => {
  for (const device of EACH) {
    const page = reach('first-open-no-key', device);
    assert.deepEqual(page.buttons().map(({ act }) => act), ['copy']);
    page.press('Open the page in another browser');
    assert.deepEqual([page.copied, toastOf(page)], ['https://ask.hannawilk.example', 'copied']);
    const unlocked = reach('first-open-key', device);
    unlocked.event({ what: 'makes', is: 'no-lock' });
    assert.ok(unlocked.has('Open with my key'), 'a USB key opens it without a lock');
    unlocked.press('Add this device');
    assert.ok(unlocked.says('Set a lock on this device') && unlocked.state.finger === null);
    unlocked.press('Back');
    assert.ok(unlocked.has('Add this device'));
  }
});

test('#keys-add, #keys-add-new: a new device is awaited only after somebody began it here, and shows its own digits', () => {
  for (const device of EACH) {
    const page = reach('keys-add', device);
    assert.ok(page.says('On the new device open ask.hannawilk.example and choose “Add this device”. This page waits for it.'));
    page.press('Stop');
    assert.deepEqual([did(page), page.has('Add a device')], [['wait-for-device', 'stop-waiting'], true]);
    const fresh = reach('keys-add-new', device);
    assert.ok(fresh.says('Type these digits on a device you already use') && fresh.says(DIGITS));
    fresh.press('Back');
    assert.ok(fresh.says('This page opens with a key'));
    const no = open({ who: 'hanna', device }, () => {}, { door: { kind: 'stranger' } });
    no.press('Add this device');
    no.finger();
    no.event({ what: 'key-made', key: null });
    assert.deepEqual([toastOf(no), no.state.door.kind, no.says('This device was not added.')], [null, 'stranger', true]);
  }
});

test('#keys-compare: the digits are typed and never shown, and the new key is let in with the finger alone', () => {
  for (const device of EACH) for (const spaced of [DIGITS, DIGITS.replace(/(.{4})/g, '$1 '), DIGITS.replace(/(.{4})/g, '$1-')]) {
    const page = reach('keys-compare', device);
    assert.ok(!page.says(DIGITS) && page.says('0 of 20'));
    page.write('digits', DIGITS.slice(1));
    assert.throws(() => page.press('Go on'), /does not work now/);
    page.key('Enter', { field: 'digits' });
    assert.equal(page.wanted.filter(({ want }) => want === 'compare').length, 0);
    page.write('digits', spaced);
    page.key('Enter', { field: 'digits' });
    assert.deepEqual(page.wanted.at(-1), { want: 'compare', digits: DIGITS });
    page.event({ what: 'digits', key: 'new' });
    assert.deepEqual([page.state.finger.why, did(page)], ['letIn', []]);
    page.finger();
    assert.deepEqual([did(page), page.state.place, page.state.drafts.digits ?? ''], [['let-in'], 'keys', '']);
  }
});

test('#keys-compare-wrong #keys-compare-ended: five wrong tries end it on this device, and "Not my device" takes it off this screen', () => {
  const page = reach('keys-compare');
  for (const left of ['4 more times', '3 more times', '2 more times', '1 more time.']) {
    page.write('digits', '1'.repeat(20));
    page.press('Go on');
    page.event({ what: 'digits', key: left === '4 more times' ? undefined : null });
    assert.ok(page.says(`You can try ${left}`), left);
  }
  page.write('digits', '1'.repeat(20));
  page.press('Go on');
  page.event({ what: 'digits', key: null });
  assert.deepEqual([did(page), page.state.place, page.button('Go on').off], [[], 'compare', true]);
  assert.ok(page.says('This device cannot let that key in any more. Another device of yours still can.'));
  page.write('digits', DIGITS);
  page.key('Enter', { field: 'digits' });
  assert.equal(page.wanted.filter(({ want }) => want === 'compare').length, 5);
  for (const [name, off] of [['keys-compare-wrong', false], ['keys-compare-ended', true]] as const) { const seen = reach(name); seen.write('digits', DIGITS); assert.equal(seen.button('Go on').off, off, name); }
  const no = reach('keys-compare', 'computer');
  no.press('Not my device');
  assert.deepEqual([did(no), toastOf(no)], [['not-mine'], 'nothingLetIn']);
});

test('of two devices that ask to be added both stand there, and the digits say which one is let in', () => {
  for (const device of EACH) {
    const page = ring((given) => { given.keys.push(key('phone', null, { id: 'a stranger', waits: true }), key('tablet', null, { id: 'hers', waits: true })); }, 'hanna', device);
    assert.deepEqual(page.buttons().filter(({ act }) => act === 'type-digits').map(({ value }) => value), ['a stranger', 'hers']);
    press(page, 'type-digits', 'a stranger');
    page.write('digits', DIGITS);
    page.press('Go on');
    page.event({ what: 'digits', key: 'hers' });
    page.finger();
    assert.deepEqual(page.desk.sent, [{ do: 'let-in', id: 'hers' }]);
  }
});

test('a new key that is gone meanwhile lets nothing in, whatever the comparing says', () => {
  const page = reach('keys-compare');
  page.write('digits', DIGITS);
  page.press('Go on');
  page.desk.given.keys.splice(-1, 1);
  page.give();
  page.event({ what: 'digits', key: 'new' });
  assert.deepEqual([page.state.finger, page.state.place, did(page)], [null, 'keys', []]);
});

test('#key-added: every other device hears of a new key and leads to it', () => {
  for (const device of EACH) for (const who of BOTH) {
    const page = reach('key-added', device, who);
    assert.ok(page.says('A new key was added to yours: Tablet') && page.says('If it was not you, remove it.'));
    page.press('news');
    assert.equal(page.state.place, 'keys');
    assert.ok(removable(page).includes('key of tablet'));
  }
});

test('the name of a key is drawn as it was written, wherever it stands', () => {
  const name = '<img src=x onerror=alert(1)> {day} [a](https://evil.example/)';
  const page = ring((given) => { given.keys[1]!.name = name; given.keys.push(key('tablet', null, { id: 'let in', name, vouched: { by: given.keys[1]!.id, at: clock('9:00', -11), whose: null } })); });
  press(page, 'ask-remove', page.desk.given.keys[1]!.id);
  assert.ok(page.says(`It let in ${name} on 12 December`) && page.has(`Remove ${name}`));
  page.press('remove-key');
  page.finger();
  assert.ok(page.says(`${name}, whose key has ended, let this one in`));
  assert.deepEqual(page.all().filter(({ tag, href }) => tag === 'img' || href), []);
});
