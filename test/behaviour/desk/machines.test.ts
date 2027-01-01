import assert from 'node:assert/strict';
import test from 'node:test';
import type { InventedRoom, Written } from '../../../sim/things/engine-room.ts';
import { byPerson, computers, today } from '../../../sim/worlds/hanna-computers.ts';
import { HERE, house } from '../../../sim/worlds/hanna-house.ts';
import { request } from '../../../sim/house.ts';
import { momentAt, weekdayOf } from '../../../src/shared/both/hours.js';
import { NOW } from '../../../sim/worlds/hanna-asks.ts';
import several from '../../saved/computers/status/Several computers and one rented, of 0.11.0.json' with { type: 'json' };
import severalLooks from '../../saved/computers/status/Several computers and one rented, of 0.11.0, for one who may not steer.json' with { type: 'json' };

const PAUSE = { do: 'pause', group: 'Studio' };
const [SOON, MINUTE] = [5_000, 60_000];
/** By then a page that looks has asked once more, for it looks every two seconds. */
const ROUND = 6_000;
async function open(change: (written: Written) => void = () => {}, stays = false) {
  const written = computers();
  change(written);
  const at = await house([], [], { ...HERE, engineRoom: written });
  const [room, hanna] = [at.own.engineRoom as InventedRoom, await at.browser('Hanna Wilk')];
  /** This page is gone, and its device goes on asking by itself. */
  if (!stays) hanna.close();
  /** What the person at this browser hears when they look, or ask for something. */
  const says = async (what: object = {}) => (await hanna.asks('computers', what))!.said;
  /** The next question, long enough after the last one that Engine Room is asked again. */
  const later = async (ms = SOON, what: object = {}) => { await at.pass(ms); return says(what); };
  const acts = () => room.heard.filter((one) => one !== 'ask');
  /** Asks, and goes on as soon as the desk has the question, whether there is an answer yet or not. */
  async function asks(what: object = {}) {
    const { reached, go } = at.own.hold('computers');
    const answer = says(what);
    await reached;
    go();
    for (let step = 0; step < 50; step += 1) await null;
    return { answer };
  }
  return { at, room, hanna, says, later, acts, asks };
}
const became = ({ orders }: { orders: { do: string; group: string | null; became: string; code: string | null }[] }) => orders.map((one) => [one.do, one.group, one.became, one.code]);
const held = ({ standing }: any, name = 'Studio') => standing.groups.find((one: { name: string }) => one.name === name).held.map(({ by }: { by: string }) => by);

