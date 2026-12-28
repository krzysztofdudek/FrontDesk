import assert from 'node:assert/strict';
import test from 'node:test';
import { house } from '../../../sim/worlds/hanna-house.ts';
import { readDesk } from '../../../src/people/forms/desk.ts';
import { afterPeople, misfitIn, NO_PEOPLE, writePeople } from '../../../src/people/offers.ts';
import { misfit } from '../../../src/words/typed/service.ts';
import saved from '../../saved/people/desk/1.json' with { type: 'json' };

const read = readDesk(JSON.stringify(saved));
const [people, PEOPLE] = [read.ok ? read.value.people : [], 'desk/people.jsonl'];
const [hanna, omar] = people as [typeof people[number], typeof people[number]];
/** The desk starts with these people in its settings, and nobody is here yet unless `keeps` says so. */
async function starting() {
  const at = await house([]);
  const written = () => (at.disk.files.get(PEOPLE) ?? '').split('\n').filter(Boolean).map((line) => JSON.parse(line));
  const starts = async (settled: typeof people) => { at.own.settled = settled; await at.own.start(); return written(); };
  return { at, written, starts, kinds: () => written().map(({ kind }) => kind) };
}

test('at the first start whoever the settings name comes in with their keys, and at the next one nothing is written again', async () => {
  const { at, starts } = await starting();
  at.disk.files.delete(PEOPLE);
  const first = await starts(people);
  assert.deepEqual(first.map(({ kind, person }) => [kind, person?.name ?? person]), [['key', 'Hanna Wilk'], ['key', 'Hanna Wilk'], ['person', 'Hanna Wilk'], ['person', 'Omar Lind']]);
  assert.deepEqual(first[0].entry, hanna.keys[0]?.entry);
  assert.deepEqual(await starts(people), first);
});

test('a start that was cut between two keys brings in the rest, each once', async () => {
  const { at, starts, written } = await starting();
  at.disk.files.delete(PEOPLE);
  const all = await starts(people);
  for (const left of [1, 2]) {
    at.disk.files.set(PEOPLE, all.slice(0, left).map((line) => `${JSON.stringify(line)}\n`).join(''));
    await starts(people);
    assert.deepEqual(written().map(({ at: _, ...line }) => line), all.map(({ at: _, ...line }) => line), `${left}`);
  }
});

test('a desk whose settings bring other keys than at its first start does not begin, writes nothing, and says what to do', async () => {
  const { at, starts, written } = await starting();
  at.disk.files.delete(PEOPLE);
  await starts(people);
  const before = at.disk.files.get(PEOPLE);
  const book = written().reduce((one, line) => afterPeople(one, line), NO_PEOPLE);
  const [phone, laptop] = hanna.keys as [typeof hanna.keys[number], typeof hanna.keys[number]];
  const other = { ...phone, entry: { ...phone.entry, id: 'b3RoZXI', public: laptop.entry.public } };
  const place = { site: phone.entry.site, pages: phone.entry.pages };
  const added = [{ ...hanna, keys: [other, ...hanna.keys] }, omar];
  const moved = { site: place.site, pages: ['https://mill.hanna.example'] };
  const cases: readonly (readonly [string, typeof people, typeof place, RegExp])[] = [
    ['other-key', [{ ...hanna, keys: [other, { ...phone, entry: { ...phone.entry, public: laptop.entry.public } }, laptop] }, omar], place, /has another public half/],
    ['left-out', [{ ...hanna, keys: [laptop] }, omar], place, /the key "Phone" of Hanna Wilk is missing, and would open the page all the same/],
    ['other-key', [{ ...hanna, keys: [{ ...phone, entry: { ...phone.entry, public: laptop.entry.public } }, laptop] }, omar], place, /has another public half/],
    ['other-person', [{ ...hanna, person: { ...hanna.person, name: 'Hanna Wilck' } }, omar], place, /stands under Hanna Wilck and belongs to Hanna Wilk since the first start/],
    ['other-address', people, moved, /the keys of Hanna Wilk came in for https:\/\/attic\.hanna\.example:8443 and open no other page\. .*front-desk first-key --again/],
    ['no-key', [{ ...hanna, person: { ...hanna.person, runsThePage: false } }, { ...omar, person: { ...omar.person, runsThePage: true } }], place, /Omar Lind runs the page and has no key that opens it at this address/],
  ];
  for (const [why, all, address, says] of cases) {
    const one = misfitIn(book, all, address, false);
    assert.equal(one?.why, why);
    const told = misfit('desk.json', 7, one!);
    assert.match(told, says);
    assert.match(told, /^desk\.json, line 7: .*\. Nothing was started\.$/);
    if (address === place) { await assert.rejects(starts(all), /misfit/, why); assert.equal(at.disk.files.get(PEOPLE), before, why); }
  }
  assert.deepEqual([misfitIn(book, people, place, false), misfitIn(book, added, moved, false)?.why], [null, 'other-address']);
});

