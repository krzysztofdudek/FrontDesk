import assert from 'node:assert/strict';
import test from 'node:test';
import { agentsComputer } from '../../../sim/command.ts';
import { pairFor, request, type OpenHouse } from '../../../sim/house.ts';
import { answers as answersWith, answerTo, deviceOf, madeOn, moment } from '../../../sim/past-the-page.ts';
import { decision } from '../../../sim/worlds/agents-ask.ts';
import { twoAreas } from '../../../sim/worlds/two-areas.ts';
import { afterPeople, misfitIn, NO_PEOPLE } from '../../../src/people/offers.ts';
import { sumOf } from '../../../src/shared/domain/sum.ts';

const [SOON, MINUTE] = [2_000, 60_000];
/** A device at an open door, and what it hears there. */
async function knocks(at: OpenHouse, what: object, by: string | null = 'a new phone', door = 'first-key') {
  const { status, bytes } = (await at.ask(`${at.page}/${door}`, await request(door, what, at.clock.now(), by === null ? undefined : await pairFor(by))))!;
  return status === 200 ? JSON.parse(new TextDecoder().decode(bytes)) : status;
}
const digitsWaitUntil = async (at: OpenHouse) => (await at.own.desk.health()).digits;
/** A desk for two areas whose settings let Studio print the digits, with Hanna on it, and the command on each of its computers. */
async function sitting() {
  const { at, ...its } = await twoAreas({ 'first-keys': ['Studio'] });
  const hanna = await at.browser('Hanna Wilk');
  const on = (called: string) => agentsComputer({ called, desk: { ask: at.own.ask, clock: at.clock }, thread: null });
  const studio = on('Studio');
  const prints = async (...words: string[]) => { const { code, says } = await studio.types('first-key', ...words); return { code, says, digits: /  (\d{4} \d{4})  /.exec(says)?.[1]?.replace(' ', '') ?? '' }; };
  return { at, ...its, hanna, on, prints };
}
const peopleOf = (at: OpenHouse): typeof NO_PEOPLE => at.own.disk.files.get('desk/people.jsonl')!.split('\n').filter(Boolean).map((line) => JSON.parse(line)).reduce((one, line) => afterPeople(one, line), NO_PEOPLE);
const wrongOf = (digits: string) => `${digits.slice(0, 7)}${(Number(digits[7]) + 1) % 10}`;

test('while somebody runs the page the command says since when and changes nothing, and with --again all their keys are gone at once and eight digits let one new key in', async () => {
  const { at, hanna, attic, prints } = await sitting();
  const { item } = (await attic.ask(decision(), { project: 'Recipes' }))!;
  await at.pass(SOON);
  await answersWith(at, hanna, 'an-answer-of-hers-1', answerTo(at, hanna, `${item}`), `${item}`);
  await at.pass(MINUTE);
  const before = at.own.disk.files.get('desk/people.jsonl');
  const { key: old } = hanna.memory.get('me') as { key: string };
  assert.deepEqual(await prints(), { code: 1, digits: '', says: 'Somebody has run this page since 2026-10-01 13:45, with 1 key. Nothing was changed.\nTo take away all keys and begin again: front-desk first-key --again' });
  assert.deepEqual([at.own.disk.files.get('desk/people.jsonl'), await digitsWaitUntil(at)], [before, null]);
  const { code, says, digits } = await prints('--again');
  assert.equal(code, 0);
  assert.match(says, /^The key made at 2026-10-01 13:45 is taken away\. It had given one answer\.\nattic\.hanna\.example:8443  \d{4} \d{4}  \d\d:\d\d\n\nOn each computer that acts by their answers that key counts until it is ended there, with their own words:\nfront-desk distrust( \d{4}){5} --quotes "\.\.\."$/);
  /** Its devices read nothing any more and hear why, and nothing that it signs is taken. */
  assert.deepEqual((await hanna.asks('look', {}))!.said, { door: { kind: 'taken', at: at.clock.now(), from: null } });
  assert.equal((await hanna.asks('hand-in', { do: 'wait-for-device' }))!.status, 404);
  /** The digits stand nowhere in what the desk keeps. */
  assert.ok(![...at.own.disk.files.values()].some((text) => text.includes(digits)));
  assert.deepEqual(await knocks(at, { digits: wrongOf(digits) }), { refused: 'other-digits', left: 4 });
  assert.deepEqual([await knocks(at, { digits }), await knocks(at, { digits }, null)], [{ person: 'Hanna Wilk' }, 404]);
  assert.equal(await knocks(at, {}, 'a new phone', 'look'), 404);
  const key = await madeOn(at, 'a new phone');
  assert.equal(await knocks(at, { digits, key }, 'another phone'), 404);
  assert.deepEqual(await knocks(at, { digits, key }), { person: 'Hanna Wilk' });
  /** The answer was lost on the way, and the phone asks once more. Nobody else can. */
  assert.deepEqual([await knocks(at, { digits, key }), await knocks(at, { digits }), await digitsWaitUntil(at)], [{ person: 'Hanna Wilk' }, 404, null]);
  for (const own of [await madeOn(at, 'a stranger'), { ...key, device: await deviceOf('a stranger') }]) assert.equal(await knocks(at, { digits, key: own }, 'a stranger'), 404);
  const { look } = await knocks(at, {}, 'a new phone', 'look');
  assert.deepEqual([look.you.name, look.keys.filter(({ ended }: { ended: unknown }) => ended === null).map(({ id }: { id: string }) => id)], ['Hanna Wilk', [key.made.id]]);
  /** What is said now is about the new key alone. */
  assert.match((await prints()).says, /^Somebody has run this page since \d\d:\d\d, with 1 key\./);
  const told = (await attic.call('round', { counts: [], doubt: null, working: null }))!['keys'] as { entry: { id: string; until: string | null; ended?: unknown } }[];
  assert.deepEqual(told.filter(({ entry }) => [old, key.made.id].includes(entry.id)).map(({ entry }) => [entry.id, entry.until, entry.ended]), [[old, null, undefined], [key.made.id, null, undefined]]);
});