test('without settings for it nothing says that there could be computers', async () => {
  const at = await house([]);
  const hanna = await at.browser('Hanna Wilk');
  assert.deepEqual([(await hanna.asks('look', { sum: null }))!.said.look.computers, (await hanna.asks('computers', PAUSE))!.status], [false, 404]);
});
test('it is asked only while somebody looks, once for all who look at the same time, and not again for five seconds', async () => {
  const { at, room, says, asks } = await open(() => {}, true);
  await at.pass(MINUTE);
  assert.deepEqual(room.heard, []);
  const { go } = room.hold();
  const both = [await asks(), await asks()];
  assert.equal(room.heard.length, 1);
  go();
  await Promise.all(both.map(({ answer }) => answer));
  await at.pass(4_999);
  await says();
  assert.equal(room.heard.length, 1);
  await at.pass(1);
  await says();
  assert.equal(room.heard.length, 2);
});
test('an answer says for which hour it held; after a minute of silence it is an old one, and one that never came is none', async () => {
  const { at, room, says, later } = await open();
  const { standing, silent, at: now } = await says();
  assert.deepEqual([standing.at, silent], [`${now.slice(0, 19)}.000Z`, false]);
  room.silent = true;
  const soon = await later(MINUTE - 1000);
  assert.deepEqual([soon.standing.at, soon.silent], [standing.at, false]);
  const old = await later();
  assert.deepEqual([old.standing.at, old.silent, old.said], [standing.at, true, 'standing']);
  await at.own.start();
  const none = await says();
  assert.deepEqual([none.said, none.standing, none.silent], ['nothing', null, true]);
  room.silent = false;
  assert.equal((await later()).silent, false);
});
test('an Engine Room whose clock is ahead does not make an answer younger than it is, and an old one stays old', async () => {
  const { at, room, says, later } = await open();
  room.ahead = 2 * MINUTE;
  const [asked, first] = [at.clock.now(), (await says()).standing.at];
  assert.equal(first, asked);
  room.silent = true;
  assert.equal((await later(3 * MINUTE)).standing.at, first);
});
test('an answer that was a minute old when it came counts as silence from the start', async () => {
  const { room, says, later } = await open();
  room.ahead = 1000 - MINUTE;
  assert.equal((await says()).silent, false);
  room.ahead = -MINUTE;
  assert.equal((await later()).silent, true);
});
test('a pause is under way until the computers show it, and then nothing is left of the asking', async () => {
  const { room, says } = await open();
  await says();
  const { reached, go } = room.hold();
  const asked = says(PAUSE);
  await reached;
  const meanwhile = await says();
  assert.deepEqual([became(meanwhile), held(meanwhile)], [[['pause', 'Studio', 'under-way', null]], []]);
  go();
  const after = await asked;
  assert.deepEqual([became(after), held(after)], [[], ['person']]);
  const back = await says({ do: 'resume', group: 'Studio' });
  assert.deepEqual([became(back), held(back)], [[], []]);
});
test('a refusal stands with its code, and nothing is asked again', async () => {
  const { room, says, later, acts } = await open();
  await says();
  room.refusesActs = 'may-not-steer';
  assert.deepEqual(became(await says(PAUSE)), [['pause', 'Studio', 'turned-down', 'may-not-steer']]);
  assert.deepEqual(became(await later(MINUTE)), [['pause', 'Studio', 'turned-down', 'may-not-steer']]);
  assert.equal(acts().length, 1);
  assert.deepEqual(became(await later(10 * MINUTE)), []);
});
test('when the answer to a pause is lost, how the computers stand says whether it worked, and it is not sent again', async () => {
  const { room, says, later, acts } = await open();
  await says();
  room.loses = 1;
  assert.deepEqual(became(await says(PAUSE)), [['pause', 'Studio', 'nobody-knows', null]]);
  const after = await later();
  assert.deepEqual([became(after), held(after), acts().length], [[], ['person'], 1]);
});
test('when it did not get there, it is sent once more after the computers were read, never into silence, and ends after a minute', async () => {
  const { room, says, later, acts } = await open();
  await says();
  room.silent = true;
  await says(PAUSE);
  assert.deepEqual([became(await later()), acts().length], [[['pause', 'Studio', 'nobody-knows', null]], 1]);
  room.silent = false;
  const after = await later();
  assert.deepEqual([became(after), held(after), acts().length], [[], ['person'], 2]);
  room.silent = true;
  await later(SOON, { do: 'resume', group: 'Studio' });
  assert.deepEqual(became(await later(MINUTE)), [['resume', 'Studio', 'lapsed', null]]);
  room.silent = false;
  /** An hour later nothing of it happens by itself. */
  const much = await later(SOON);
  assert.deepEqual([held(much), acts().length], [['person'], 2]);
});
test('a pause that never gets there goes out twice at the most, however often the computers are read', async () => {
  const { room, says, later, acts } = await open();
  await says();
  room.deaf = true;
  await says(PAUSE);
  for (let n = 0; n < 4; n += 1) assert.deepEqual(became(await later()), [['pause', 'Studio', 'nobody-knows', null]]);
  assert.equal(acts().length, 2);
});
test('a pause that Engine Room says it did is done, also when the computers look the same after it: that is told at once, and nothing is sent again', async () => {
  const { room, says, later, acts } = await open();
  await says();
  room.idle = true;
  assert.deepEqual(became(await says(PAUSE)), [['pause', 'Studio', 'taken', null]]);
  assert.deepEqual(became(await later(MINUTE)), [['pause', 'Studio', 'taken', null]]);
  assert.equal(acts().length, 1);
  assert.deepEqual(became(await later(10 * MINUTE)), []);
});
test('a "Resume" that ends well and changes nothing says that something still holds it, until nothing does', async () => {
  const { room, says, later, acts } = await open((written) => { written.groups[0]!.held = byPerson(); });
  await says();
  room.idle = true;
  const after = await says({ do: 'resume', group: 'Studio' });
  assert.deepEqual([became(after), held(after)], [[['resume', 'Studio', 'still-held', null]], ['person']]);
  room.written.groups[0]!.held = [];
  assert.deepEqual([became(await later()), acts().length], [[], 1]);
});
test('a later wish about the same computers takes the place of the earlier one, and two wishes go one after the other', async () => {
  const { room, says, acts, asks } = await open();
  await says();
  const { go } = room.hold();
  const all = [await asks(PAUSE), await asks({ do: 'resume', group: 'Studio' }), await asks({ do: 'pause', group: 'Cellar' })];
  assert.deepEqual(acts(), [PAUSE]);
  go();
  await Promise.all(all.map(({ answer }) => answer));
  const now = await says();
  assert.deepEqual([became(now), held(now), held(now, 'Cellar')], [[], [], ['person']]);
  assert.deepEqual(acts(), [{ do: 'pause', group: 'Studio' }, { do: 'resume', group: 'Studio' }, { do: 'pause', group: 'Cellar' }]);
});
test('nothing is asked of Engine Room that it did not offer: a group it did not name, anything at all when nobody may steer, renting where there is none', async () => {
  const { says, acts } = await open((written) => { written.rented = null; });
  await says();
  assert.deepEqual(became(await says({ do: 'pause', group: '--json' })), [['pause', '--json', 'turned-down', 'unknown-group']]);
  assert.equal(became(await says({ do: 'rent-on' })).length, 2);
  for (const what of [{ do: 'pause' }, { do: 'pause', group: 7 }, { do: 'steer', group: 'Studio' }, { do: 'toString', group: 'Studio' }]) assert.equal((await says(what)).standing.groups.length, 3);
  assert.deepEqual(acts(), []);
  const closed = await open((written) => { written.may_steer = false; });
  await closed.says();
  assert.deepEqual([became(await closed.says(PAUSE)), closed.acts()], [[['pause', 'Studio', 'turned-down', 'may-not-steer']], []]);
});
test('"Resume" is never sent while a program holds the computers, for it would end that too, and the pause of the person stays until they press again', async () => {
  const { room, says, later, acts } = await open((written) => { Object.assign(written, today()); });
  const [resume, turnedDown] = [{ do: 'resume', group: 'Studio' }, [['resume', 'Studio', 'turned-down', 'program-holds']]];
  assert.deepEqual(held(await says()), ['person', 'program']);
  const after = await says(resume);
  assert.deepEqual([became(after), held(after), acts()], [turnedDown, ['person', 'program'], []]);
  assert.deepEqual([became(await later(MINUTE)), acts()], [turnedDown, []]);
  /** The program is done, so nothing speaks of it any more. */
  const studio = room.written.groups[0]!;
  studio.held = byPerson();
  assert.deepEqual(became(await later()), []);
  /** Another one begins after the last look and before the touch, and holds only one of them. */
  studio.held = [...byPerson(), { by: 'program', why: 'a copy is being made', until: null, on: ['Studio'] }];
  assert.deepEqual([became(await says(resume)), acts()], [turnedDown, []]);
  studio.held = byPerson();
  const done = await says(resume);
  assert.deepEqual([became(done), held(done), acts()], [[], [], [resume]]);
  /** The queue of today lets nobody switch renting from here. */
  room.refusesActs = 'may-not-steer';
  const { standing, orders } = await says({ do: 'rent-off' });
  assert.deepEqual([standing.rented.on, became({ orders })], [true, [['rent-off', null, 'turned-down', 'may-not-steer']]]);
});
const RESUME = { do: 'resume', group: 'Studio' };
const HALF_AN_HOUR = 30 * MINUTE;
test('a pause that waited behind another one for more than a minute is not sent any more, and one that was replaced never is', async () => {
  const { at, room, says, acts, asks } = await open();
  await says();
  const hung = room.hold();
  const first = await asks({ do: 'pause', group: 'Cellar' });
  const all = [first, await asks(PAUSE), await asks(RESUME)];
  hung.go();
  await Promise.all(all.map(({ answer }) => answer));
  /** What came of the first one shows that nothing holds Studio, so there is nothing to resume. */
  assert.deepEqual([acts(), became(await says())], [[{ do: 'pause', group: 'Cellar' }], []]);
  const again = room.hold();
  const late = [await asks({ do: 'resume', group: 'Cellar' }), await asks(PAUSE)];
  await at.pass(5 * MINUTE);
  again.go();
  await Promise.all(late.map(({ answer }) => answer));
  assert.deepEqual(acts().slice(1), [{ do: 'resume', group: 'Cellar' }]);
  assert.deepEqual(became(await says()), [['pause', 'Studio', 'lapsed', null]]);
});
test('a pause that waited five minutes behind a question is not sent, although nobody looked in the meantime', async () => {
  const { at, room, says, acts, asks } = await open();
  await says();
  await at.pass(SOON);
  const { go } = room.hold();
  const both = [await asks(), await asks(PAUSE)];
  await at.pass(5 * MINUTE);
  go();
  await Promise.all(both.map(({ answer }) => answer));
  assert.deepEqual([acts(), became(await says())], [[], [['pause', 'Studio', 'lapsed', null]]]);
});
test('a "Resume" that is under way when its computer falls silent ends without a word, and is not sent again', async () => {
  const { room, says, later, acts, asks } = await open((written) => { written.groups[0]!.held = byPerson(); });
  const studio = room.written.groups[0]!;
  const turns = (state: string) => { for (const one of studio.computers) one.state = state; };
  const names = ({ standing }: any) => standing.groups.map(({ name }: { name: string }) => name);
  await says();
  room.loses = 1;
  room.idle = true;
  assert.deepEqual(became(await says(RESUME)), [['resume', 'Studio', 'nobody-knows', null]]);
  turns('silent');
  const fell = await later();
  assert.deepEqual([names(fell), became(fell), acts().length], [['Cellar', 'Porch'], [], 1]);
  /** A page that still shows the button asks for what is not there any more. */
  assert.deepEqual([became(await says(RESUME)), acts().length], [[], 1]);
  assert.deepEqual(became(await later(2 * MINUTE)), []);
  turns('free');
  const back = await later();
  assert.deepEqual([names(back), held(back), became(back)], [['Studio', 'Cellar', 'Porch'], ['person'], []]);
  /** It falls silent while Engine Room has the order. */
  const look = room.hold();
  const { answer } = await asks(RESUME);
  await look.reached;
  const act = room.hold();
  look.go();
  await act.reached;
  turns('silent');
  act.go();
  assert.deepEqual([became(await answer), became(await later()), acts().length], [[], [], 2]);
});
test('what became of a touch goes with the computer that it was about', async () => {
  const { room, says, later } = await open((written) => { written.groups[0]!.held = byPerson(); });
  await says();
  room.refusesActs = 'some-day';
  assert.deepEqual(became(await says(RESUME)), [['resume', 'Studio', 'turned-down', 'some-day']]);
  for (const one of room.written.groups[0]!.computers) one.state = 'silent';
  assert.deepEqual(became(await later()), []);
});
test('a pause that hangs is under way as long as it hangs, for it may still happen', async () => {
  const { at, room, says, asks } = await open();
  await says();
  const { go } = room.hold();
  const { answer } = await asks(PAUSE);
  for (const ms of [MINUTE + 1000, 11 * MINUTE]) { await at.pass(ms); assert.deepEqual(became(await says()), [['pause', 'Studio', 'under-way', null]]); }
  go();
  const after = await answer;
  assert.deepEqual([became(after), held(after)], [[], ['person']]);
});
test('when Engine Room falls silent right after an act, the act is done all the same, and nobody says that something still holds it', async () => {
  const { room, says, later, acts, asks } = await open((written) => { written.groups[0]!.held = byPerson(); });
  await says();
  const before = room.hold();
  const { answer } = await asks(RESUME);
  await before.reached;
  const act = room.hold();
  before.go();
  await act.reached;
  const after = room.hold();
  act.go();
  await after.reached;
  /** Until it has told how they stand the wish is under way. */
  assert.deepEqual(became(await says()), [['resume', 'Studio', 'under-way', null]]);
  room.silent = true;
  after.go();
  assert.deepEqual(became(await answer), [['resume', 'Studio', 'taken', null]]);
  room.silent = false;
  assert.deepEqual([became(await later()), acts().length], [[], 1]);
});
test('a clock that is set back does not make a silent Engine Room speak', async () => {
  const { at, room, says } = await open();
  await says();
  room.silent = true;
  at.clock.set(new Date(Date.parse(at.clock.now()) - 60 * MINUTE).toISOString());
  await at.pass(HALF_AN_HOUR);
  assert.equal((await says()).silent, true);
});
test('one thing at a time is asked of Engine Room: no look beside an act, and no act beside a look', async () => {
  const { at, room, says, later, asks } = await open();
  await says();
  room.heard.length = 0;
  const act = room.hold();
  const pause = await asks(PAUSE);
  await later();
  assert.deepEqual(room.heard, [PAUSE]);
  act.go();
  await pause.answer;
  await at.pass(SOON);
  room.heard.length = 0;
  const look = room.hold();
  const both = [await asks(), await asks(RESUME)];
  assert.deepEqual(room.heard, ['ask']);
  look.go();
  await Promise.all(both.map(({ answer }) => answer));
  assert.deepEqual(room.heard, ['ask', 'ask', RESUME, 'ask']);
});
test('an answer that took long holds for the hour of its question, when the clock of Engine Room is ahead', async () => {
  const { at, room, asks } = await open();
  room.ahead = 2 * MINUTE;
  const { go } = room.hold();
  const asked = at.clock.now();
  const { answer } = await asks();
  await at.pass(30_000);
  go();
  assert.equal((await answer).standing.at, asked);
});
test('a pause that hears the end of the connection takes the computers off the page', async () => {
  const { room, says } = await open();
  await says();
  room.refuses = 'connection-ended';
  const { said, code, standing } = await says(PAUSE);
  assert.deepEqual([said, code, standing], ['refused', 'connection-ended', null]);
});
test('the desk keeps fifty orders and no more, whatever names are asked for', async () => {
  const { says } = await open();
  await says();
  for (let n = 0; n < 51; n += 1) await says({ do: 'pause', group: `Nowhere ${n}` });
  const orders = became(await says());
  assert.deepEqual([orders.length, orders[0]?.[1], orders.at(-1)?.[1]], [50, 'Nowhere 1', 'Nowhere 50']);
});
test('a pause is done when every group of that name shows it, and never by a group that is gone', async () => {
  const twice = await open((written) => { written.groups.push(structuredClone(written.groups[0]!)); });
  await twice.says();
  assert.deepEqual(became(await twice.says(PAUSE)), [['pause', 'Studio', 'taken', null]]);
  const { room, says, later } = await open();
  await says();
  room.deaf = true;
  await says(PAUSE);
  room.written.groups.shift();
  assert.deepEqual(became(await later()), [['pause', 'Studio', 'nobody-knows', null]]);
});
test('a pause that was lost is not sent again when somebody looks five minutes later', async () => {
  const { room, says, later, acts } = await open();
  await says();
  room.silent = true;
  await says(PAUSE);
  room.silent = false;
  assert.deepEqual([became(await later(5 * MINUTE)), acts().length], [[['pause', 'Studio', 'lapsed', null]], 1]);
});
test('one of two that a person took out alone is no pause of both, and "Resume" is done once neither is out', async () => {
  const { room, says, later, acts } = await open((written) => { written.groups[0]!.held = [{ by: 'person', why: null, until: null, on: ['Attic'] }]; });
  room.idle = true;
  await says(PAUSE);
  assert.deepEqual([became(await later()), acts().length], [[['pause', 'Studio', 'taken', null]], 1]);
  room.written.groups[0]!.held = byPerson();
  assert.deepEqual(became(await later()), []);
  await says(RESUME);
  room.written.groups[0]!.held = [{ by: 'person', why: null, until: null, on: ['Attic'] }];
  assert.deepEqual(became(await later()), [['resume', 'Studio', 'still-held', null]]);
  room.written.groups[0]!.held = [];
  assert.deepEqual(became(await later()), []);
});
test('a pause of both is done as well once each of the two is out by a pause of its own', async () => {
  const { room, says, later } = await open((written) => { written.groups[0]!.held = [{ by: 'person', why: null, until: null, on: ['Attic'] }]; });
  room.idle = true;
  await says(PAUSE);
  assert.deepEqual(became(await later()), [['pause', 'Studio', 'taken', null]]);
  room.written.groups[0]!.held = [{ by: 'person', why: 'for a film', until: null, on: ['Attic'] }, { by: 'person', why: null, until: null, on: ['Studio'] }];
  assert.deepEqual(became(await later()), []);
});
test('nothing is asked that rests on what Engine Room does not say, and nothing of it counts as done', async () => {
  const { room, says, acts, later } = await open((written) => { written.groups[0]!.held = null; Object.assign(written.rented!, { on: null }); written.groups[1]!.name = '--all'; });
  await says();
  for (const what of [RESUME, { do: 'rent-off' }, { do: 'pause', group: '--all' }]) await says(what);
  assert.deepEqual(became(await says()), [['resume', 'Studio', 'turned-down', 'not-offered'], ['rent-off', null, 'turned-down', 'not-offered'], ['pause', '--all', 'turned-down', 'not-offered']]);
  assert.deepEqual(acts(), []);
  /** What was asked before Engine Room stopped saying it is open too. */
  const other = await open((written) => { written.groups[0]!.held = byPerson(); });
  await other.says();
  other.room.deaf = true;
  await other.says(RESUME);
  await other.says({ do: 'rent-off' });
  other.room.written.groups[0]!.held = null;
  Object.assign(other.room.written.rented!, { on: null });
  assert.deepEqual(became(await other.later()).map(([, , how]) => how), ['nobody-knows', 'nobody-knows']);
  room.written.groups[0]!.held = [];
  assert.equal(held(await later()).length, 0);
});

