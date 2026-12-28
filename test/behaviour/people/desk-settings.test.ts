import assert from 'node:assert/strict';
import test from 'node:test';
import { opensWith, readDesk } from '../../../src/people/forms/desk.ts';
import { badDesk } from '../../../src/words/typed/service.ts';
import saved from '../../saved/people/desk/1.json' with { type: 'json' };
import withCopies from '../../saved/people/desk/1-copies.json' with { type: 'json' };

type Settings = typeof saved;
const NEEDED = ['form', 'desk', 'address', 'network', 'port', 'areas', 'computers', 'people'];
/** The settings with one thing in them changed, as somebody writes them: each field on a line of its own. */
const changed = (change: (one: any) => void) => { const one = structuredClone(saved); change(one); return JSON.stringify(one, null, 2); };
/** What the file says on the line that is named. */
const lineIn = (text: string, line: number | null) => text.split('\n')[(line ?? 0) - 1]?.trim();

test('the settings of a desk say what is apart, who may ask and what each may do beside that, and whose keys count', () => {
  const read = readDesk(changed(() => {}));
  assert.ok(read.ok);
  const { value } = read;
  assert.deepEqual([value.name, value.address, value.network, value.port], ['attic', 'https://attic.hanna.example:8443', 'hanna.example', 4600]);
  assert.deepEqual(value.areas, [{ name: 'Home', first: 1001, coordinator: { on: 'Attic', title: 'Returns portal • Lead' } }, { name: 'Halden', first: 90001, coordinator: null }]);
  assert.deepEqual([value.confirms, value.answers, value.alarms, value.firstKeys], [[{ computer: 'Depot', area: 'Home' }], ['Attic'], ['Attic', 'Studio'], ['Attic']]);
  const [hanna, omar] = value.people;
  assert.deepEqual([hanna?.person.runsThePage, omar?.person.runsThePage, omar?.person.projects], [true, false, ['Returns portal']]);
  /** A key belongs to the name of the network, however the server in it is called, and signs at this address alone. */
  assert.deepEqual(hanna?.keys.map(({ entry: { site, pages, until } }) => [site, pages, until]), [['hanna.example', [value.address], null], ['hanna.example', [value.address], null]]);
  const named = readDesk(changed((one) => { one.people[0].keys[0].site = 'hanna.example'; }));
  assert.deepEqual(named, read);
});

test('whatever is missing closes: without a field that is needed nothing starts, and without another one nobody may do more', () => {
  for (const name of Object.keys(saved)) {
    const read = readDesk(changed((one) => { delete one[name]; }));
    if (NEEDED.includes(name)) assert.deepEqual(read, { ok: false, why: 'missing', field: name, line: 1 }, name);
    else if (name === 'moves') assert.deepEqual(read.ok && read.value.passedOver, []);
    else assert.deepEqual(read.ok && read.value[(name === 'first_keys' ? 'firstKeys' : name) as 'answers'], [], name);
  }
  for (const [name, change] of Object.entries({
    'computers.2.area': (one: Settings) => { delete (one.computers[1] as { area?: string }).area; }, 'areas.1.first': (one: Settings) => { delete (one.areas[0] as { first?: number }).first; },
    'areas.1.coordinator.on': (one: Settings) => { delete (one.areas[0]!.coordinator as { on?: string }).on; }, 'people.1.runs_the_page': (one: Settings) => { delete (one.people[0] as { runs_the_page?: boolean }).runs_the_page; },
    'people.1.keys.2.from': (one: Settings) => { delete (one.people[0]!.keys[1] as { from?: string }).from; },
  })) { const read = readDesk(changed(change)); assert.deepEqual(!read.ok && [read.why, read.field], ['missing', name]); }
  for (const [engine, reads] of [[undefined, null], [null, null], [{ program: 'lease' }, { program: 'lease', given: [] }], [{ program: '/opt/lease', given: ['--quiet'] }, { program: '/opt/lease', given: ['--quiet'] }]] as const) {
    const read = readDesk(changed((one) => { one.engine_room = engine; }));
    assert.deepEqual(read.ok && read.value.engineRoom, reads);
  }
  /** What an earlier version asked for closes nothing, whatever stands in it, and whoever starts the desk hears of it. */
  for (const [from, named] of [[undefined, []], [null, ['moves', 'answers_from']], ['2026-12-28T08:00:00Z', ['moves', 'answers_from']], [['Mill', 7], ['moves', 'answers_from']]] as const) {
    const read = readDesk(changed((one) => { one.moves = from; one.answers_from = from; }));
    assert.deepEqual(read.ok && read.value.passedOver, named);
  }
  const alone = readDesk(changed((one) => { delete one.areas[0].coordinator; }));
  assert.equal(alone.ok && alone.value.areas[0]?.coordinator, null);
});

