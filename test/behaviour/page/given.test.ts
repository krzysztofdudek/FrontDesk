import assert from 'node:assert/strict';
import test from 'node:test';
import { linesOf, type Device } from '../../../sim/page.ts';
import { clock, ROW } from '../../../sim/worlds/hanna-asks.ts';
import { EARLIER } from '../../../sim/worlds/hanna-behind.ts';
import { go, open } from '../../../sim/worlds/hanna-page.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';

type Page = ReturnType<typeof reach>;
const EACH: Device[] = ['phone', 'computer'];
const QUESTION = 'How long can a customer send things back?';
/** Which answers stand in the room, by their questions. */
const rows = (page: Page) => page.all().filter(({ look }) => look === 'row old').map((one) => linesOf(one).join(' | '));
/** What stands in the list of answers from the top, each by its name. */
const inList = (page: Page) => page.all().find(({ look }) => look === 'log list')!.children.flatMap((one) => typeof one === 'string' ? [] : one.children).flatMap((one) => typeof one !== 'string' && one.key ? [one.key] : []);
const topOf = (page: Page) => page.all().find(({ look }) => look === 'log list')!.top;

test('#more: every room has its row, and Your answers says the last one', () => {
  const page = reach('more');
  for (const row of ['Your answers Should the form ask why something comes back?', 'Messages Nothing is broken']) assert.ok(page.has(row), row);
});

test('#answers: everything that went out stands there, the newest first, with its project, its day, what was chosen and what was written', () => {
  for (const device of EACH) {
    const page = reach('answers', device);
    assert.equal(rows(page).length, EARLIER.length);
    assert.equal(rows(page)[0], 'Returns portal · today | Should the form ask why something comes back? | A · Yes, in one line');
    assert.equal(rows(page)[1], 'Carrier rates · yesterday | Can the list of depots go to Fern Cargo? | Do not send it');
    assert.equal(rows(page)[3], 'Halden Intake · 15 December | May a carrier see the addresses of all depots? | B · Only its own');
    assert.ok(!page.says('Answers from before 1 December are not on this page.'));
  }
});

test('one that was taken back, or waits for a network, is not among them', () => {
  const count = (change: (page: Page) => void) => { const page = go(open({ who: 'hanna', device: 'phone' }), ROW.returns); change(page); while (page.state.open) page.press('close'); page.press('More'); page.press('Your answers'); return rows(page).length; };
  assert.equal(count((page) => { page.press('30 days'); page.pass(10_000); }), 1);
  assert.equal(count((page) => { page.press('30 days'); page.press('Take back'); }), 0);
  assert.equal(count((page) => { page.network(false); page.answer('As long as they like'); page.press('Send'); }), 0);
});

test('#answers-none: any words of an answer find it, in any order, and without one it says so', () => {
  const page = reach('answers-none');
  assert.ok(page.says('No answer has these words.') && rows(page).length === 0);
  for (const [find, title] of [['ITEMS 30 days back', 'How long can a customer send sale items back?'], ['halden', 'May a carrier see the addresses of all depots?'], ['do not send', 'Can the list of depots go to Fern Cargo?'], ['bank weekends', 'Five working days for the money, or three?'], ['till reports', 'Should the till report count gift cards as sales?']] as const) {
    page.write('find', find);
    assert.deepEqual(rows(page).map((one) => one.split(' | ')[1]), [title], find);
  }
  page.write('find', '  ');
  assert.equal(rows(page).length, EARLIER.length);
});

test('what somebody looks for goes nowhere, is not kept, and is gone with the room', () => {
  const page = reach('answers', 'computer');
  page.answer('Not yet');
  page.write('find', 'halden');
  const before = page.desk.sent.length;
  page.key('Enter', { field: 'find' });
  assert.deepEqual([page.desk.sent.length, page.state.sending.length, page.state.drafts[ROW.returns] ?? page.state.drafts[page.state.open.id]], [before, 0, 'Not yet']);
  page.press('More'); page.press('Your answers');
  assert.equal(rows(page).length, EARLIER.length);
});

test('#home-answers: without a coordinator the newest answer is on top, each under its day', () => {
  for (const device of EACH) {
    const page = reach('home-answers', device);
    const days = page.lines().filter((line) => ['Today', '19 December'].includes(line));
    assert.deepEqual(days, ['Today', '19 December']);
    const titles = page.all().filter(({ look }) => look === 'me' || look === 'me off').map((one) => linesOf(one)[0]);
    assert.deepEqual(titles, ['Is the line to cut easy to find on this label?', 'Can this mail go to three carriers?', 'Soll die Wocheneinkaufsliste gleiche Zutaten zusammenfassen?', 'How long do we keep photographs of returned goods?', 'Which way of paying the carriers for 2027 should the contracts say?']);
    const all = page.lines();
    assert.ok(all.indexOf('Put off until 18:00: Halden Which list of carriers is the right one?') > all.indexOf(titles[0]!) && all.indexOf('Put off until 18:00: Halden Which list of carriers is the right one?') < all.indexOf(titles[1]!));
  }
});

test('#home-answers-undo: what was just answered stands on top with its ring, and the list goes back there', () => {
  const before = topOf(reach('home-answers'));
  const page = reach('home-answers-undo');
  assert.equal(linesOf(page.all().find(({ look }) => look === 'me')!)[0], QUESTION);
  const top = topOf(page);
  assert.notEqual(top, before);
  page.pass(10_000);
  page.give();
  assert.equal(topOf(page), top, 'what comes by itself moves nobody');
  go(page, ROW.texts); page.press('close');
  assert.equal(topOf(page), top, 'nor does looking at a question');
  go(page, ROW.texts); page.press('Not now'); page.press('In an hour');
  assert.notEqual(topOf(page), top);
  assert.ok(inList(page)[1]!.includes(ROW.texts) || inList(page)[1] === `${ROW.texts} put off`, inList(page).join('\n'));
});

test('#home-answers-first: the offer of a second key stands below the first answer, and stays there when a newer one comes', () => {
  const page = reach('home-answers-first');
  const all = page.lines();
  assert.ok(all.indexOf('Nothing waits for you.') < all.indexOf('Today'));
  assert.deepEqual(inList(page).at(-1), 'second');
  page.desk.given.log.push({ ...structuredClone(EARLIER.at(-1)!), at: clock('10:43') });
  page.give();
  assert.deepEqual(inList(page).at(-1), 'second');
  assert.ok(page.lines().indexOf('Should the form ask why something comes back?') < page.lines().indexOf('On which day should the weekly report come?'));
});

test('#home-answers-none: before the first answer it says what will come here', () => {
  const page = reach('home-answers-none');
  assert.ok(page.says('No questions yet') && page.says('Your answers'));
});
