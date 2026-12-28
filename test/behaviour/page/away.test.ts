import assert from 'node:assert/strict';
import test from 'node:test';
import type { Device, Page } from '../../../sim/page.ts';
import { ASKS, clock, key, ROW } from '../../../sim/worlds/hanna-asks.ts';
import { go, open, opening, type Who } from '../../../sim/worlds/hanna-page.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';

const EACH: Device[] = ['phone', 'computer'];
const BOTH: Who[] = ['hanna', 'omar'];
const TEN_SECONDS = 10_000;
const did = (page: Page) => page.desk.sent.map(({ do: what }) => what);
const toastOf = (page: Page) => page.state.toast?.name ?? null;
const answers = (page: Page) => page.everything().filter((line) => line.includes('A · 30 days')).length;
const ARRIVED = 'A · 30 days';

test('#answer-back-late: an answer that had arrived shows, whatever the person tried afterwards', () => {
  for (const device of EACH) for (const who of BOTH) {
    const page = reach('answer-back-late', device, who);
    assert.equal(did(page).at(-1), 'take-back');
    assert.ok(page.says('Too late to take it back: it stands in the thread of Returns portal since 10:41.') && page.says(ARRIVED));
    /** It was on its way when "Take back" was touched, and it was in the thread before that. */
    const crossed = go(open({ who, device }), ROW.returns);
    crossed.press('30 days');
    crossed.desk.says(ROW.returns, {});
    crossed.press('Take back');
    crossed.pass(TEN_SECONDS);
    assert.ok(crossed.says(ARRIVED) && crossed.says('Too late to take it back: it stands in the thread of Returns portal since 10:42.'));
  }
});

test('"Take back" of what the desk holds rests without a network and while the desk is silent, and an answer that lies here comes back by itself', () => {
  for (const off of [(page: Page) => page.network(false), (page: Page) => page.silence()]) {
    const page = go(open({ who: 'hanna', device: 'phone' }), ROW.returns);
    page.press('30 days');
    off(page);
    assert.equal(page.button('Take back').off, true);
    page.event({ what: 'press', act: 'undo', value: page.state.given.log.at(-1).id });
    assert.deepEqual([did(page), answers(page)], [['answer'], 1]);
    page.desk.pass();
    page.after(TEN_SECONDS);
    page.speaks();
    page.network(true);
    page.pass(TEN_SECONDS);
    assert.ok(page.says(ARRIVED) && page.says('In the thread of Returns portal since 10:42'));
  }
  const here = reach('answer-no-network');
  here.press('Take back');
  here.network(true);
  assert.deepEqual([did(here), here.state.sending, toastOf(here)], [[], [], 'takenBack']);
});

test('a call of which nobody knows is told as that, and what it hid stands there again', () => {
  const page = go(open({ who: 'hanna', device: 'phone' }), ROW.returns);
  page.press('30 days');
  page.loses(() => page.press('Take back'));
  assert.ok(page.says('Nobody answered, so this page cannot tell whether it arrived.') && page.everything().some((line) => line.includes(ARRIVED)));
});

test('#back-no-network: to stop what cannot be undone is kept here without a network, says so, and goes out with it', () => {
  const WAITS = 'Taking it back is not sent yet, because there is no network. Until it arrives, Returns portal can still begin.';
  for (const device of EACH) for (const who of BOTH) {
    const page = reach('back-no-network', device, who);
    assert.ok(page.says(WAITS) && !page.has('stop'));
    assert.ok(!did(page).includes('take-back'));
    page.network(true);
    assert.deepEqual(did(page).filter((what) => what === 'take-back'), ['take-back']);
    assert.ok(page.says('Nothing was done.') && !page.says(WAITS));
  }
  const silent = reach('consent-given');
  silent.silence();
  silent.press('Take the consent back');
  assert.ok(silent.says('Taking it back is not sent yet, because Front Desk does not answer. Until it arrives, Carrier rates can still begin.'));
  silent.speaks();
  assert.equal(did(silent).at(-1), 'take-back');
  /** It was lost on the way, so it goes out once more. */
  const lost = reach('consent-given');
  const { take } = lost.desk;
  lost.desk.take = (what) => { lost.desk.sent.push({ ...what }); };
  lost.loses(() => lost.press('Take the consent back'));
  lost.desk.take = take;
  lost.give();
  assert.deepEqual(did(lost).filter((what) => what === 'take-back'), ['take-back', 'take-back']);
  assert.ok(lost.says('Nothing went out.'));
});

test('#no-network-keys: whatever only the desk can do rests while it does not answer, with the reason above', () => {
  const RESTS = ['ask-remove', 'add-device', 'second-key'];
  for (const device of EACH) for (const who of BOTH) {
    const page = reach('no-network-keys', device, who);
    assert.ok(page.says('No network. You see the state of 10:38.'));
    const rest = page.buttons().filter(({ act }) => RESTS.includes(act ?? ''));
    assert.ok(rest.length > 1 && rest.every(({ off }) => off === true));
    for (const one of rest) page.event({ what: 'press', act: one.act, value: one.value });
    assert.deepEqual([page.state.finger, page.state.sure, page.state.adding, did(page)], [null, null, false, []]);
    page.network(true);
    assert.ok(page.buttons().filter(({ act }) => RESTS.includes(act ?? '')).every(({ off }) => off !== true));
  }
});

