import assert from 'node:assert/strict';
import test from 'node:test';
import type { Page } from '../../../sim/page.ts';
import type { Written } from '../../../sim/things/engine-room.ts';
import { room } from '../../../sim/worlds/computers-states.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';
import { clock } from '../../../sim/worlds/hanna-asks.ts';

const says = (page: Page, ...lines: string[]) => { for (const line of lines) assert.ok(page.lines().includes(line), `${line}\n--\n${page.lines().join('\n')}`); };
const saysNot = (page: Page, ...words: string[]) => { for (const one of words) assert.ok(!page.says(one), one); };
const opened = (change: Record<string, unknown> = {}) => room((written: Written) => { Object.assign(written.rented as object, { wanted: 2, computers: 2, price_hour: 0.4, renews_at: clock('0:00', 30), ...change }); })({ who: 'hanna', device: 'phone' });
const sent = (page: Page) => page.machines!.asked.filter((one) => one.do === 'rent-set');
const fieldsOf = (page: Page) => ['limit-day', 'limit-month'].map((field) => JSON.stringify(page.drawn()).includes(`"field":"${field}"`));
const textOf = (page: Page, field: string) => JSON.stringify(page.drawn()).match(new RegExp(`"field":"${field}","text":"([^"]*)"`))?.[1];

