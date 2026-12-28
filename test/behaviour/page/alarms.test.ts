import assert from 'node:assert/strict';
import test from 'node:test';
import type { Device } from '../../../sim/page.ts';
import { clock } from '../../../sim/worlds/hanna-asks.ts';
import { BROKEN } from '../../../sim/worlds/hanna-behind.ts';
import { open } from '../../../sim/worlds/hanna-page.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';

const EACH: Device[] = ['phone', 'computer'];
const TITLE = 'The nightly copy stopped';
const sent = (page: ReturnType<typeof reach>) => page.desk.sent.map(({ do: what, id }) => [what, id]);
/** The line above the talk, if there is one. */
const strip = (page: ReturnType<typeof reach>) => page.all().find(({ key }) => key === 'alarm');
const fieldOf = (page: ReturnType<typeof reach>) => page.all().find(({ field }) => field === 'say')?.text;

test('#fault-home: one line above the talk says what is broken, no number counts it, and opening it takes the line away', () => {
  for (const device of EACH) {
    const page = reach('fault-home', device);
    assert.equal(strip(page)?.look, 'alarm bad');
    assert.ok(page.says(TITLE) && page.says('Attic, the nightly copy · 8:52'));
    assert.equal(page.title(), '(6) Front Desk');
    page.press('alarm');
    assert.deepEqual(sent(page).at(-1), ['opened', BROKEN.copy.id]);
    page.press('Messages'); page.press('More'); page.press('Talk');
    assert.equal(strip(page), undefined);
  }
});

test('#faults-many: several are one line that names them all and leads to the list', () => {
  const page = reach('faults-many');
  assert.ok(page.says('3 messages that something is broken') && page.says('Customers cannot open the returns form · Studio is signed out of the parcel statistics · The nightly copy stopped'));
  page.press('3 messages that something is broken');
  assert.equal(page.lines()[1], 'Messages');
  assert.deepEqual(sent(page), [], 'a list that was seen is not every message in it');
});

test('#fault: it stands as it came, and "Tell the coordinator" writes it behind what stands in the field, and sends nothing', () => {
  for (const device of EACH) {
    const page = open({ who: 'hanna', device }, (given) => { given.alarms = [{ ...BROKEN.copy }]; });
    page.write('say', 'One more thing.');
    page.press('alarm');
    assert.deepEqual(page.lines().slice(1, 5), [TITLE, 'Attic, the nightly copy · since 8:52', 'The disk for the copies is full. The copy of yesterday is whole.', 'Everything else works.']);
    const before = page.desk.sent.length;
    page.press('Tell the coordinator');
    assert.equal(fieldOf(page), 'One more thing.\nThe nightly copy stopped. Attic, the nightly copy, since 8:52.');
    assert.equal(page.desk.sent.length, before);
  }
  assert.equal(fieldOf((() => { const page = reach('fault'); page.press('Tell the coordinator'); return page; })()), 'The nightly copy stopped. Attic, the nightly copy, since 8:52.');
});

test('#fault-over, #fault-over-home: once it is over a green tick stands there until it was opened, also by whoever had read that it was broken', () => {
  const page = reach('fault-over-home');
  assert.equal(strip(page)?.look, 'alarm');
  assert.ok(page.says('Attic, the nightly copy · over since 10:36'));
  const over = reach('fault-over');
  assert.ok(over.says('Over since 10:36. There is nothing left to do.') && !over.has('Tell the coordinator'));
  const read = reach('fault');
  read.press('Messages'); read.press('More'); read.press('Talk');
  assert.equal(strip(read), undefined);
  Object.assign(read.desk.given.alarms[0]!, { over: clock('10:43'), opened: null });
  read.give();
  assert.equal(strip(read)?.look, 'alarm');
});

test('#faults-list: all of them stand under Messages with when they were opened, and More says how many were not', () => {
  const page = reach('faults-list');
  const said = page.lines();
  for (const line of ['Not opened', 'Opened 10:12', 'Opened 10:36', 'Opened on 20 December']) assert.ok(said.includes(line), line);
  page.press('More');
  assert.ok(page.says('1 not opened'));
  page.press('Messages'); page.press('Customers cannot open the returns form'); page.press('Messages'); page.press('More');
  assert.ok(page.says('All opened'));
  const none = reach('more');
  assert.ok(none.says('Nothing is broken'));
  none.press('Messages');
  assert.ok(none.says('When something is broken, it says so here.'));
});

test('one that is a day old says that nobody has told of its end', () => {
  const page = reach('faults-list');
  page.press('New photographs are not saved');
  assert.ok(page.says('Since then nobody has said that it is over.'));
  assert.ok(!reach('fault').says('Since then nobody has said that it is over.'));
});

test('#area-fault: what belongs to another area, and what nobody coordinates, is copied for an agent instead', () => {
  const page = reach('area-fault');
  assert.ok(page.says('Halden Mill, the lists of carriers · since 10:31') && !page.has('Tell the coordinator'));
  page.press('Copy for an agent');
  assert.match(page.copied!, /^The list from May cannot be opened\nThe file came broken by mail\. The one from March is whole\.\n\nMill, the lists of carriers, 2026-12-23T/);
  assert.ok(page.says('Copied. Paste it to an agent of Halden.'), page.lines().join('\n'));
  const alone = open({ who: 'hanna', device: 'phone' }, (given) => { given.you.coordinator = false; given.alarms = [{ ...BROKEN.copy }]; });
  alone.press('alarm');
  assert.ok(alone.has('Copy for an agent') && !alone.has('Tell the coordinator'));
});

test('a touched notification opens its message, over a question too, and what is there no more opens nothing', () => {
  for (const device of EACH) {
    const page = open({ who: 'hanna', device }, (given) => { given.alarms = [{ ...BROKEN.copy }]; });
    page.press(device === 'phone' ? 'open' : 'step');
    page.event({ what: 'called', item: BROKEN.copy.id });
    assert.equal(page.lines()[1], TITLE);
    page.desk.given.alarms = [];
    page.give();
    assert.equal(page.lines()[1], 'Messages');
    page.event({ what: 'called', item: 'nothing' });
    assert.equal(page.state.place, 'messages');
  }
});

test('what the desk did not write down as read stands there as not opened, and without the desk nothing counts as read', () => {
  const page = open({ who: 'hanna', device: 'phone' }, (given) => { given.alarms = [{ ...BROKEN.copy }]; });
  page.loses(() => page.press('alarm'));
  assert.equal(page.state.place, 'alarm');
  page.key('Escape');
  assert.ok(page.says('Not opened'));
  const away = reach('fault-home');
  away.silence();
  const before = away.desk.sent.length;
  away.press('alarm');
  assert.deepEqual([away.lines().includes(TITLE), away.desk.sent.length], [true, before]);
  away.key('Escape');
  assert.ok(away.says('Not opened'));
});

test('somebody who does not run the page has no Messages', () => {
  const page = open({ who: 'omar', device: 'phone' });
  page.press('More');
  assert.ok(page.has('Your answers None yet') && !page.says('Messages'));
});
