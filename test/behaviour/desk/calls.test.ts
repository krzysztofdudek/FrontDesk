import assert from 'node:assert/strict';
import test from 'node:test';
import type { Browser, OpenHouse } from '../../../sim/house.ts';
import type { Item } from '../../../sim/things/given.ts';
import { ring } from '../../../sim/things/key-window.ts';
import { ASKS, clock, ROW, type Name } from '../../../sim/worlds/hanna-asks.ts';
import { HERE, house } from '../../../sim/worlds/hanna-house.ts';
import { iconOf } from '../../../src/page/state/icon.js';
import { waitingOf } from '../../../src/page/state/waits.js';
import { writePeople } from '../../../src/people/offers.ts';

const [SOON, MINUTE, HOUR] = [2_000, 60_000, 3_600_000];
const SWITCH = 'Notifications on this device';
const isOn = (page: Browser) => page.button(SWITCH).checked === true;
const kept = (at: OpenHouse) => JSON.parse(at.disk.files.get('desk/calls.json') ?? '{"devices":[]}').devices as { zone: string; to: { endpoint: string }; called: { row: string }[] }[];
const texts = (page: Browser) => page.calls.map(({ title, text }) => [title, text]);
/** A phone that wants to be called and whose page is closed. */
async function away(at: OpenHouse, who = 'Hanna Wilk') {
  const page = await at.browser(who);
  await page.room('more');
  await page.press(SWITCH);
  page.close();
  return page;
}
const asks = (at: OpenHouse, name: Name, more: Partial<Item> = {}): Promise<string> => { const item = { ...ASKS[name](), ...more }; return Object.values(at.projects).find((one) => one.name === item.project)!.ask(item); };
/** Longer than a computer, a desk at which nobody looks and the minute in which it gathers take together. */
const GATHERED = 3 * MINUTE;

test('a page on the computer of the desk knows whose service calls its browser, and doubts only that of Safari', async () => {
  for (const [page, doubts] of [['http://localhost:4710', true], [HERE.page, false]] as const) {
    const at = await house(['mail'], [], { page, site: new URL(page).hostname === 'localhost' ? 'localhost' : HERE.site });
    const safari = await at.browser('Hanna Wilk', 'computer');
    await safari.room('more');
    await safari.press(SWITCH);
    assert.deepEqual([isOn(safari), safari.says('On, and Safari may still show none')], [true, doubts], page);
  }
});
test('#calls-notice: a new question calls the phone after a minute, with its project, its short words and what waits; what waited before does not', async () => {
  const at = await house(['mail']);
  const page = await away(at);
  await at.pass(10 * MINUTE);
  assert.deepEqual([isOn(page), kept(at).length, page.calls], [true, 1, []]);
  const { shown, ...item } = ASKS.returns();
  await at.projects['returns']!.ask({ ...item, shown: { ...shown, short: 'Days to send back?', stands_short: 'The form waits.' } });
  await at.pass(MINUTE - SOON);
  assert.deepEqual(page.calls, []);
  await at.pass(GATHERED);
  assert.deepEqual(page.calls, [{ title: 'Returns portal', text: 'Days to send back?\nThe form waits.', item: '141', waits: 2, over: [] }]);
  const [call] = [...at.services.came.values()].flat();
  assert.deepEqual([call!.urgent, call!.replaces, call!.lives], [true, '141', 24 * 3600]);
  await at.pass(HOUR);
  await at.own.start();
  await at.pass(HOUR);
  assert.equal(page.calls.length, 1);
});

test('several that come together are one call, and what was taken back meanwhile goes away with the next one', async () => {
  const at = await house([]);
  const page = await away(at);
  const [first, project] = [await asks(at, 'returns'), at.projects['returns']!];
  await at.pass(GATHERED);
  await project.ends(first);
  for (const name of ['merge', 'label'] as const) await asks(at, name);
  await at.pass(GATHERED);
  const last = page.calls.at(-1)!;
  assert.deepEqual([page.calls.length, last.title, last.text, last.item, last.over], [2, 'Front Desk', '2 questions wait', null, [first]]);
  /** The same is asked once more, and so it is a new question. */
  const next = await asks(at, 'returns');
  await at.pass(GATHERED);
  assert.deepEqual([page.calls.length, page.calls.at(-1)!.item, page.calls.at(-1)!.over], [3, next, []]);
  /** A new wording calls again, though the number is the same. */
  await project.changes(next, (shown) => { shown.text = 'How many days?'; });
  await at.pass(GATHERED);
  assert.deepEqual([page.calls.length, page.calls.at(-1)!.item], [4, next]);
});