test('renting is switched off and on, and shows it', async () => {
  const { says, acts } = await open();
  await says();
  assert.equal((await says({ do: 'rent-off' })).standing.rented.on, false);
  const on = await says({ do: 'rent-on' });
  assert.deepEqual([on.standing.rented.on, became(on), acts()], [true, [], [{ do: 'rent-off' }, { do: 'rent-on' }]]);
});
test('once Engine Room has ended the connection nothing of the computers stands here, and after the person has read it no trace', async () => {
  const { room, hanna, says, later } = await open();
  await says();
  room.refuses = 'connection-ended';
  const ended = await later();
  assert.deepEqual([ended.said, ended.code, ended.standing], ['refused', 'connection-ended', null]);
  assert.equal(await says({ do: 'seen' }), 'nothing here');
  assert.deepEqual([(await hanna.asks('look', { sum: null }))!.said.look.computers, (await hanna.asks('computers', {}))!.status], [false, 404]);
  /** Nobody can wave away computers that are there. */
  const there = await open();
  await there.says();
  assert.equal((await there.says({ do: 'seen' })).standing.groups.length, 3);
});
test('a form that this version cannot read takes the place of what stood here, and an act before it is done all the same', async () => {
  const { room, says, later } = await open();
  await says();
  room.newer = true;
  const newer = await later();
  assert.deepEqual([newer.said, newer.standing], ['newer', null]);
  room.newer = false;
  assert.equal((await later()).said, 'standing');
  room.newer = true;
  assert.deepEqual(became(await says(PAUSE)), [['pause', 'Studio', 'taken', null]]);
});
test('an Engine Room that fails in a way that nobody foresaw is a silent one, and whoever mends the desk hears of it', async () => {
  const { at, room, says, later } = await open();
  await says();
  Object.defineProperty(room, 'silent', { get() { throw new Error('the pipe broke'); } });
  assert.equal((await later()).said, 'standing');
  assert.deepEqual(became(await says(PAUSE)), [['pause', 'Studio', 'nobody-knows', null]]);
  assert.ok(at.own.failed.length >= 2);
});