test('a field, a computer or an area that nobody knows closes, and the line is named on which it stands', () => {
  const cases: readonly (readonly [(one: any) => void, string, string, RegExp])[] = [
    [(one) => { one.allarms = ['Attic']; }, 'unknown-field', 'allarms', /^"allarms"/],
    [(one) => { one.computers[1].aera = 'Home'; }, 'unknown-field', 'computers.2.aera', /^"aera"/],
    [(one) => { one.people[0].keys[1].pages = ['https://attic.hanna.example']; }, 'unknown-field', 'people.1.keys.2.pages', /^"pages"/],
    [(one) => { one.areas[0].coordinator.at = 'x'; }, 'unknown-field', 'areas.1.coordinator.at', /^"at"/],
    [(one) => { one.confirms[0].form = 1; }, 'unknown-field', 'confirms.1.form', /^"form"/],
    ...([[{}, 'missing', 'program'], [{ program: '' }, 'no-program', 'program'], [{ program: '--all' }, 'no-program', 'program'], [{ program: 'lease', given: 'status' }, 'no-list', 'given'], [{ program: 'lease', shell: true }, 'unknown-field', 'shell']] as const).map(([engine, why, field]) => [(one: any) => { one.engine_room = engine; }, why, `engine_room.${field}`, why === 'missing' ? /^"engine_room"/ : new RegExp(`^"${field}"`)] as const),
    [(one) => { one.computers[1].area = 'Hom'; }, 'unknown-area', 'computers.2.area', /^"area": "Hom"/],
    [(one) => { one.confirms[0].area = 'home'; }, 'unknown-area', 'confirms.1.area', /^"area": "home"/],
    [(one) => { one.people[1].areas = ['Home', 'Haldn']; }, 'unknown-area', 'people.2.areas.2', /^"Haldn"/],
    [(one) => { one.confirms[0].computer = 'Mill'; }, 'unknown-computer', 'confirms.1.computer', /^"computer": "Mill"/],
    [(one) => { one.areas[0].coordinator.on = 'Mill'; }, 'unknown-computer', 'areas.1.coordinator.on', /^"on": "Mill"/],
    [(one) => { one.areas[0].coordinator.on = 'Depot'; }, 'other-area', 'areas.1.coordinator.on', /^"on": "Depot"/],
    ...['answers', 'alarms', 'first_keys'].map((right) => [(one: any) => { one[right].push('Mill'); }, 'unknown-computer', `${right}.${saved[right as 'alarms'].length + 1}`, /^"Mill"/] as const),
    [(one) => { one.computers[2].name = 'Studio'; }, 'twice', 'computers.3.name', /^"name": "Studio"/],
    [(one) => { one.computers[2].key = one.computers[0].key; }, 'twice', 'computers.3.key', /^"key"/],
    [(one) => { one.areas[1].first = 1001; }, 'twice', 'areas.2.first', /^"first": 1001/],
    [(one) => { one.areas[1].name = 'Home'; }, 'twice', 'areas.2.name', /^"name": "Home"/],
    [(one) => { one.people[1].name = 'Hanna Wilk'; }, 'twice', 'people.2.name', /^"name"/],
    [(one) => { one.people[1].keys = [one.people[0].keys[0]]; }, 'twice', 'people.2.keys.1.id', /^"id"/],
    [(one) => { one.people[1].runs_the_page = true; }, 'not-one-runs-the-page', 'people', /^"people"/],
    [(one) => { one.people[0].runs_the_page = false; }, 'not-one-runs-the-page', 'people', /^"people"/],
    [(one) => { one.people[0].runs_the_page = 'yes'; }, 'no-yes-or-no', 'people.1.runs_the_page', /^"runs_the_page"/],
    [(one) => { one.people[0].keys[0].public = one.computers[0].key; }, 'no-key', 'people.1.keys.1', /^\{/],
    [(one) => { one.people[0].keys[1].site = 'attic.hanna.example'; }, 'other-site', 'people.1.keys.2.site', /^"site"/],
    [(one) => { one.people[0].keys[1].site = 'https://hanna.example'; }, 'no-network', 'people.1.keys.2.site', /^"site"/],
    [(one) => { one.people[0].keys[0].from = '2026-12-01'; }, 'no-hour', 'people.1.keys.1.from', /^"from"/],
    [(one) => { one.computers[0].key = 'x'; }, 'no-computer-key', 'computers.1.key', /^"key": "x"/],
    [(one) => { one.computers[0].key = 'x'; one.computers[0].area = 'key'; }, 'no-computer-key', 'computers.1.key', /^"key": "x"/],
    [(one) => { one.address = 'http://attic.hanna.example'; }, 'no-address', 'address', /^"address"/],
    [(one) => { one.address = 'https://attic.other.example'; }, 'no-network', 'network', /^"network"/],
    [(one) => { one.network = 'attic.hanna.example'; }, 'no-network', 'network', /^"network"/],
    [(one) => { [one.address, one.network] = ['https://attic.example', 'example']; }, 'one-word', 'network', /^"network"/],
    [(one) => { one.port = 0; }, 'no-port', 'port', /^"port"/],
    ...['http://localhost:4610/', 'http://localhost', 'http://localhost.example.com:4610', 'http://127.0.0.1:4610', 'http://[::1]:4610', 'http://hanna@localhost:4610'].map((address) => [(one: any) => { Object.assign(one, { address, network: 'localhost', port: 4610 }); }, 'no-address', 'address', /^"address"/] as const),
    ...['https://localhost:4610', 'http://localhost:4610'].map((address) => [(one: any) => { Object.assign(one, { address, port: 4610 }); }, 'no-network', 'network', /^"network"/] as const),
    [(one) => { Object.assign(one, { address: 'https://localhost:4610', network: 'localhost', port: 4610 }); }, 'no-network', 'network', /^"network"/],
    [(one) => { Object.assign(one, { address: 'http://localhost:4610', network: 'localhost' }); }, 'other-port', 'port', /^"port"/],
    [(one) => { Object.assign(one, { address: 'http://localhost:4610', network: 'localhost', port: 4610 }); }, 'only-one', 'computers.2', /^\{/],
    [(one) => { one.form = 2; }, 'unknown-form', 'form', /^"form"/],
    [(one) => { one.alarms = 'Attic'; }, 'no-list', 'alarms', /^"alarms"/],
    [(one) => { one.computers[0] = 'Attic'; }, 'no-object', 'computers.1', /^"Attic"/],
  ];
  for (const [change, why, field, there] of cases) {
    const text = changed(change);
    const read = readDesk(text);
    assert.ok(!read.ok, field);
    assert.deepEqual([read.why, read.field], [why, field]);
    assert.match(lineIn(text, read.line) ?? '', there, field);
    assert.match(badDesk('desk.json', read), new RegExp(`^desk\\.json, line ${read.line}: "${field.replaceAll('.', '\\.')}" .*\\. Nothing was started\\.$`));
  }
});

test('the settings say which areas a person sees: without a word every one for whoever runs the page, and that of the page alone for everybody else', () => {
  const open = (change: (one: any) => void) => { const read = readDesk(changed(change)); return read.ok && read.value.people.map(({ person }) => person.areas); };
  assert.deepEqual(open(() => {}), [['Home', 'Halden'], ['Home']]);
  assert.deepEqual(open((one) => { one.people[0].areas = ['Halden']; one.people[1].areas = ['Halden', 'Home']; }), [['Halden'], ['Halden', 'Home']]);
  assert.deepEqual(open((one) => { one.people[0].areas = []; one.people[1].areas = []; }), [[], []]);
});

test('a desk for one computer alone stands at http://localhost, with its own port and without a certificate', () => {
  for (const [address, port] of [['http://localhost:4710', 4710]] as const) {
    const read = readDesk(changed((one) => { Object.assign(one, { address, network: 'localhost', port, computers: one.computers.slice(0, 1), confirms: [], alarms: [] }); for (const { keys } of one.people) for (const key of keys) delete key.site; }));
    assert.ok(read.ok, JSON.stringify(read));
    const { site, pages } = opensWith(read.value);
    assert.deepEqual([site, pages, read.value.people[0]?.keys[0]?.entry.pages], ['localhost', [address], [address]]);
  }
});

test('a text that is no object of JSON opens nothing, whatever stands in it', () => {
  for (const text of ['', '{', 'null', '[]', '7', '"desk"', '{"form":1,}']) assert.equal(readDesk(text).ok, false, text);
  assert.equal(badDesk('desk.json', { why: 'no-json', field: null, line: null }), 'desk.json: it is no JSON. Nothing was started.');
  /** A name in a value, a bracket in a text and a mark ahead of all lead nobody to another line. */
  const text = `\ufeff${changed((one) => { one.desk = 'a "port": { [ of'; one.port = 'x'; })}`;
  const read = readDesk(text);
  assert.match(lineIn(text, read.ok ? 0 : read.line) ?? '', /^"port": "x"/);
  /** Of a name that stands there twice the last one counts, so that is the one to mend. */
  const twice = changed(() => {}).replace(/^( *)"port": .*$/m, '$&\n$1"port": "y",');
  const last = readDesk(twice);
  assert.match(lineIn(twice, last.ok ? 0 : last.line) ?? '', /^"port": "y"/);
});

test('one computer that the settings name may copy the whole desk, and no list, no unknown name and no computer alone', () => {
  const [read, none] = [readDesk(JSON.stringify(withCopies)), readDesk(changed(() => {}))];
  assert.ok(read.ok && none.ok);
  assert.deepEqual([read.value.copies, opensWith(read.value).rights.copies, none.value.copies, opensWith(none.value).rights.copies], ['Studio', ['Studio'], null, []]);
  for (const [copies, why] of [['Mill', 'unknown-computer'], ['studio', 'unknown-computer'], [['Studio'], 'no-name'], [null, 'no-name'], [true, 'no-name'], ['', 'no-name']] as const) {
    const wrong = readDesk(changed((one) => { one.copies = copies; }));
    assert.deepEqual(!wrong.ok && [wrong.why, wrong.field], [why, 'copies'], `${copies}`);
  }
  const lone = readDesk(changed((one) => { Object.assign(one, { address: 'http://localhost:4600', network: 'localhost', computers: [one.computers[0]], areas: [one.areas[0]], confirms: [], alarms: [], people: [{ name: 'Hanna Wilk', runs_the_page: true, keys: [] }], copies: 'Attic' }); }));
  assert.deepEqual(!lone.ok && [lone.why, lone.field], ['only-one', 'copies']);
});