test('a question that somebody put off calls once more when its hour has come', async () => {
  const at = await house([]);
  const page = await away(at);
  const item = await asks(at, 'returns');
  await at.pass(GATHERED);
  const laptop = await at.browser('Hanna Wilk', 'computer');
  await laptop.go(item);
  await laptop.press(laptop.buttons().find(({ act }) => act === 'when')!);
  await laptop.press('In an hour');
  laptop.close();
  await at.pass(HOUR - MINUTE);
  assert.deepEqual(page.calls.map((one) => one.item), [item]);
  await at.pass(GATHERED + MINUTE);
  assert.deepEqual(page.calls.map((one) => one.item), [item, item]);
});

test('whoever has the page before them is not called there, and their other devices are', async () => {
  const at = await house([]);
  const phone = await away(at);
  const computer = await at.browser('Hanna Wilk', 'computer');
  await computer.room('more');
  await computer.press(SWITCH);
  await asks(at, 'returns');
  await at.pass(GATHERED);
  assert.deepEqual([computer.calls.length, phone.calls.length], [0, 1]);
  assert.deepEqual([...at.called].sort(), ['open', 'sent']);
  computer.close();
  await at.pass(HOUR);
  assert.equal(computer.calls.length, 0);
});

test('from 23:00 to 7:00 by the clock of the device only what cannot wait calls, and the rest at 7:00', async () => {
  const at = await house([], [], { ...HERE, now: clock('23:01') });
  const page = await away(at);
  await asks(at, 'label');
  await at.pass(10 * MINUTE);
  assert.deepEqual(page.calls, []);
  await asks(at, 'returns');
  await at.pass(GATHERED);
  assert.deepEqual(page.calls.map(({ item }) => item), ['142']);
  at.clock.set(clock('6:55', 1));
  await at.pass(4 * MINUTE);
  assert.equal(page.calls.length, 1);
  await at.pass(5 * MINUTE);
  assert.deepEqual(page.calls.map(({ item }) => item), ['142', '141']);
});

test('nobody is called for what they may not see or cannot answer, and of another area only its name is said', async () => {
  const at = await house([]);
  const [hanna, omar] = [await away(at), await away(at, 'Omar Lind')];
  await asks(at, 'recipes');
  await asks(at, 'returns', { for: 'Hanna Wilk' });
  await at.pass(GATHERED);
  assert.deepEqual([omar.calls, hanna.calls.length], [[], 1]);
  await asks(at, 'label', { for: 'Omar Lind' });
  await at.pass(GATHERED);
  assert.deepEqual([omar.calls.length, hanna.calls.length], [1, 1]);
  await asks(at, 'halden', { asks: 'Depots • Lead' });
  await at.pass(GATHERED);
  assert.deepEqual([texts(hanna).at(-1), hanna.calls.at(-1)!.item], [['Halden', 'A question waits for you.'], ROW.halden]);
  const all = JSON.stringify([...at.services.came.values()]) + at.disk.files.get('desk/calls.json');
  for (const { project, shown } of [ASKS.halden()]) for (const word of [project, shown.short, shown.text]) assert.ok(!all.includes(word), word);
  assert.equal(omar.calls.length, 1);
});

test('#page-differs-calls: another page than the one that a computer knows calls at night too, once', async () => {
  const at = await house(['label'], [], { ...HERE, now: clock('23:42') });
  const page = await away(at);
  const studio = at.own.computer('Studio');
  studio.doubt = { why: 'page-differs', since: at.clock.now(), until: null };
  await at.pass(GATHERED);
  assert.deepEqual(texts(page), [['Front Desk', 'Since 23:42 this page differs from the one Studio knows.']]);
  studio.doubt = { ...studio.doubt, until: at.clock.now() };
  await at.pass(GATHERED);
  assert.equal(page.calls.length, 1);
});

test('a desk that starts anew calls for nothing that it called for before, as long as no computer has said anything', async () => {
  const at = await house(['label'], [], { ...HERE, now: clock('23:42') });
  const page = await away(at);
  at.own.computer('Studio').doubt = { why: 'page-differs', since: at.clock.now(), until: null };
  await at.pass(GATHERED);
  for (const one of at.own.computers.values()) one.silent = true;
  await at.own.start();
  await at.pass(GATHERED);
  for (const one of at.own.computers.values()) one.silent = false;
  await at.pass(GATHERED);
  assert.equal(page.calls.length, 1);
});