test('the page asks for the computers only while it shows them, and what a pause does comes to it by itself', async () => {
  const at = await house([], [], { ...HERE, engineRoom: computers() });
  const [room, hanna] = [at.own.engineRoom as InventedRoom, await at.browser('Hanna Wilk')];
  await at.pass(ROUND);
  assert.deepEqual(room.heard, []);
  await hanna.room('computers');
  assert.ok(hanna.says('10 of 14 cores in use.'));
  assert.equal(room.heard.length, 1);
  await at.pass(ROUND);
  assert.ok(room.heard.length > 1);
  await hanna.press('Pause both');
  assert.ok(hanna.says('Paused. What is running will finish. Nothing new starts.'));
  assert.equal(room.heard.filter((one) => one !== 'ask').length, 1);
  /** Another hand resumes it, and nobody touches this page. */
  room.written.groups[0]!.held = [];
  await at.pass(ROUND);
  assert.ok(hanna.has('Pause both'));
  await hanna.sight(false);
  room.heard.length = 0;
  await at.pass(ROUND);
  assert.deepEqual(room.heard, []);
  await hanna.sight(true);
  await hanna.room('home');
  room.heard.length = 0;
  await at.pass(ROUND);
  assert.deepEqual(room.heard, []);
});
test('a computer that Engine Room lost since stands on the page with its hour, and its browser keeps nothing of the computers', async () => {
  const at = await house([], [], { ...HERE, engineRoom: computers() });
  const [room, hanna] = [at.own.engineRoom as InventedRoom, await at.browser('Hanna Wilk')];
  await hanna.room('computers');
  room.silent = true;
  await hanna.sight(false);
  await at.pass(MINUTE);
  await hanna.sight(true);
  await at.pass(ROUND);
  assert.ok(hanna.lines().some((line) => line.startsWith('Engine Room has been silent since ')));
  assert.ok(hanna.says('Studio and Attic'));
  assert.ok(!JSON.stringify([...hanna.memory]).includes('Studio'));
  await hanna.reload();
  assert.ok(!hanna.says('Studio and Attic'));
});

