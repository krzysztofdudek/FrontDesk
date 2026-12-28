import assert from 'node:assert/strict';
import test from 'node:test';
import type { Device } from '../../../sim/page.ts';
import { ROW } from '../../../sim/worlds/hanna-asks.ts';
import { go, open, opening } from '../../../sim/worlds/hanna-page.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';

const EACH: Device[] = ['phone', 'computer'];
const SWITCH = 'Notifications on this device';
const TELLS = {
  'calls-off': 'Off. Questions wait here.',
  'calls-blocked': 'This device blocks them. Allow notifications for Front Desk in its settings, then come back here.',
  'calls-iphone': 'An iPhone shows them only for a page on the Home Screen. Tap Share, then “Add to Home Screen”, and open the page from there.',
  'calls-none': 'This browser has none. Questions wait here, and their number is in the title of the tab.',
} as const;

test('#calls-off, #calls-blocked, #calls-iphone, #calls-none: the switch says why it stands off, and moves only where the browser can be called', () => {
  for (const state of ['calls-off', 'calls-blocked', 'calls-iphone', 'calls-none'] as const) for (const device of EACH) {
    const page = reach(state, device);
    const { role, checked, off } = page.button(SWITCH);
    assert.ok(page.says(TELLS[state]), state);
    assert.deepEqual([role, checked, off === true], ['switch', false, state !== 'calls-off'], state);
  }
});
test('the switch stands on only while the desk has this very place, and a touch asks for the other side', () => {
  const page = open({ who: 'hanna', device: 'phone' });
  page.press('go');
  const touched = () => { page.press(SWITCH); return page.wanted.at(-1); };
  assert.ok(page.button(SWITCH).checked === true && page.says('You get one when something waits. From 23:00 to 7:00 only when it cannot wait.'));
  assert.deepEqual(touched(), { want: 'notice', on: false });
  page.desk.given.calls = { key: 'the key of the desk', has: 'another place', lost: null };
  page.give();
  assert.equal(page.button(SWITCH).checked, false);
  assert.deepEqual(touched(), { want: 'notice', on: true });
  page.silence();
  assert.throws(() => page.press(SWITCH), /does not work now/);
});
test('in Safari on the computer of the desk the switch says that a notification may not come, and still moves; no other browser and no other address says it', () => {
  const [apple, another] = [['web', 'push', 'apple', 'com'], ['push', 'services', 'example']].map((parts) => parts.join('.'));
  const DOUBT = 'On, and Safari may still show none: at this address Front Desk has no contact to give, so Apple may refuse to pass them on. Another browser on this computer gets them.';
  const seen = (address: string, service: string | null, has = true) => {
    const page = open({ who: 'hanna', device: 'computer' }, (given) => { given.address = address; });
    page.press('go');
    page.event({ what: 'notice', is: 'ready', sum: has ? page.desk.given.calls!.has : null, service });
    return { page, stands: [page.says(DOUBT), page.button(SWITCH).checked] };
  };
  const { page, stands } = seen('localhost:4710', apple!);
  assert.deepEqual(stands, [true, true]);
  page.press(SWITCH);
  assert.deepEqual(page.wanted.at(-1), { want: 'notice', on: false });
  assert.deepEqual(seen('localhost', apple!).stands, [true, true]);
  for (const [address, service] of [['localhost:4710', another!], ['localhost:4710', null], ['attic.hanna.example:8443', apple!], ['localhost.hanna.example', apple!]] as const) assert.deepEqual(seen(address, service).stands, [false, true], `${address} ${service}`);
  assert.deepEqual(seen('localhost:4710', apple!, false).stands, [false, false]);
});
test('#first-open: an iPhone or iPad in the browser is first shown the way to the Home Screen, and can go on without it', () => {
  const FIRST = 'Put this page on your Home Screen first';
  for (const device of ['phone', 'tablet'] as const) {
    const page = reach('first-open', device);
    assert.ok(page.says(FIRST));
    page.press('Go on in the browser');
    assert.ok(!page.says(FIRST));
  }
  assert.ok(!reach('first-open', 'computer').says(FIRST));
});
test('#first-open-in: a device that calls nobody yet says so under the card until the person has decided, and then never again', () => {
  const OFFER = 'This device does not call you yet when something waits.';
  for (const device of EACH) {
    const page = reach('first-open-in', device);
    assert.ok(page.says(OFFER));
    page.press('Turn on notifications');
    assert.deepEqual(page.wanted.at(-1), { want: 'notice', on: true });
    assert.ok(!page.says(OFFER));
    const other = reach('first-open-in', device);
    other.press('no-notice');
    assert.ok(!other.says(OFFER));
    other.give();
    assert.ok(!other.says(OFFER));
  }
  assert.ok(!reach('home').says(OFFER), 'one that calls says nothing');
  for (const is of ['blocked', 'iphone', 'none']) { const page = reach('first-open-in'); page.event({ what: 'notice', is, sum: null }); assert.ok(!page.says(OFFER), is); }
});
test('where the desk calls nobody, or says so in a way that nobody can read, there is no switch', () => {
  for (const calls of [null, undefined, {}, { key: 7 }]) {
    const page = open({ who: 'hanna', device: 'phone' }, (given) => { given.calls = calls as never; });
    page.press('go');
    assert.equal(page.has(SWITCH), false);
  }
});
test('a touch on a notification opens its question over whatever stands there, and keeps what the person was writing', () => {
  for (const device of EACH) {
    const page = go(open({ who: 'hanna', device }), ROW.label);
    page.answer('It can wait until');
    page.event({ what: 'called', item: ROW.returns });
    assert.equal(page.state.open.id, ROW.returns);
    go(page, ROW.label);
    assert.equal(page.state.drafts[ROW.label], 'It can wait until');
    page.event({ what: 'press', act: 'go', value: 'more' });
    page.event({ what: 'called', item: ROW.halden });
    assert.deepEqual([page.state.place, page.state.open.id], ['home', ROW.halden]);
  }
});
test('a notification about what has ended opens nothing, and one that comes before the desk has spoken waits for it', () => {
  const page = open({ who: 'hanna', device: 'phone' });
  page.event({ what: 'called', item: '199' });
  assert.equal(page.state.open, null);
  page.desk.given.waits.push({ ...page.desk.given.waits[0]!, item: '199' });
  page.give();
  assert.equal(page.state.open, null);
  const early = opening({ who: 'hanna', device: 'phone' });
  early.event({ what: 'called', item: ROW.returns });
  assert.equal(early.state.open, null);
  early.give();
  assert.equal(early.state.open.id, ROW.returns);
});