test('whoever switches it off, or loses the key, is called no more, and the desk forgets where', async () => {
  const at = await house([]);
  const [hanna, omar] = [await away(at), await away(at, 'Omar Lind')];
  assert.equal(kept(at).length, 2);
  await hanna.reload(); await hanna.room('more');
  await hanna.press(SWITCH);
  assert.deepEqual([isOn(hanna), kept(at).length, hanna.notices.place], [false, 1, null]);
  hanna.close();
  const [key] = at.own.keys.filter(({ person }) => person === 'Omar Lind');
  at.disk.files.set('desk/people.jsonl', `${at.disk.files.get('desk/people.jsonl')}${writePeople({ kind: 'end', at: at.clock.now(), key: key!.made.id, end: { form: 'front-desk/end/1', person: 'Omar Lind', key: key!.made.id, by: key!.made.id, at: at.clock.now(), signed: { key: key!.made.id, proof: { authenticatorData: '', clientDataJSON: '', signature: '' }, session: null } } })}\n`);
  await at.own.start();
  await asks(at, 'returns');
  await at.pass(GATHERED);
  assert.deepEqual([kept(at).length, at.services.came.size], [0, 0]);
});

test('a person who says no is not asked again by the page, and nothing is said that is not so', async () => {
  const at = await house([]);
  const page = await at.browser('Hanna Wilk');
  await page.room('more');
  page.notices.says = 'default';
  await page.press(SWITCH);
  assert.ok(!isOn(page) && page.says('Not confirmed. Nothing happened.'));
  page.notices.says = 'granted';
  at.disk.full = true;
  await page.press(SWITCH);
  assert.ok(!isOn(page) && page.says('This could not be sent now. Nothing happened.'));
  at.disk.full = false;
  page.notices.says = 'denied';
  await page.press(SWITCH);
  assert.ok(page.says('This device blocks them.') && page.button(SWITCH).off === true);
  assert.deepEqual([page.notices.asked, kept(at)], [3, []]);
});

test('a place that the browser or the desk made anew comes to the desk at the next opening, and so does the zone of a journey', async () => {
  const at = await house([]);
  const page = await away(at);
  const [first] = kept(at);
  page.notices.place = { ...page.notices.place!, endpoint: `${page.notices.place!.endpoint}-anew` };
  await page.reload(); await at.pass(SOON);
  const [second] = kept(at);
  assert.ok(second!.to.endpoint !== first!.to.endpoint);
  at.own.newCallKey();
  await at.own.start();
  await page.reload(); await at.pass(SOON);
  const [third] = kept(at);
  assert.ok(third!.to.endpoint !== second!.to.endpoint && kept(at).length === 1);
  page.travels('UTC');
  await page.reload(); await at.pass(SOON);
  assert.deepEqual(kept(at).map(({ zone }) => zone), ['UTC']);
  await page.room('more');
  assert.ok(isOn(page));
});

test('the offer to be called is made once on each device, and "Not now" counts after the page was closed too', async () => {
  const at = await house([]);
  const [phone, laptop] = [await at.browser('Hanna Wilk'), await at.browser('Hanna Wilk', 'computer')];
  assert.ok(phone.has('Turn on notifications') && laptop.has('Turn on notifications'));
  await phone.press('no-notice');
  await phone.reload(); await at.pass(SOON);
  assert.ok(!phone.has('Turn on notifications') && laptop.has('Turn on notifications'));
  await laptop.press('Turn on notifications'); await at.pass(SOON);
  assert.equal(kept(at).length, 1);
  await laptop.room('more');
  assert.ok(isOn(laptop));
});

test('a service that is silent is asked again, one that refuses switches it off until the person wants it anew, and a device that is gone is forgotten', async () => {
  const at = await house([]);
  const page = await away(at);
  at.services.silent = true;
  await asks(at, 'returns');
  await at.pass(GATHERED);
  assert.ok(at.services.asked > 1);
  assert.deepEqual(at.called, ['silent']);
  at.services.silent = false;
  await at.pass(MINUTE);
  assert.equal(page.calls.length, 1);
  assert.deepEqual(at.called, ['silent', 'sent']);
  at.services.refused.add(page.notices.place!.endpoint);
  await asks(at, 'label');
  await at.pass(GATHERED);
  const { asked } = at.services;
  await at.pass(10 * MINUTE);
  assert.equal(at.services.asked, asked);
  await page.reload(); await page.room('more'); await at.pass(SOON);
  assert.ok(!isOn(page));
  await page.press(SWITCH);
  assert.ok(isOn(page));
  page.close();
  at.services.gone.add(page.notices.place!.endpoint);
  await asks(at, 'merge');
  await at.pass(GATHERED);
  assert.deepEqual(kept(at), []);
  assert.deepEqual(at.called, ['silent', 'sent', 'refused', 'gone']);
});