const ALL = { do: 'pause-all' };
const EVERYTHING = { do: 'resume-all', since: '2027-04-14T08:00:00.000Z' };
/** A pause that somebody else began. */
const held2 = (since: string, until: string | null) => ({ on: true, by: 'person', since, until, running: 0, reaches: { computers: 4, hidden: 0 } });
/** An Engine Room that says it can pause everything. */
const offers = (written: Written) => { written.pause = { on: false, reaches: { computers: 4, hidden: 0 } }; };

test('a pause of everything is sent as one order and ended as one, and ends no pause that stood before it', async () => {
  const { room, says, later, acts } = await open((written) => { offers(written); written.groups[1]!.held = byPerson(); });
  await says();
  const paused = await later(SOON, ALL);
  assert.deepEqual([paused.standing.pause.on, became(paused), held(paused)], [true, [], ['person']]);
  const again = await later(SOON, { ...EVERYTHING, since: paused.standing.pause.since });
  assert.deepEqual([again.standing.pause.on, held(again), held(again, 'Cellar')], [false, [], ['person']]);
  assert.deepEqual(acts(), [ALL, { ...EVERYTHING, since: paused.standing.pause.since }]);
});
test('while everything is paused no pause and no resume of one group is sent, also not one that waited behind the pause', async () => {
  const { at, room, says, later, acts, asks } = await open(offers);
  await says();
  const gate = room.hold();
  const all = await asks(ALL);
  await gate.reached;
  const one = await asks(PAUSE);
  gate.go();
  await Promise.all([all.answer, one.answer]);
  await at.pass(SOON);
  const refused = (what: string) => [[what, 'Studio', 'turned-down', 'not-offered']];
  assert.deepEqual(became(await later(SOON, PAUSE)), refused('pause'));
  assert.deepEqual(became(await later(SOON, RESUME)), refused('resume'));
  assert.deepEqual(acts(), [ALL]);
});
test('an Engine Room that says nothing of a pause, or lets nobody steer, gets no pause of everything', async () => {
  for (const [change, code] of [[() => {}, 'not-offered'], [(written: Written) => { offers(written); written.may_steer = false; }, 'may-not-steer']] as const) {
    const { says, acts } = await open(change);
    assert.deepEqual(became(await says(ALL)), [['pause-all', null, 'turned-down', code]]);
    assert.deepEqual(acts(), []);
  }
});
test('a pause of everything that is lost, refused or not shown says so, and ends after a minute', async () => {
  const { room, says, later } = await open(offers);
  await says();
  room.refusesActs = 'may-not-steer';
  assert.deepEqual(became(await later(SOON, ALL)), [['pause-all', null, 'turned-down', 'may-not-steer']]);
  [room.refusesActs, room.idle] = [null, true];
  assert.deepEqual(became(await later(SOON, ALL)), [['pause-all', null, 'taken', null]]);
  [room.idle, room.deaf] = [false, true];
  assert.deepEqual(became(await later(SOON, ALL)), [['pause-all', null, 'nobody-knows', null]]);
  assert.deepEqual(became(await later(MINUTE)), [['pause-all', null, 'lapsed', null]]);
});
test('the desk shows the middle of what the answers of the last minute said of the cores, and forgets it when a number is missing or a computer goes away', async () => {
  const { room, says, later } = await open();
  const set = (used: number | null, byJobs: number | null) => Object.assign(room.written.groups[0]!, { used_cores: used, used_by_jobs: byJobs });
  const seen = async (ms = SOON) => { const { usage } = (await later(ms)).standing.groups[0]; return [usage.used, usage.byJobs]; };
  set(4, 2);
  assert.deepEqual(((await says()).standing.groups[0].usage.used), 4);
  set(12, 6);
  assert.deepEqual(await seen(), [8, 4]);
  set(5, 3);
  assert.deepEqual(await seen(), [5, 3]);
  set(9, null);
  assert.deepEqual(await seen(), [7, null]);
  set(9, 1);
  assert.deepEqual(await seen(), [9, 1]);
  set(null, null);
  assert.deepEqual(await seen(), [null, null]);
  set(2, 1);
  assert.deepEqual(await seen(), [2, 1]);
  room.written.groups[0]!.computers[1]!.state = 'silent';
  set(10, 8);
  assert.deepEqual(await seen(), [10, 8]);
  set(2, 2);
  assert.deepEqual(await seen(MINUTE), [2, 2]);
});
test('"Pause all" sends nothing when a pause holds already, and "Resume all" ends only the pause that the person saw, at the second try too', async () => {
  const { room, says, later, acts } = await open(offers);
  await says();
  room.written.pause = held2('2027-04-14T08:00:00Z', '2027-04-14T18:00:00Z');
  const paused = await later(SOON, ALL);
  assert.deepEqual([paused.standing.pause.until, became(paused), acts()], ['2027-04-14T18:00:00.000Z', [], []]);
  const other = await later(SOON, { ...EVERYTHING, since: '2027-04-14T07:00:00.000Z' });
  assert.deepEqual([other.standing.pause.on, became(other), acts()], [true, [], []]);
  room.deaf = true;
  assert.deepEqual(became(await later(SOON, EVERYTHING)), [['resume-all', null, 'nobody-knows', null]]);
  [room.deaf, room.written.pause] = [false, held2('2027-04-14T09:00:00Z', null)];
  assert.deepEqual(became(await later()), []);
  assert.deepEqual(acts(), [EVERYTHING]);
});
test('where no job runs, named or not, jobs use no core at once, whatever the last minute says', async () => {
  const { room, says, later } = await open();
  const group = () => room.written.groups[0]!;
  Object.assign(group(), { used_cores: 8, used_by_jobs: 6 });
  await says();
  Object.assign(group(), { used_cores: 8, used_by_jobs: 2, runs: [], hidden: { jobs: 0, computers: 0, cores: 0 } });
  assert.equal((await later()).standing.groups[0].usage.byJobs, 0);
  Object.assign(group(), { used_by_jobs: 4, hidden: { jobs: 1, computers: 0, cores: 1 } });
  assert.equal((await later()).standing.groups[0].usage.byJobs, 4);
});
/** A real answer, with each hour as long ago as it was when it was written. */
const asNow = (said: { at: string }): Written => {
  const by = Date.parse(NOW) - Date.parse(said.at);
  return JSON.parse(JSON.stringify(said), (_name, value) => typeof value === 'string' && /^\d{4}-\d\d-\d\dT/.test(value) ? `${new Date(Date.parse(value) + by).toISOString().slice(0, 19)}Z` : value) as Written;
};
test('saved answers of Engine Room 0.11.0: what the page says of them adds up, for who may steer and for who may only look', async () => {
  for (const [said, mine] of [[several, ['Gable', 'booking: Booking form', 'harbour 2, tidebook 2, kiln-log 1, letters 1, maps 1 and 1 of other projects.']], [severalLooks, ['And 1 more computer, without a name here', 'harbour 2, tidebook 2, kiln-log 1, letters 1, maps 1, and 1 without a name here.']]] as const) {
    const at = await house([], [], { ...HERE, engineRoom: asNow(said) });
    const hanna = await at.browser('Hanna Wilk');
    await hanna.room('computers');
    await at.pass(ROUND);
    for (const line of [...mine, '3 jobs wait, the first since 10:41.', 'Since 10:41. Anvil can give no more cores to jobs now.', '4 of 4 cores in use.', '3 of 10 cores in use.', 'Fen has been silent since 10:38.', 'At this rate the money lasts until 14:00.', '8 jobs']) assert.ok(hanna.lines().includes(line), `${line}\n--\n${hanna.lines().join('\n')}`);
  }
});