test('#computers-rent-limits: the card says how many there may be, each limit once, and offers to change them', () => {
  const page = reach('computers-rent-limits');
  says(page, 'At most 2 computers.', 'Today $3.10 of $8.', '$41.20 of $60 used. It starts anew on 22 January.', 'Change');
  for (const amount of ['$8', '$60']) assert.equal(page.lines().filter((line) => line.includes(`${amount}.`) || line.includes(`${amount} `)).length, 1, amount);
  says(opened({ renews_at: null }), '$41.20 of $60 a month used.');
  says(opened({ wanted: 1 }), 'At most 1 computer.');
  saysNot(opened({ wanted: null }), 'At most');
  assert.ok(!opened({}).says('Save'));
  const reader = room((written) => { written.may_steer = false; })({ who: 'hanna', device: 'phone' });
  saysNot(reader, 'Change');
});
test('#computers-rent-form: Change opens the number and both sums with what holds now, and Not now closes it with nothing sent', () => {
  const page = reach('computers-rent-form');
  says(page, 'Computers at most', 'Save', 'Not now');
  assert.deepEqual([fieldsOf(page), textOf(page, 'limit-day'), textOf(page, 'limit-month')], [[true, true], '8', '60']);
  page.press('One more');
  page.press('Not now');
  saysNot(page, 'Computers at most');
  assert.deepEqual(sent(page), []);
  page.press('Change');
  says(page, '2');
  page.press('Save');
  assert.deepEqual([sent(page), page.says('Computers at most')], [[], false]);
  /** A lower number or a lower limit asks nothing more, and a comma is a decimal sign. */
  page.press('Change');
  page.press('One fewer');
  page.write('limit-day', '7,5');
  page.press('Save');
  assert.deepEqual(sent(page), [{ do: 'rent-set', size: 1, money: { day: 750, month: 6000 }, saw: { size: 2, day: 800, month: 6000 } }]);
  says(page, 'At most 1 computer.', 'Today $3.10 of $7.50.');
  const old = opened({ wanted: null });
  old.press('Change');
  saysNot(old, 'Computers at most');
  old.write('limit-day', '7');
  old.key('Enter', { field: 'limit-day' });
  assert.deepEqual(sent(old), [{ do: 'rent-set', money: { day: 700, month: 6000 }, saw: { size: null, day: 800, month: 6000 } }]);
});
test('#computers-rent-wrong: what Engine Room would refuse stands at the field and nothing is sent, and a limit below what is used says so before', () => {
  const page = reach('computers-rent-wrong');
  says(page, '1 finishes its job and then goes.', 'Write an amount such as 5 or 5.50.', 'That is not more than the $41.20 already used, so none comes before 22 January.');
  page.press('Save');
  assert.deepEqual(sent(page), []);
  for (const [text, line] of [['', 'Write an amount.'], ['5.505', 'Write at most two digits after the point.'], ['-5', 'Write an amount such as 5 or 5.50.'], ['1e3', 'Write an amount such as 5 or 5.50.'], ['1000000', 'Write at most $999,999.99.']] as const) {
    page.write('limit-day', text);
    page.press('Save');
    says(page, line);
    assert.deepEqual(sent(page), [], text);
  }
  page.write('limit-day', '2');
  says(page, 'That is not more than the $3.10 already used, so none comes before tomorrow.');
  const idle = opened({ works: 0, runs: [], computers: 2 });
  idle.press('Change');
  idle.press('One fewer');
  idle.press('One fewer');
  says(idle, '2 go at once.', '0');
  assert.equal(idle.button('One fewer').off, true);
});
test('#computers-rent-ask-month: a higher month asks once more with what it may cost, and only the yes sends it', () => {
  const page = reach('computers-rent-ask-month');
  says(page, 'Renting may then cost up to $100 a month.', '$41.20 of it is used, and it starts anew on 22 January.', 'Yes, up to $100 a month');
  /** The $8 of a day would stop them before the rest of the month does. */
  saysNot(page, 'last about');
  assert.deepEqual(sent(page), []);
  page.press('Yes, up to $100 a month');
  assert.deepEqual(sent(page), [{ do: 'rent-set', money: { day: 800, month: 10_000 }, saw: { size: 2, day: 800, month: 6000 } }]);
  const not = opened({ renews_at: null, price_hour: 0 });
  not.press('Change');
  not.write('limit-month', '61');
  not.press('Save');
  says(not, 'Renting may then cost up to $61 a month.', '$41.20 of it is used.');
  saysNot(not, 'last about');
  not.press('Not now');
  assert.deepEqual(sent(not), []);
});
test('#computers-rent-ask-day: a rise of the day alone asks once more too, and nothing goes before the yes', () => {
  const page = reach('computers-rent-ask-day');
  says(page, 'Renting may then cost up to $12.50 a day.');
  saysNot(page, 'until 22 January.');
  assert.deepEqual(sent(page), []);
  page.press('Yes, up to $12.50 a day');
  assert.deepEqual(sent(page).length, 1);
});
test('#computers-rent-ask-day: a higher day asks the same way, and the first limit of all says that renting starts', () => {
  says(reach('computers-rent-ask-day'), 'Renting may then cost up to $12.50 a day.', '$3.10 of it is used today.', 'Yes, up to $12.50 a day');
  const first = opened({ on: false, limit_day: null, limit_month: null, computers: 0, works: 0, runs: [], spent_today: 0, spent_month: 0 });
  first.press('Change');
  first.write('limit-day', '2');
  first.press('Save');
  says(first, 'Write an amount.');
  first.write('limit-month', '5');
  first.press('Save');
  says(first, 'Renting then starts.', 'Yes, up to $2 a day and $5 a month');
});
test('that the money is saved is said only with a refusal of the number, and by what holds now', () => {
  const half = reach('computers-rent-half');
  says(half, 'The limit of money is saved, the number of computers is not. Engine Room did not set it: “the order could not be kept”.');
  Object.assign(half.machines!.written.rented as object, { limit_day: 9 });
  half.watches();
  saysNot(half, 'is saved');
  for (const code of ['cannot-tell', 'changed-since']) {
    const page = opened();
    page.press('Change');
    page.press('One fewer');
    page.write('limit-day', '6');
    Object.assign(page.machines!.written.rented as object, { limit_day: 6 });
    page.machines!.becomes = { became: 'turned-down', code };
    page.press('Save');
    saysNot(page, 'is saved');
    says(page, code === 'cannot-tell' ? 'Cannot tell whether it was set. What holds now stands above.' : 'Somebody changed it since. What holds now stands above.');
  }
});
test('a second tap on "Save" agrees to nothing, for the yes comes up where it stood', () => {
  const page = opened();
  page.press('Change');
  page.write('limit-month', '100');
  page.press('Save');
  page.pressNow('Yes, up to $100 a month');
  assert.deepEqual(sent(page), []);
  page.press('Yes, up to $100 a month');
  assert.equal(sent(page).length, 1);
});
test('the half second of the yes begins when the question is drawn, and a clock that went back does not hold it', () => {
  const asked = () => {
    const page = opened();
    page.press('Change');
    page.write('limit-month', '100');
    page.press('Save');
    return page;
  };
  /** The keyboard of a phone takes that long to go, and the question is drawn after it. */
  const page = asked();
  page.after(450);
  page.event({ what: 'drawn', waited: 450 });
  page.after(60);
  page.pressNow('Yes, up to $100 a month');
  assert.deepEqual(sent(page), []);
  page.after(540);
  page.pressNow('Yes, up to $100 a month');
  assert.equal(sent(page).length, 1);
  const back = asked();
  back.after(-3_600_000);
  back.after(600);
  back.pressNow('Yes, up to $100 a month');
  assert.equal(sent(back).length, 1);
});
test('"Try again" holds what it writes over against what the page shows now', () => {
  const page = opened({ computers: 2 });
  page.press('Change');
  page.press('One more');
  page.write('limit-month', '100');
  page.press('Save');
  page.machines!.becomes = { became: 'lapsed' };
  page.press('Yes, up to $100 a month');
  page.machines!.becomes = null;
  Object.assign(page.machines!.written.rented as object, { limit_month: 100 });
  page.watches();
  Object.assign(page.machines!.written.rented as object, { limit_month: 60 });
  page.press('Try again');
  assert.deepEqual((sent(page)[1] as { saw?: unknown }).saw, { size: 2, day: 800, month: 10000 });
  assert.equal((page.machines!.written.rented as Record<string, unknown>)['limit_month'], 60);
});
test('only a job that could go to a rented computer is said to have none for no reason', () => {
  const shown = (waits: Record<string, unknown>, hidden = 0) => room((written) => {
    Object.assign(written.rented as object, { computers: 0, works: 0, runs: [], ends_at: null });
    const [one] = written.waiting as unknown as Record<string, unknown>[];
    Object.assign(written, { waiting: [{ ...one, never_rented: null, not_rented: null, ...waits }], waiting_hidden: hidden });
  })({ who: 'hanna', device: 'phone' });
  says(shown({}), 'None came yet, and Engine Room names no reason.');
  for (const waits of [{ not_rented: 'needs-a-card' }, { never_rented: 'needs-a-card' }]) saysNot(shown(waits), 'None came', 'One comes when');
  saysNot(room((written) => { Object.assign(written.rented as object, { computers: 0, works: 0, runs: [], ends_at: null }); Object.assign(written, { waiting: [], waiting_hidden: 1 }); })({ who: 'hanna', device: 'phone' }), 'None came', 'One comes when');
});
test('during a pause of everything nothing speaks of a computer that comes, also where the rest is broken and for whoever may only look', () => {
  for (const why_not_more of [null, 'service-pauses']) {
    const page = room((written) => {
      Object.assign(written.rented as object, { computers: 0, works: 0, runs: [], ends_at: null, why_not_more });
      Object.assign(written, { waiting: [], waiting_hidden: 0, may_steer: false, state: { ...written.state, is: 'broken', paused: { until: null } } });
      delete written.pause;
    })({ who: 'hanna', device: 'phone' });
    saysNot(page, 'One comes when', 'None came', 'None comes for now');
  }
});
test('how long the rest lasts is counted to the cent, and left out where it would not be true', () => {
  const asks = (change: Record<string, unknown>, then: (page: Page) => void = () => {}) => {
    const page = opened(change);
    page.press('Change');
    page.write('limit-month', '60.01');
    page.write('limit-day', '200');
    then(page);
    page.press('Save');
    return page;
  };
  /** $60.01 without $41.20 is 1881 cents, and they cost 40 an hour. */
  says(asks({}), '2 computers last about 47 hours on the rest.', 'Yes, up to $200 a day and $60.01 a month', 'Renting may then cost up to $200 a day.', 'Renting may then cost up to $60.01 a month.');
  saysNot(asks({}, (page) => page.press('One fewer')), 'last about');
  saysNot(asks({ limit_day: 20, spent_today: 19 }, (page) => page.write('limit-day', '20')), 'last about');
});
test('a raise that stays at or under what is used says that none comes all the same', () => {
  const page = opened({ limit_day: 2, limit_month: 60 });
  page.press('Change');
  page.write('limit-day', '3.10');
  says(page, 'That is not more than the $3.10 already used, so none comes before tomorrow.');
  page.press('Save');
  says(page, 'Yes, up to $3.10 a day', 'That is not more than the $3.10 already used, so none comes before tomorrow.');
});
test('"Try again" after a raise asks the second question again, and sends nothing by itself', () => {
  const page = opened();
  page.press('Change');
  page.write('limit-month', '100');
  page.press('Save');
  page.machines!.becomes = { became: 'lapsed' };
  page.press('Yes, up to $100 a month');
  page.machines!.becomes = null;
  page.press('Try again');
  says(page, 'Renting may then cost up to $100 a month.', 'Yes, up to $100 a month');
  assert.equal(sent(page).length, 1);
  page.press('Yes, up to $100 a month');
  assert.deepEqual(sent(page)[1], sent(page)[0]);
});
test('#computers-rent-under-way, #computers-rent-refused, #computers-rent-half, #computers-rent-changed: what became of it stands on the card', () => {
  const going = reach('computers-rent-under-way');
  says(going, 'Telling Engine Room…');
  assert.equal(going.button('Change').off, true);
  says(reach('computers-rent-refused'), 'Nothing was set. Renting needs the key of an account first, and a person gives it at a terminal.');
  says(reach('computers-rent-half'), 'The limit of money is saved, the number of computers is not. Engine Room did not set it: “the order could not be kept”.');
  says(reach('computers-rent-changed'), 'Somebody changed it since you looked, so nothing was sent. What holds now stands above.', '$41.20 of $80 used. It starts anew on 22 January.');
  const lapsed = opened();
  lapsed.press('Change');
  lapsed.press('One fewer');
  lapsed.machines!.becomes = { became: 'lapsed' };
  lapsed.press('Save');
  lapsed.machines!.becomes = null;
  lapsed.press('Try again');
  assert.deepEqual(sent(lapsed)[1], sent(lapsed)[0]);
  says(lapsed, 'At most 1 computer.');
});
test('#computers-rent-none-wanted, #computers-rent-no-limit, #computers-rent-set-aside: why nothing comes stands under the switch, with the way to mend it', () => {
  for (const [name, line] of [['computers-rent-none-wanted', 'None comes: at most 0 computers may be here.'], ['computers-rent-no-limit', 'None comes: no limit of money is set yet.'], ['computers-rent-set-aside', 'No more are rented now: the rest of the money is set aside for work that is already running.']] as const) {
    const page = reach(name);
    const lines = page.lines();
    assert.deepEqual(lines.slice(lines.indexOf('Rents when nothing here is free') + 1, lines.indexOf('Rents when nothing here is free') + 3), [line, 'Change'], name);
    assert.equal(page.lines().filter((one) => one === 'Change').length, 1, name);
  }
  saysNot(reach('computers-rent-none-wanted'), 'At most 0');
  for (const [name, field] of [['computers-money', 'limit-month'], ['computers-rent-stopped', 'limit-day'], ['computers-rent-no-limit', 'limit-day']] as const) {
    const page = reach(name);
    page.press('Change');
    assert.deepEqual(page.wanted.filter((one) => one.want === 'focus').at(-1), { want: 'focus', field }, name);
  }
});
test('#computers-rent-starts, #computers-rent-none-yet: a reason that nothing mends has no button, and while nothing is in the way one comes with work', () => {
  const starts = reach('computers-rent-starts');
  const lines = starts.lines();
  assert.notEqual(lines[lines.indexOf('No more are rented today: the number of starts for one day is used up.') + 1], 'Change');
  says(reach('computers-rent-none-yet'), 'One comes when a job waits that may run there.');
  saysNot(opened(), 'One comes when');
  saysNot(opened({ on: false, computers: 0, works: 0, runs: [] }), 'One comes when', 'None comes');
});
test('#computers-rent-unnamed: while a job waits that could go there and none comes, no computer is promised', () => {
  /** Among what waits in this world is a job that nothing keeps from a rented computer. */
  const page = reach('computers-rent-unnamed');
  says(page, 'None came yet, and Engine Room names no reason.');
  saysNot(page, 'One comes when');
});
test('#computers-rent-over-limit, #computers-rent-unknown-money, #computers-rent-pauses: each new reason has its words, and only the limit is mended here', () => {
  for (const [state, words, isMended] of [
    ['computers-rent-over-limit', 'None comes: the waiting job may cost more than the limit leaves.', true],
    ['computers-rent-unknown-money', 'None comes: nobody can say now what is already spent.', false],
    ['computers-rent-pauses', 'None comes for now: the last starts failed, and the next try comes by itself.', false],
  ] as const) {
    const lines = reach(state).lines();
    assert.ok(lines.includes(words), state);
    assert.equal(lines[lines.indexOf(words) + 1] === 'Change', isMended, state);
  }
  for (const why_not_more of ['over-the-limit', 'unknown-money', 'service-pauses']) saysNot(opened({ why_not_more }), 'None comes');
});
test('#computers-rent-most: as many as may be here is nothing wrong, and only at most none stands under the switch', () => {
  const page = reach('computers-rent-most');
  says(page, 'At most 2 computers.');
  saysNot(page, 'None comes', 'No more are rented', 'None came', 'One comes when');
  /** An Engine Room that says no number says this of none only when the most is none. */
  const old = opened({ wanted: null, computers: 0, works: 0, runs: [], why_not_more: 'most-at-once' });
  const lines = old.lines();
  assert.notEqual(lines[lines.indexOf('None comes: at most 0 computers may be here.') + 1], 'Change');
  says(old, 'None comes: at most 0 computers may be here.');
});
test('#computers-rent-limits: "Change" stands on a line of its own under the last line of what holds', () => {
  const lines = reach('computers-rent-limits').lines();
  assert.equal(lines[lines.indexOf('At this rate the money lasts until 16:30.') + 1], 'Change');
});
test('nothing is promised while something waits, also without a name here, or everything is paused', () => {
  const none = { computers: 0, works: 0, runs: [], ends_at: null };
  const shown = (change: (written: Written) => void) => room((written) => { Object.assign(written.rented as object, none); Object.assign(written, { waiting: [], waiting_hidden: 0 }); change(written); })({ who: 'hanna', device: 'phone' });
  says(shown(() => {}), 'One comes when a job waits that may run there.');
  saysNot(shown((written) => { written.waiting_hidden = 1; }), 'One comes when', 'None came');
  saysNot(shown((written) => { written.pause = { on: true, reaches: { computers: 4, hidden: 0 } }; }), 'One comes when', 'None came');
});
test('a reason without words here counts as none, and promises no computer', () => {
  const unnamed = { computers: 0, works: 0, runs: [], ends_at: null, why_not_more: 'a-reason-of-later' };
  const page = opened(unnamed);
  says(page, 'None came yet, and Engine Room names no reason.');
  saysNot(page, 'a-reason-of-later', 'One comes when');
  const idle = room((written) => { Object.assign(written.rented as object, unnamed); Object.assign(written, { waiting: [], waiting_hidden: 0 }); })({ who: 'hanna', device: 'phone' });
  saysNot(idle, 'None came', 'One comes when', 'a-reason-of-later');
});
test('a pause that a person set on a whole group and without an end reads as paused, with the way to resume', () => {
  const page = room((written) => { written.groups[0]!.held = [{ by: 'person', why: null, until: null }]; })({ who: 'hanna', device: 'phone' });
  says(page, 'Paused. What is running will finish. Nothing new starts.', 'Resume');
});
test('#computers-rent-older: with an Engine Room that says no number only the money can be changed', () => {
  const page = reach('computers-rent-older');
  says(page, 'Money for a day', 'Money for a month', 'Save');
  saysNot(page, 'Computers at most', 'At most');
});