test('a list of places that cannot be read stays as it is, and the desk calls nobody and says so', async () => {
  const at = await house([]);
  const page = await away(at);
  const newer = at.disk.files.get('desk/calls.json')!.replace('"form": 1', '"form": 2');
  at.disk.files.set('desk/calls.json', newer);
  await at.own.start();
  await asks(at, 'returns');
  await at.pass(GATHERED);
  await page.reload(); await page.room('more'); await at.pass(SOON);
  assert.deepEqual([isOn(page), page.calls, at.disk.files.get('desk/calls.json')], [false, [], newer]);
});

test('a touch opens the question, in a page that slept and in one that was closed, and does not wait for a silent desk for ever', async () => {
  const at = await house(['mail']);
  const page = await away(at);
  await page.reload(); await page.sight(false);
  await asks(at, 'returns');
  await at.pass(GATHERED);
  assert.equal(page.calls.length, 1);
  await page.touchCall('141');
  assert.equal(page.state.open.id, '141');
  await page.touchCall(ROW.mail, false);
  assert.equal(page.state.open.id, ROW.mail);
  const held = at.own.hold('look');
  const touched = page.touchCall('141');
  await held.reached;
  /** The desk is slow and the page asks nothing else, so the three seconds are the only thing that comes. */
  const hidden = page.sight(false);
  await at.own.clock.pass(3_000);
  assert.equal(page.state.open.id, '141');
  held.go();
  await Promise.all([touched, hidden]);
});
test('a place is taken only where a service wakes phones, from a device that this desk knows, and with a zone that there is', async () => {
  const at = await house([]);
  const page = await away(at);
  await page.reload();
  const { key: _, ...device } = page.notices.place!;
  for (const wrong of [{ device, zone: 'Nowhere/Else' }, { device, zone: 7 }, { device: { ...device, endpoint: 'https://service.example/1' }, zone: 'UTC' }, { zone: 'UTC' }]) assert.deepEqual((await page.asks('hand-in', { do: 'call-me', ...wrong }))!.said, { refused: 'bad-call' });
  assert.deepEqual((await page.asks('hand-in', { do: 'call-me', device, zone: 'UTC' }))!.said, { done: null });
  assert.deepEqual(kept(at).map(({ zone }) => zone), ['UTC']);
});

test('what cannot be seen or turns the writing is marked in a call as it is on the page', async () => {
  const at = await house([]);
  const page = await away(at);
  const { shown, ...item } = ASKS.returns();
  await at.projects['returns']!.ask({ ...item, shown: { ...shown, short: 'Pay \u202e00.01\u202c now\u200b?' } });
  await at.pass(GATHERED);
  assert.deepEqual(texts(page), [['Returns portal', 'Pay [U+202E]00.01[U+202C] now[U+200B]?']]);
});

test('nobody is called for a question that waits again because their own answer did not go out', async () => {
  const at = await house([]);
  const old = ring('her old laptop');
  await at.own.lets('Hanna Wilk', old, 'computer');
  at.own.writePeopleDown();
  await at.own.start();
  const [page, laptop] = [await away(at), await at.browser('Hanna Wilk', 'computer', { keys: old })];
  await asks(at, 'returns');
  await at.pass(12_000);
  await laptop.go('141');
  await laptop.press('30 days');
  await laptop.room('keys');
  const phone = await at.browser('Hanna Wilk');
  await phone.room('keys');
  const { key } = laptop.memory.get('me') as { key: string };
  await phone.press(phone.buttons().find((one) => one.act === 'ask-remove' && one.value === key)!);
  await phone.press('remove-key');
  await at.pass(12_000);
  for (const one of [phone, laptop]) await one.sight(false);
  await at.pass(10 * MINUTE);
  await phone.sight(true);
  assert.deepEqual([at.projects['returns']!.answers, page.calls], [[], []]);
  /** It counts among what waits, though. */
  await asks(at, 'money');
  await at.pass(GATHERED);
  assert.deepEqual(page.calls.map(({ item, waits }) => [item, waits]), [['142', 2]]);
});