const modedRoom = (change: (written: Written) => void = () => {}) => open((written) => { Object.assign(written.groups.find(({ name }) => name === 'Studio')!, { mode: { is: 'shared', by: 'seen', since: null, until: null, cores: { full: 11, shared: 8 } } }); change(written); });
const HOUR = 60 * MINUTE;
/** The word on the card of Studio, which the page sends back with what it asks. */
const wordOf = ({ standing }: any) => { const { is, since, until } = standing.groups.find(({ name }: { name: string }) => name === 'Studio').mode; return { is, since, until }; };
const NOBODYS = { is: 'shared', since: null, until: null };
test('a mode is sent with its end, and only one that Engine Room can be told', async () => {
  const { at, acts, later } = await modedRoom();
  const ask = async (more: object) => became(await later(SOON, { do: 'full', group: 'Studio', saw: NOBODYS, ...more }));
  const ahead = (ms: number) => new Date(Date.parse(at.clock.now()) + ms).toISOString();
  for (const until of [ahead(0), ahead(30 * HOUR)]) assert.deepEqual(await ask({ until }), [['full', 'Studio', 'turned-down', 'not-offered']]);
  for (const until of [undefined, 'saturday']) assert.deepEqual(await ask({ until }), [['full', 'Studio', 'turned-down', 'not-offered']]);
  assert.deepEqual(acts(), []);
  const until = ahead(2 * HOUR);
  assert.deepEqual(await ask({ until }), []);
  assert.deepEqual(acts(), [{ do: 'full', group: 'Studio', until, saw: NOBODYS, zone: at.clock.zone() }]);
});
test('a word by hand until another time is not the one that was asked for, so the refusal shows', async () => {
  const { at, room, says } = await modedRoom((written) => { Object.assign(written.groups.find(({ name }) => name === 'Studio')!.mode!, { is: 'full', by: 'person', since: written.at, until: `${new Date(Date.parse(written.at) + 100 * HOUR).toISOString().slice(0, 19)}Z` }); });
  const saw = wordOf(await says());
  room.refusesActs = 'may-not-steer';
  const said = await says({ do: 'full', group: 'Studio', until: new Date(Date.parse(at.clock.now()) + HOUR).toISOString(), saw });
  assert.deepEqual(became(said), [['full', 'Studio', 'turned-down', 'may-not-steer']]);
});
test('a word that was said since the card was drawn is neither ended nor replaced, and the card shows it', async () => {
  const until = (at: { clock: { now: () => string } }, hours: number) => `${new Date(Date.parse(at.clock.now()) + hours * HOUR).toISOString().slice(0, 19)}Z`;
  const byHand = (written: Written) => { Object.assign(written.groups.find(({ name }) => name === 'Studio')!.mode!, { is: 'full', by: 'person', since: written.at, until: `${new Date(Date.parse(written.at) + HOUR).toISOString().slice(0, 19)}Z` }); };
  for (const [ask, change] of [['full', () => {}], ['full-end', byHand]] as const) {
    const { at, room, acts, says } = await modedRoom(change);
    const saw = wordOf(await says());
    const another = until(at, 2);
    Object.assign(room.written.groups.find(({ name }) => name === 'Studio')!.mode!, { is: 'full', by: 'person', since: until(at, 0), until: another });
    const said = await says({ do: ask, group: 'Studio', until: new Date(Date.parse(at.clock.now()) + HOUR).toISOString(), saw });
    assert.deepEqual([became(said), acts(), Date.parse(wordOf(said).until)], [[], [], Date.parse(another)], ask);
  }
});
test('where the clocks go back, a time that comes for the second time is not sent', async () => {
  const { at, acts, says } = await modedRoom();
  /** Ten minutes past two for the first time, and the clocks go back at three. */
  at.clock.set('2027-04-03T13:10:00.000Z');
  at.clock.zone = () => 'Pacific/Auckland';
  /** The desk takes its clock as it starts. */
  await at.start();
  const ask = async (until: string) => became(await says({ do: 'full', group: 'Studio', until, saw: NOBODYS }));
  assert.deepEqual([await ask('2027-04-03T14:10:00.000Z'), acts()], [[['full', 'Studio', 'turned-down', 'not-offered']], []]);
  await ask('2027-04-03T13:50:00.000Z');
  assert.equal(acts().length, 1);
});
test('a mode is not sent during a pause of everything, for a silent computer, or where both are the same', async () => {
  for (const change of [
    (written: Written) => { written.pause = { on: true, by: 'person' }; },
    (written: Written) => { for (const machine of written.groups.find(({ name }) => name === 'Studio')!.computers) machine.state = 'silent'; },
    (written: Written) => { written.groups.find(({ name }) => name === 'Studio')!.mode!.cores.full = 8; },
  ]) {
    const { at, acts, says } = await modedRoom(change);
    const said = await says({ do: 'full', group: 'Studio', saw: NOBODYS, until: new Date(Date.parse(at.clock.now()) + HOUR).toISOString() });
    assert.deepEqual([became(said), acts()], [[['full', 'Studio', 'turned-down', 'not-offered']], []]);
  }
});
test('a day is sent only where it is the beginning of that very day by the clock of the desk, at most seven days ahead', async () => {
  const { at, acts, later } = await modedRoom();
  const zone = at.clock.zone();
  const midnight = (days: number) => momentAt(at.clock.now(), zone, days, 0);
  const ask = async (until: string, day: string) => became(await later(SOON, { do: 'full', group: 'Studio', saw: NOBODYS, until, day }));
  const [until, day] = [midnight(3), weekdayOf(midnight(3), zone)];
  for (const [when, name] of [[until, weekdayOf(midnight(4), zone)], [momentAt(at.clock.now(), zone, 3, 1), day], [midnight(9), weekdayOf(midnight(9), zone)]] as const) assert.deepEqual(await ask(when, name), [['full', 'Studio', 'turned-down', 'not-offered']]);
  assert.deepEqual(acts(), []);
  assert.deepEqual(await ask(until, day), []);
  assert.deepEqual(acts(), [{ do: 'full', group: 'Studio', until, day, saw: NOBODYS, zone }]);
});