test('a desk does not begin at another address either when only somebody beside the one who runs the page would stand before it closed', async () => {
  const { at, starts, written } = await starting();
  at.disk.files.delete(PEOPLE);
  const [phone, laptop] = hanna.keys as [typeof hanna.keys[number], typeof hanna.keys[number]];
  const [place, moved] = [phone.entry.pages, ['https://mill.hanna.example']];
  const both = { ...phone, entry: { ...phone.entry, pages: [...place, ...moved] } };
  const all = [{ ...hanna, keys: [both] }, { ...omar, keys: [laptop] }];
  await starts(all);
  const book = written().reduce((one, line) => afterPeople(one, line), NO_PEOPLE);
  const says = (pages: readonly string[]) => { const one = misfitIn(book, all, { site: phone.entry.site, pages }, false); return one && [one.why, one.person, one.before]; };
  assert.deepEqual([says(place), says(moved)], [null, ['other-address', 'Omar Lind', place[0]]]);
});

test('a key that is added to the settings of somebody who is here never comes in, and the desk begins all the same and says so', async () => {
  const { at, starts, written } = await starting();
  at.disk.files.delete(PEOPLE);
  const first = await starts(people);
  const book = written().reduce((one, line) => afterPeople(one, line), NO_PEOPLE);
  const phone = hanna.keys[0]!;
  const other = { about: { ...phone.about, name: 'New phone' }, entry: { ...phone.entry, id: 'b3RoZXI' } };
  const added = [{ ...hanna, keys: [...hanna.keys, other] }, omar];
  /** Also when they lost every right meanwhile, for they are no new person. */
  for (const settled of [added, [omar, { ...hanna, person: { ...hanna.person, projects: ['Depots'] }, keys: added[0]!.keys }]]) await starts(settled);
  assert.deepEqual(written().filter(({ kind }) => kind === 'key'), first.filter(({ kind }) => kind === 'key'));
  const one = misfitIn(book, added, { site: phone.entry.site, pages: phone.entry.pages }, false);
  assert.deepEqual([one?.why, one?.path], ['new-key', ['people', 0, 'keys', hanna.keys.length]]);
  assert.match(misfit('desk.json', 7, one!), /^desk\.json, line 7: the key "New phone" of Hanna Wilk was not there at the first start of this desk, and none comes in later, so it opens nothing\. Take it out again, and add the device on the page: More, Your keys, Add a device\.$/);
});

test('a page moves for good once all keys have ended at the old address: the desk begins at the new one and waits for a first key', async () => {
  const { at, starts, written } = await starting();
  at.disk.files.delete(PEOPLE);
  await starts(people);
  const lines = written();
  const phone = hanna.keys[0]!;
  const moved = { site: phone.entry.site, pages: ['https://mill.hanna.example'] };
  const book = lines.reduce((one, line) => afterPeople(one, line), NO_PEOPLE);
  const digits = { kind: 'digits', at: at.clock.now(), person: 'Hanna Wilk', sum: '0'.repeat(64), until: at.clock.now(), taken: hanna.keys.map(({ entry }) => entry.id), call: { on: 'Attic', id: 'first', sum: '0'.repeat(64) } };
  const ended = afterPeople(book, digits as Parameters<typeof afterPeople>[1]);
  assert.deepEqual([misfitIn(book, people, moved, true)?.why, misfitIn(ended, people, moved, true)?.why, misfitIn(ended, people, moved, false)?.why], ['other-address', 'no-key-yet', 'no-key']);
});

test('a person put in the place of another in one change keeps the desk from its start, for they would lose every right without a word', async () => {
  const { at, starts, written } = await starting();
  at.disk.files.delete(PEOPLE);
  await starts(people);
  const before = at.disk.files.get(PEOPLE);
  const book = written().reduce((one, line) => afterPeople(one, line), NO_PEOPLE);
  const phone = hanna.keys[0]!;
  const place = { site: phone.entry.site, pages: phone.entry.pages };
  const fresh = { about: { ...phone.about, name: 'New phone' }, entry: { ...phone.entry, id: 'b3RoZXI' } };
  const spelt = (keys: typeof hanna.keys) => ({ ...hanna, person: { ...hanna.person, name: 'Hanna Wilck' }, keys });
  /** Also without a key, where a computer could print the digits for a first one. */
  for (const keys of [[fresh], []]) for (const all of [[spelt(keys), omar], [omar, spelt(keys)]]) {
    const one = misfitIn(book, all, place, true);
    assert.deepEqual([one?.why, one?.path], ['replaced', ['people', all.findIndex(({ person }) => person.name === 'Hanna Wilck'), 'name']]);
    assert.equal(misfit('desk.json', 7, one!), 'desk.json, line 7: Hanna Wilk is no longer named, and Hanna Wilck is new. If that is the same person, write Hanna Wilk again. If it is somebody else, name both and start the desk once, and then take Hanna Wilk out. Nothing was started.');
    await assert.rejects(starts(all), /misfit/);
    assert.equal(at.disk.files.get(PEOPLE), before);
  }
  /** Omar has no key, so nobody loses a way in, and whoever comes beside the others takes no place. */
  const zoe = { ...omar, person: { ...omar.person, name: 'Zo\u00eb Falk' } };
  assert.deepEqual([misfitIn(book, [hanna, zoe], place, false), misfitIn(book, [hanna, omar, zoe], place, false)], [null, null]);
});