test('an answer that no computer has fetched yet does not go out once its key was taken away', async () => {
  const { at, hanna, studio, prints } = await sitting();
  const asks = async (short: string) => { const { item } = (await studio.ask(decision({ short })))!; await at.pass(SOON); await answersWith(at, hanna, `an-answer-to-${short}`, answerTo(at, hanna, `${item}`), `${item}`); };
  studio.silent = true;
  await asks('One-of-hers');
  await at.pass(MINUTE);
  /** The second one is still in her hand. */
  await asks('Two-of-hers');
  assert.equal((await prints('--again')).code, 0);
  studio.silent = false;
  await at.pass(2 * MINUTE);
  assert.deepEqual(studio.got, []);
});

test('five wrong tries end the digits, and so do fifteen minutes and newer digits, over a restart too', async () => {
  const { at, prints } = await sitting();
  const { digits } = await prints('--again');
  for (const left of [4, 3]) assert.deepEqual(await knocks(at, { digits: wrongOf(digits) }, `phone ${left}`), { refused: 'other-digits', left });
  await at.own.start();
  for (const left of [2, 1, 0]) assert.deepEqual(await knocks(at, { digits: wrongOf(digits) }), { refused: 'other-digits', left });
  assert.deepEqual([await knocks(at, { digits }), await digitsWaitUntil(at)], [404, null]);
  /** Nobody runs the page now, so the next ones come without --again, and say once more what is gone. */
  const next = await prints();
  assert.match(next.says, /^The key made at 2026-10-01 13:45 is taken away\. It had answered nothing\.\n/);
  assert.equal(await digitsWaitUntil(at), new Date(Date.parse(at.clock.now()) + 15 * MINUTE).toISOString());
  const newer = await prints();
  assert.deepEqual([await knocks(at, { digits: next.digits }), await knocks(at, { digits: newer.digits })], [{ refused: 'other-digits', left: 4 }, { person: 'Hanna Wilk' }]);
  await at.pass(15 * MINUTE);
  assert.deepEqual([await knocks(at, { digits: newer.digits }), await digitsWaitUntil(at)], [404, null]);
});

test('no other computer prints them, of whatever area, and nothing of the desk is said to it', async () => {
  const { at, on, attic, mill } = await sitting();
  for (const name of ['Attic', 'Mill']) {
    const { code, says } = await on(name).types('first-key', '--again');
    assert.deepEqual([code, /^This computer does not print the digits for a first key\./.test(says)], [1, true], says);
  }
  for (const one of [attic, mill]) assert.equal((await one.call('first-key', { digits: sumOf('48219035'), again: true }))!.refused, 'not-yours');
  assert.equal(await digitsWaitUntil(at), null);
  /** Nor does a desk whose settings name none. */
  const { studio } = await twoAreas();
  assert.equal((await studio.call('first-key', { digits: sumOf('48219035'), again: true }))!.refused, 'not-yours');
});