test('a question that waits again after its agent answered the words calls nobody', async () => {
  const at = await house([]);
  const page = await away(at);
  const item = await asks(at, 'returns');
  await at.pass(GATHERED);
  assert.equal(page.calls.length, 1);
  const open = await at.browser('Hanna Wilk');
  await open.go(item);
  await open.answer('And what does the warehouse say?');
  await open.press('send');
  await at.pass(MINUTE);
  assert.ok(!open.state.given.waits.some((one: Item) => one.item === item));
  const { computer } = at.projects['returns']!;
  assert.equal((await computer.call('reply', { mark: `${item}/1`, words: 'It takes things back for 60 days.' }))!.ok, true);
  open.close();
  await at.pass(HOUR);
  assert.equal(page.calls.length, 1);
});

test('the number on the icon follows the page: with each answer, taking back and putting off, and it is the one that a call would bring', async () => {
  const at = await house(['mail']);
  const page = await away(at);
  const returns = await asks(at, 'returns');
  await asks(at, 'merge');
  await at.pass(GATHERED);
  const called = page.calls.at(-1)!;
  /** What the worker does with it. */
  page.notices.number = called.waits;
  assert.equal(called.waits, 3);
  await page.reload();
  await at.pass(SOON);
  assert.deepEqual([page.notices.number, page.notices.stands.length], [3, 3]);
  await page.go(returns);
  await page.press('30 days');
  assert.deepEqual([page.notices.number, page.notices.stands.includes(returns)], [2, false], 'at once, before the agent has it');
  await page.press('Take back');
  await at.pass(12_000);
  assert.equal(page.notices.number, 3);
  await page.go(returns);
  await page.press('Not now');
  await page.press('In an hour');
  await at.pass(12_000);
  assert.deepEqual([page.notices.number, page.notices.stands.includes(returns)], [2, false]);
  page.notices.number = 9;
  await at.pass(12_000);
  assert.equal(page.notices.number, 2, 'whatever another call has set meanwhile');
});

test('while the desk is not heard, or before the person is in, the page leaves the number alone', async () => {
  const at = await house(['mail', 'returns']);
  const page = await at.browser('Hanna Wilk');
  await at.pass(SOON);
  assert.equal(page.notices.number, 2);
  at.own.silent = true;
  await at.pass(3 * MINUTE);
  page.notices.number = 7;
  await page.event({ what: 'woke' });
  await at.pass(3 * MINUTE);
  assert.equal(page.notices.number, 7);
  at.own.silent = false;
  await at.pass(MINUTE);
  assert.equal(page.notices.number, 2);
  const stranger = await at.browser(null);
  stranger.notices.number = 5;
  await at.pass(MINUTE);
  assert.equal(stranger.notices.number, 5);
});

test('an answer given while nobody hears the desk, and one taken back there, leaves the number alone until the desk is heard', async () => {
  const at = await house(['mail', 'returns']);
  const page = await at.browser('Hanna Wilk');
  await at.pass(SOON);
  await page.go(ROW.returns);
  await at.pass(2_000);
  const signs = page.pressNow('30 days');
  await page.network(false);
  await signs;
  page.notices.number = 7;
  await page.press('Take back');
  assert.deepEqual([page.state.sending, waitingOf(page.state).length, page.notices.number], [[], 2, 7], 'the page counts one more, and cannot know what else has come');
  at.own.silent = true;
  await page.network(true);
  await at.pass(12_000);
  assert.deepEqual([page.state.network, page.state.desk, iconOf(page.state), page.notices.number], [true, 'silent', null, 7], 'and so it is with a network, while the desk is silent');
  at.own.silent = false;
  await at.pass(2 * MINUTE);
  assert.equal(page.notices.number, 2);
});

test('the number is the same whether the desk calls or the page counts: of nobody by name, of another person, put off, and a text that nobody can sign', async () => {
  const at = await house([]);
  const [hanna, omar] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind')];
  for (const page of [hanna, omar]) { await page.room('more'); await page.press(SWITCH); }
  for (const page of [hanna, omar]) page.close();
  await asks(at, 'returns');
  for (const whose of ['Hanna Wilk', 'Omar Lind']) await asks(at, 'merge', { for: whose });
  await asks(at, 'mail', { for: null });
  await at.pass(GATHERED);
  for (const page of [hanna, omar]) {
    const { waits } = page.calls.at(-1)!;
    await page.reload();
    await at.pass(SOON);
    assert.deepEqual([page.notices.number, waits > 0], [waits, true]);
  }
});