test('the way through two starts goes to its end: the new person runs the page, and the one who left has no right any more', async () => {
  const { at, starts, written } = await starting();
  at.disk.files.delete(PEOPLE);
  await starts(people);
  const phone = hanna.keys[0]!;
  const place = { site: phone.entry.site, pages: phone.entry.pages };
  const next = { ...hanna, person: { ...hanna.person, name: 'Zo\u00eb Falk' }, keys: [{ about: phone.about, entry: { ...phone.entry, id: 'b3RoZXI' } }] };
  const rights = () => { const { people: all } = written().reduce((one, line) => afterPeople(one, line), NO_PEOPLE) as typeof NO_PEOPLE; return [...all.values()].map(({ name, runsThePage, projects, areas }) => [name, runsThePage, projects.length + areas.length > 0]); };
  await starts([{ ...hanna, person: { ...hanna.person, runsThePage: false } }, next, omar]);
  assert.deepEqual(rights(), [['Hanna Wilk', false, true], ['Omar Lind', false, true], ['Zo\u00eb Falk', true, true]]);
  await starts([next, omar]);
  assert.deepEqual(rights(), [['Hanna Wilk', false, false], ['Omar Lind', false, true], ['Zo\u00eb Falk', true, true]]);
  /** Whoever left long ago stands in nobody's way. */
  const later = written().reduce((one, line) => afterPeople(one, line), NO_PEOPLE);
  assert.equal(misfitIn(later, [next, omar, { ...omar, person: { ...omar.person, name: 'Ida Holm' } }], place, false), null);
});

test('a desk does not begin when nobody could come in, for no key comes in later', async () => {
  const { at, starts } = await starting();
  at.disk.files.delete(PEOPLE);
  await assert.rejects(starts([{ ...hanna, keys: [] }, omar]), /misfit/);
  assert.equal(at.disk.files.get(PEOPLE), undefined);
});

test('a key that has ended may go out of the settings, or stay there', async () => {
  const { at, written, starts } = await starting();
  at.disk.files.delete(PEOPLE);
  await starts(people);
  const [phone, laptop] = hanna.keys as [typeof hanna.keys[number], typeof hanna.keys[number]];
  at.disk.files.set(PEOPLE, `${at.disk.files.get(PEOPLE)}${writePeople({ kind: 'end', at: at.clock.now(), key: laptop.entry.id, end: { form: 'front-desk end 1', person: 'Hanna Wilk', key: laptop.entry.id, by: phone.entry.id, at: at.clock.now(), signed: { key: phone.entry.id, proof: { authenticatorData: 'x', clientDataJSON: 'x', signature: 'x' }, session: null } } })}\n`);
  const before = written().length;
  await starts(people);
  await starts([{ ...hanna, keys: [phone] }, omar]);
  assert.equal(written().length, before);
});

test('who may see what stands in the settings: a change counts from the next start on, and whoever is named no more sees nothing', async () => {
  const { at, starts } = await starting();
  at.disk.files.delete(PEOPLE);
  await starts(people);
  const more = await starts([hanna, { ...omar, person: { ...omar.person, projects: ['Depots'] } }]);
  assert.deepEqual(more.at(-1).person, { ...omar.person, projects: ['Depots'] });
  /** What changes for somebody with keys brings none of them in anew. */
  const own = await starts([{ ...hanna, person: { ...hanna.person, projects: ['Depots'] } }, { ...omar, person: { ...omar.person, projects: ['Depots'] } }]);
  assert.deepEqual(own.slice(more.length).map(({ kind }) => kind), ['person']);
  const less = await starts([hanna]);
  assert.deepEqual(less.at(-1).person, { name: 'Omar Lind', runsThePage: false, projects: [], areas: [] });
  assert.equal((await starts([hanna])).length, less.length);
});
