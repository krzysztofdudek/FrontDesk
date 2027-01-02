import assert from 'node:assert/strict';
import test from 'node:test';
import type { Page } from '../../../sim/page.ts';
import type { Written } from '../../../sim/things/engine-room.ts';
import { settingsOfHanna } from '../../../sim/worlds/computers-settings.ts';
import { fieldOf, room } from '../../../sim/worlds/computers-states.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';
import { clock } from '../../../sim/worlds/hanna-asks.ts';

const says = (page: Page, ...lines: string[]) => { for (const line of lines) assert.ok(page.lines().includes(line), `${line}\n--\n${page.lines().join('\n')}`); };
const saysNot = (page: Page, ...words: string[]) => { for (const one of words) assert.ok(!page.says(one), one); };
const opened = (change: Record<string, unknown> = {}) => {
  const page = room((written: Written) => { Object.assign(written.rented as object, { wanted: 2, computers: 2, price_hour: 0.4, renews_at: clock('0:00', 30), mends: [], ...change }); })({ who: 'hanna', device: 'phone' });
  page.machines!.room.settings = settingsOfHanna();
  return page;
};
/** What was sent to be set, and what was only tried. */
const sent = (page: Page, tries = false) => page.machines!.asked.filter((one) => one.do === (tries ? 'try' : 'set')).map((one) => (one as unknown as { changes: Record<string, unknown>[] }).changes);
const month = fieldOf('rent.month'), day = fieldOf('rent.day');
const holds = (page: Page, id: string) => page.machines!.room.settings!.find((one) => one.id === id)!;
/** The form is open, a sum is written, "Save" is touched and the question stands. */
const asks = (field = month, text = '100') => {
  const page = opened();
  page.press('Change');
  page.write(field, text);
  page.press('Save');
  return page;
};