test('a finger that comes when the network has gone does nothing, and the page says that', () => {
  for (const device of EACH) for (const who of BOTH) for (const id of [`key of ${device}`, `key of ${device === 'phone' ? 'computer' : 'phone'}`]) {
    const page = open({ who, device }, (given) => { if (who === 'omar') given.keys.push(key(device === 'phone' ? 'computer' : 'phone', 'Google')); });
    page.press('go');
    page.press('Your keys');
    page.pressNow(page.buttons().find(({ act, value }) => act === 'ask-remove' && value === id)!);
    page.press('remove-key');
    page.network(false);
    page.finger();
    assert.deepEqual([page.state.door, page.state.ending, did(page), toastOf(page)], [null, [], [], 'notSent']);
    assert.ok(page.says('This could not be sent now. Nothing happened.'));
  }
  const second = reach('keys-one');
  second.press('Make a second key');
  second.finger();
  second.event({ what: 'key-made', key: 'another key' });
  second.network(false);
  second.finger();
  assert.deepEqual([did(second), second.state.secondOffered, toastOf(second)], [[], false, 'notSent'], 'nobody has a second key yet');
});

test('nothing is said to be done before the desk has heard of it: thrown away, on its way, removed, done', () => {
  const thrown = reach('keys-compare');
  thrown.network(false);
  assert.equal(thrown.button('Not my device').off, true);
  thrown.event({ what: 'press', act: 'not-mine', value: null });
  assert.deepEqual([did(thrown), toastOf(thrown), thrown.state.place], [[], null, 'compare']);

  const task = go(open({ who: 'hanna', device: 'phone' }), ROW.texts);
  const { take } = task.desk;
  task.desk.take = () => {};
  task.press('Done');
  assert.ok(!task.says('has your answer') && !task.says('Arrived') && !task.says('In the thread'));
  task.desk.take = take;

  const leaving = reach('keys-remove');
  const [own] = leaving.desk.given.keys;
  leaving.desk.take = () => {};
  leaving.press('remove-key');
  leaving.finger();
  assert.ok(leaving.says('On its way') && !leaving.says('is removed') && !leaving.says('Ended at'));
  assert.ok(own && leaving.state.door === null);
});

test('a page that has heard nothing yet says why: no network, or a desk that does not answer', () => {
  for (const device of EACH) {
    const page = opening({ who: 'hanna', device });
    page.network(false);
    assert.ok(page.says('No network. What waits for you comes here as soon as there is one.'));
    page.network(true);
    assert.ok(!page.says('No network'));
    const silent = opening({ who: 'hanna', device });
    silent.silence();
    assert.ok(silent.says('Front Desk does not answer. The computer it runs on may be asleep.'));
  }
});

test('ten seconds are ten seconds of the desk, whatever the clock of the device says', () => {
  for (const ahead of [-3600_000, -30_000, 9000, 30_000, 3600_000]) {
    const page = go(open({ who: 'hanna', device: 'phone' }), ROW.returns);
    page.deskIsAhead(ahead);
    page.press('30 days');
    const one = page.desk.answer(ROW.returns);
    one.until = new Date(Date.parse(one.until!) + ahead).toISOString();
    page.give();
    assert.ok(page.has('Take back') && page.says('Goes out in 10 s'), `${ahead}`);
    page.after(4000);
    assert.ok(page.says('Goes out in 6 s'), `${ahead}`);
  }
});

test('done is done, also when somebody stopped it at the same time', () => {
  const consent = reach('consent-given');
  consent.desk.says(ROW.mail, { begun: clock('10:33'), done: clock('10:36') });
  consent.desk.is(ROW.mail, 'taken-back');
  consent.give();
  assert.ok(consent.says('Too late to take it back: Carrier rates says it went out at 10:36.') && !consent.says('Nothing went out'));
});

test('an answer without a signature works only where the page knows that it does', () => {
  const page = reach('consent-given');
  page.desk.says(ROW.mail, {}, { signed: false, not_signed: { why: 'from-tomorrow', on: null, since: clock('9:00'), at: clock('10:42') } });
  page.give();
  assert.ok(page.says('This page cannot tell whether it counts.') && !page.says('works all the same'));
  /** It went out while nobody could vouch for the page, and still nobody signed it. */
  const went = reach('consent-not-checked');
  went.desk.says(ROW.mail, { begun: clock('10:33'), done: clock('10:36') });
  went.give();
  assert.ok(went.says('it went out at 10:36') && went.says('Not signed'));
});

test('a key is removed when somebody has confirmed it, never by an empty list', () => {
  const page = reach('key-ended');
  const [gone] = page.desk.given.keys.splice(1, 1);
  page.desk.given.removed.push({ id: gone!.id, name: null, device: 'computer', confirmed: [] });
  page.give();
  assert.ok(!page.says('is removed'));
});

test('steps that were done without a network stay on their way, and are not done before the desk says so', () => {
  const page = go(open({ who: 'hanna', device: 'phone' }, (given) => { given.waits = [ASKS.texts()]; given.areas = []; }), ROW.texts);
  page.loses(() => page.press('Done'));
  assert.ok(page.says('Cannot tell whether it arrived.') && !page.says('In the thread'));
});