const HARBOUR = 'brook/harbour';
const wordsRoom = (change: (written: Written) => void = () => {}) => open((written) => { Object.assign(written, { first: null, avoids: [], avoids_hidden: 0 }); change(written); });
const goesUntil = (at: { clock: { now(): string } }, hours: number) => ({ project: HARBOUR, by: 'person', typed_on: null, since: '2027-04-14T08:00:00Z', until: `${new Date(Date.parse(at.clock.now()) + hours * HOUR).toISOString().slice(0, 19)}Z` });
const inAnHour = (at: { clock: { now(): string } }) => new Date(Date.parse(at.clock.now()) + HOUR).toISOString();
test('a project is sent to go first with its end, and only while the word that the page showed still holds', async () => {
  const { at, room, says, acts } = await wordsRoom();
  await says();
  const said = await says({ do: 'first', project: HARBOUR, until: inAnHour(at), saw: null });
  assert.deepEqual([acts().map((act) => (act as { do: string }).do), said.standing.first.project, said.orders], [['first'], HARBOUR, []]);
  /** Since then another one was set, which is neither ended nor replaced unseen. */
  room.written.first = { ...goesUntil(at, 3), project: 'brook/letters' };
  const word = said.standing.first;
  const after = await says({ do: 'first-end', project: HARBOUR, saw: { project: word.project, since: word.since, until: word.until } });
  assert.deepEqual([acts().length, after.standing.first.project], [1, 'brook/letters']);
  await at.pass(SOON);
  assert.equal((await says({ do: 'first', project: HARBOUR, until: inAnHour(at), saw: null })).standing.first.project, 'brook/letters');
  assert.equal(acts().length, 1);
});
test('a word is not sent during a pause of everything, or for a name that reads as an option', async () => {
  for (const [change, project] of [[(written: Written) => { written.pause = { on: true, by: 'person', since: written.at, reaches: { computers: 1, hidden: 0 } }; }, HARBOUR], [() => {}, '--all']] as const) {
    const { at, says, acts } = await wordsRoom(change);
    await says();
    assert.deepEqual(became(await says({ do: 'first', project, until: inAnHour(at), saw: null })).map(([what, , is, code]) => [what, is, code]), [['first', 'turned-down', 'not-offered']]);
    assert.deepEqual(acts(), []);
  }
});
test('the end of a word that keeps a project off carries that word, and one that was set since stays', async () => {
  const { at, room, says, acts } = await wordsRoom((written) => { written.avoids = [{ project: HARBOUR, by: 'person', typed_on: null, since: '2027-04-14T08:00:00Z', until: '2027-04-15T06:00:00Z', on: 'Studio', why: 'harbour release' }]; });
  const [shown] = (await says()).standing.avoids;
  const end = { do: 'avoid-end', computer: 'Studio', project: HARBOUR, saw: { since: shown.since, until: shown.until } };
  room.written.avoids![0]!.until = '2027-04-15T07:00:00Z';
  await at.pass(SOON);
  assert.deepEqual([(await says(end)).standing.avoids.length, acts()], [1, []]);
  room.written.avoids![0]!.until = '2027-04-15T06:00:00Z';
  await at.pass(SOON);
  await says();
  assert.deepEqual([(await says(end)).standing.avoids, acts().map((act) => (act as { do: string }).do)], [[], ['avoid-end']]);
});
test('where Engine Room knows no word that goes first, nothing is sent', async () => {
  const { at, says, acts } = await wordsRoom((written) => { delete written.first; });
  await says();
  assert.deepEqual([(await says({ do: 'first', project: HARBOUR, until: inAnHour(at), saw: null })).standing.first, acts()], [undefined, []]);
});