test('digits whose answer was lost are typed anew, and what went with the first ones is said then', async () => {
  const { at, prints } = await sitting();
  at.own.loses.add('computer');
  assert.equal((await prints('--again')).code, 4);
  at.own.loses.clear();
  const { code, says, digits } = await prints('--again');
  assert.deepEqual([code, says.split('\n')[0]], [0, 'The key made at 2026-10-01 13:45 is taken away. It had answered nothing.']);
  assert.deepEqual(await knocks(at, { digits }), { person: 'Hanna Wilk' });
});

test('a key comes in with the digits only when it was made on this page a moment ago, for the device that brings it', async () => {
  const { at, prints } = await sitting();
  const { digits } = await prints('--again');
  const good = await madeOn(at, 'a new phone');
  assert.equal(await knocks(at, { digits, key: { ...good, device: await deviceOf('another phone') } }), 404);
  assert.deepEqual(await knocks(at, { digits, key: await madeOn(at, 'a new phone', { from: moment(at, -3600) }) }), { refused: 'too-late' });
  assert.equal(await knocks(at, { digits, key: { made: 'nothing' } }), 404);
  assert.deepEqual(await knocks(at, { digits, key: good }), { person: 'Hanna Wilk' });
});

test('a desk whose first key came by the digits does not begin under another address, for that key opens nothing there and no digits would come', async () => {
  const { at, prints } = await sitting();
  const { digits } = await prints('--again');
  assert.deepEqual(await knocks(at, { digits, key: await madeOn(at, 'a new phone') }), { person: 'Hanna Wilk' });
  const book = peopleOf(at);
  const all = [{ person: book.people.get('Hanna Wilk')!, keys: [] }];
  const first = book.keys.find((one) => one.first)!;
  const [here, there] = [{ site: first.entry.site, pages: first.entry.pages }, { site: first.entry.site, pages: ['https://mill.hanna.example'] }];
  assert.equal(misfitIn(book, all, here, true), null);
  for (const printsDigits of [true, false]) {
    const one = misfitIn(book, all, there, printsDigits);
    assert.deepEqual([one?.why, one?.before, one?.path], ['other-address', first.entry.pages[0], ['address']]);
  }
});

test('when whoever ran the page has left and nobody else has a key, the desk stays shut to every key that comes without the digits', async () => {
  const { at, prints } = await sitting();
  const book = peopleOf(at);
  const hanna = { person: book.people.get('Hanna Wilk')!, keys: book.keys.filter(({ person }) => person === 'Hanna Wilk').map(({ entry, about }) => ({ entry, about })) };
  const omar = { person: { name: 'Omar Lind', runsThePage: false, projects: [], areas: ['Home'] }, keys: [] };
  at.own.disk.files.delete('desk/people.jsonl');
  /** Nobody is new when she goes: he was named beside her before. */
  for (const settled of [[hanna, omar], [{ ...omar, person: { ...omar.person, runsThePage: true } }]]) { at.own.settled = settled; await at.own.start(); }
  assert.equal(peopleOf(at).people.get('Hanna Wilk')!.runsThePage, false);
  const key = await madeOn(at, 'a new phone');
  for (const what of [{ key }, { digits: '00000000', key }, { digits: '', key }]) assert.equal(await knocks(at, what), 404);
  assert.equal(await knocks(at, {}, 'a new phone', 'look'), 404);
  /** Only somebody at the computer that the settings name opens it. */
  const { digits } = await prints();
  assert.deepEqual(await knocks(at, { digits, key }), { person: 'Omar Lind' });
});

test('a desk that nobody can open begins when a computer may print the digits, and keeps the key that came by them at the next start', async () => {
  const { at, prints } = await sitting();
  const { person } = { person: { name: 'Hanna Wilk', runsThePage: true, projects: [], areas: ['Home', 'Halden'] } };
  at.own.disk.files.delete('desk/people.jsonl');
  at.own.settled = [{ person, keys: [] }];
  await at.own.start();
  const { code, says, digits } = await prints();
  assert.deepEqual([code, says.split('\n').length], [0, 1]);
  const key = await madeOn(at, 'a new phone');
  assert.deepEqual(await knocks(at, { digits, key }), { person: 'Hanna Wilk' });
  await at.own.start();
  assert.equal((await knocks(at, {}, 'a new phone', 'look')).look.you.name, 'Hanna Wilk');
});