test('#computers-rent-limits: the card says how many there may be, each limit once, and offers to change them', () => {
  const page = reach('computers-rent-limits');
  says(page, 'At most 2 computers.', 'Today $3.10 of $8.', '$41.20 of $60 used. It starts anew on 22 January.', 'Change');
  for (const amount of ['$8', '$60']) assert.equal(page.lines().filter((line) => line.includes(`${amount}.`) || line.includes(`${amount} `)).length, 1, amount);
  assert.equal(page.lines()[page.lines().indexOf('At this rate the money lasts until 16:30.') + 1], 'Change');
  says(opened({ renews_at: null }), '$41.20 of $60 a month used.');
  says(opened({ wanted: 1 }), 'At most 1 computer.');
  saysNot(opened({ wanted: null }), 'At most');
  assert.ok(!opened().says('Save'));
});
test('a lower number and a lower sum go without a second question, each with what was shown', () => {
  const page = opened();
  page.press('Change');
  page.press('One fewer');
  page.write(day, '6');
  page.press('Save');
  assert.deepEqual(sent(page), [[{ id: 'rent.most', kind: 'rented', name: null, value: 1, was: 2 }, { id: 'rent.day', kind: 'rented', name: null, value: 6, was: 8, until: null, then: null }]]);
  assert.deepEqual(sent(page, true), []);
  says(page, 'At most 1 computer.', 'Set.');
});
test('#computers-rent-wrong: a wrong sum is said beside its field, and nothing goes', () => {
  const page = reach('computers-rent-wrong');
  says(page, 'Write an amount such as 5 or 5.50.', 'That is not more than the $41.20 already used, so none comes before 22 January.');
  assert.deepEqual(sent(page), []);
});
test('#computers-rent-ask-month: a higher month asks once more with what it may cost, and only the yes sends it', () => {
  const page = reach('computers-rent-ask-month');
  says(page, 'Renting may then cost up to $100 a month.', '$41.20 of it is used, and it starts anew on 22 January.', 'Yes, up to $100 a month');
  assert.deepEqual(sent(page), []);
  const until = holds(page, 'rent.month').until;
  page.press('Yes, up to $100 a month');
  assert.deepEqual(sent(page), [[{ id: 'rent.month', kind: 'rented', name: null, value: 100, was: 60, until, then: 40 }]]);
  const not = asks(month, '61');
  says(not, 'Renting may then cost up to $61 a month.');
  not.press('Not now');
  assert.deepEqual(sent(not), []);
});
test('#computers-rent-ask-day: a higher day asks the same way, also with a comma', () => {
  const page = reach('computers-rent-ask-day');
  says(page, 'Renting may then cost up to $12.50 a day.', '$3.10 of it is used today.');
  assert.deepEqual(sent(page), []);
  page.press('Yes, up to $12.50 a day');
  assert.equal(sent(page).length, 1);
});
test('#computers-rent-ask-tried: what a try answers stands in the question, and a part that nobody knows is left out', () => {
  says(reach('computers-rent-ask-tried'), 'This month it may then cost at most $88.40.', 'At this rate the money lasts until 16:30.');
  const page = asks();
  saysNot(page, 'it may then cost at most');
  assert.equal(sent(page, true).length, 1);
});
test('the question stands also when a try gets no answer', () => {
  const page = opened();
  page.press('Change');
  page.machines!.room.tried = null;
  page.write(month, '100');
  page.press('Save');
  says(page, 'Renting may then cost up to $100 a month.', 'Yes, up to $100 a month');
});
test('a second tap on "Save" agrees to nothing, for the yes comes up where it stood', () => {
  const page = asks();
  page.pressNow('Yes, up to $100 a month');
  assert.deepEqual(sent(page), []);
  page.press('Yes, up to $100 a month');
  assert.equal(sent(page).length, 1);
});
test('the half second of the yes begins when the question is drawn, and a clock that went back does not hold it', () => {
  /** The keyboard of a phone takes that long to go, and the question is drawn after it. */
  const page = asks();
  page.after(450);
  page.event({ what: 'drawn', waited: 450 });
  page.after(60);
  page.pressNow('Yes, up to $100 a month');
  assert.deepEqual(sent(page), []);
  page.after(540);
  page.pressNow('Yes, up to $100 a month');
  assert.equal(sent(page).length, 1);
  const back = asks();
  back.after(-3_600_000);
  back.after(600);
  back.pressNow('Yes, up to $100 a month');
  assert.equal(sent(back).length, 1);
});
test('#computers-rent-half, #computers-rent-changed, #computers-rent-under-way: what became of it stands in the form', () => {
  says(reach('computers-rent-under-way'), 'Telling Engine Room…');
  says(reach('computers-rent-half'), 'Set: Computers at most. Not set: Money for a day. Engine Room could not keep it: its disk may be full.');
  says(reach('computers-rent-changed'), 'Somebody changed it since you looked. What holds now stands here.');
});
test('#computers-rent-refused, #computers-rent-not-steering, #computers-rent-card-says-no, #computers-rent-no-effect, #computers-rent-unknown-setting, #computers-rent-not-kept, #computers-rent-new-code: each refusal has its words', () => {
  for (const [state, words] of [
  ['computers-rent-refused', 'Engine Room takes no such value here.'], ['computers-rent-not-steering', 'Engine Room refused it: this page may look and may not change anything.'],
  ['computers-rent-card-says-no', 'The card of the area does not allow it.'], ['computers-rent-no-effect', 'A change would have no effect now.'], ['computers-rent-unknown-setting', 'Engine Room has no such setting any more.'],
  ['computers-rent-not-kept', 'Engine Room could not keep it: its disk may be full.'], ['computers-rent-new-code', 'Engine Room refused it: “a-new-reason”.'],
] as const) says(reach(state), words);
});
test('#computers-rent-lost, #computers-rent-may-hold, #computers-rent-connection-ended: after an answer that leaves it open nothing is sent again, and the page says what stands there', () => {
  for (const [state, words] of [['computers-rent-lost', 'No answer came. Computers at most stands at 3 now.'], ['computers-rent-may-hold', 'It is not sure that Engine Room kept it. Computers at most stands at 2 now.'], ['computers-rent-connection-ended', 'Engine Room has ended the connection. Computers at most stands at 2 now.']] as const) {
    const page = reach(state);
    says(page, words);
    assert.equal(sent(page).length, 1, state);
  }
});
test('"Try again" after a raise asks the second question again, and sends nothing by itself', () => {
  const page = opened();
  page.press('Change');
  page.write(month, '100');
  page.press('Save');
  page.machines!.room.refusesSet['rent.month'] = 'not-kept';
  page.press('Yes, up to $100 a month');
  delete page.machines!.room.refusesSet['rent.month'];
  page.press('Try again');
  says(page, 'Renting may then cost up to $100 a month.', 'Yes, up to $100 a month');
  assert.equal(sent(page).length, 1);
  page.press('Yes, up to $100 a month');
  assert.deepEqual(sent(page)[1], sent(page)[0]);
  assert.equal(holds(page, 'rent.month').value, 100);
});
test('a raise that stays at or under what is used says that none comes all the same', () => {
  const page = opened();
  page.press('Change');
  holds(page, 'rent.day').value = 2;
  page.press('Close');
  page.press('Change');
  page.write(day, '3');
  says(page, 'That is not more than the $3.10 already used, so none comes before tomorrow.');
  page.press('Save');
  says(page, 'Yes, up to $3 a day', 'That is not more than the $3.10 already used, so none comes before tomorrow.');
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
test('#computers-rent-none-wanted, #computers-rent-no-limit: why nothing comes stands under the switch, with the way to mend it', () => {
  for (const [name, line] of [['computers-rent-none-wanted', 'None comes: at most 0 computers may be here.'], ['computers-rent-no-limit', 'None comes: no limit of money is set yet.']] as const) {
    const page = reach(name);
    const lines = page.lines();
    assert.deepEqual(lines.slice(lines.indexOf('Rents when nothing here is free') + 1, lines.indexOf('Rents when nothing here is free') + 3), [line, 'Change'], name);
    assert.equal(page.lines().filter((one) => one === 'Change').length, 1, name);
  }
  saysNot(reach('computers-rent-none-wanted'), 'At most 0');
  for (const [name, field] of [['computers-money', month], ['computers-rent-stopped', day], ['computers-rent-no-limit', day]] as const) {
    const page = reach(name);
    page.machines!.room.settings = settingsOfHanna();
    page.press('Change');
    assert.deepEqual(page.wanted.filter((one) => one.want === 'focus').at(-1), { want: 'focus', field }, name);
  }
});
test('#computers-rent-starts, #computers-rent-set-aside, #computers-rent-none-yet: a reason that nothing mends has no button, and while nothing is in the way one comes with work', () => {
  const starts = reach('computers-rent-starts');
  const lines = starts.lines();
  assert.notEqual(lines[lines.indexOf('No more are rented today: the number of starts for one day is used up.') + 1], 'Change');
  const aside = reach('computers-rent-set-aside').lines();
  assert.notEqual(aside[aside.indexOf('No more are rented now: the rest of the money is set aside for work that is already running.') + 1], 'Change');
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
test('#computers-rent-older: with an Engine Room before the settings the card says what holds and offers no "Change"', () => {
  const page = reach('computers-rent-older');
  says(page, 'At most 2 computers.', '$41.20 of $60 a month used.');
  saysNot(page, 'Change', 'Settings', 'Areas');
});
