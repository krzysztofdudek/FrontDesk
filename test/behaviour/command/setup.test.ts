import assert from 'node:assert/strict';
import test from 'node:test';
import { agentsComputer } from '../../../sim/command.ts';
import { studioIn } from '../../../sim/studio.ts';
import { twoAreas } from '../../../sim/worlds/two-areas.ts';
import { maySetUp } from '../../../src/asking/offers.ts';
import { readDesk } from '../../../src/people/forms/desk.ts';

const [COMPUTER, KEY, DESK] = ['~/.config/front-desk/computer.json', '~/.config/front-desk/key', '~/work/desk/desk.json'];
const PAGE = 'https://desk.example.com';
/** A computer on which nobody has set anything up. */
const fresh = (called = 'Server') => agentsComputer({ called, settings: null, hasKey: false });
const says = (text: string | undefined) => JSON.parse(text ?? 'null');
/** The key alone in that line. */
const keyIn = (said: string) => /=(B[\w-]{86})@/.exec(said)?.[1];
const keyFrom = (said: string) => /--computer "([^"]+)"/.exec(said)?.[1] ?? '';

test('a stranger types two lines and has both files: the computers and the desk name each other alike, and the program opens with them', async () => {
  const [server, laptop] = [fresh(), fresh('Laptop')];
  const [first, second] = [await server.types('setup', '--desk', PAGE, '--name', 'Server'), await laptop.types('setup', '--desk', PAGE, '--name', 'Laptop')];
  assert.deepEqual([first.code, second.code], [0, 0], first.says + second.says);
  assert.deepEqual(says(laptop.disk.files.get(COMPUTER)), {
    form: 1, server: { address: PAGE, key_file: KEY }, name: 'Laptop', desk: 'desk', area: 'Home',
  });
  assert.match(second.says, /^Made a key in ~\/\.config\/front-desk\/key.*\n.*"Laptop" in the area "Home".*\n/);

  const { code, says: next } = await server.types('setup', 'desk/', '--person', 'Hanna Wilk', '--computer', keyFrom(second.says));
  assert.equal(code, 0, next);
  const read = readDesk(server.disk.files.get(DESK) ?? '');
  assert.ok(read.ok, JSON.stringify(read));
  const { name, address, port, areas, computers, people } = read.value;
  assert.deepEqual({ name, address, port, areas }, { name: 'desk', address: PAGE, port: 4600, areas: [{ name: 'Home', first: 1, coordinator: null }] });
  assert.deepEqual(computers.map((one) => [one.name, one.area, one.key]), [['Server', 'Home', keyIn(first.says)], ['Laptop', 'Home', keyIn(second.says)]]);
  assert.deepEqual(people.map((one) => [one.name, one.runsThePage]), [['Hanna Wilk', true]]);
  assert.doesNotMatch(server.disk.files.get(DESK) ?? '', /network|first_keys|"keys"/);
  assert.match(next, /takes questions from Server, Laptop\. Hanna Wilk runs the page\.\n\nNext:\n1\. Put a web server .* for desk\.example\.com in front of port 4600\..*\n2\. .*front-desk-service desk\n3\. /);
});

test('what somebody wrote before stays as it is, in both files, and the same line typed again ends well and writes nothing, also when more was added by hand', async () => {
  const server = fresh();
  const lines = [['setup', '--desk', PAGE, '--name', 'Server'], ['setup', 'desk', '--person', 'Hanna Wilk']] as const;
  await server.types(...lines[0]);
  await server.types(...lines[1]);
  for (const [file, more] of [[COMPUTER, { coordinator: 'All projects lead', lasting: ' lead' }], [DESK, { alarms: ['Server'] }]] as const) server.disk.files.set(file, JSON.stringify({ ...says(server.disk.files.get(file)), ...more }));
  const [files, steps] = [new Map(server.disk.files), server.disk.steps()];
  const again = [await server.types(...lines[0]), await server.types(...lines[1])];
  assert.deepEqual(again.map(({ code }) => code), [0, 0]);
  assert.match(again[0]!.says, /^~\/\.config\/front-desk\/computer\.json says that already, and nothing was changed\.\nFor the computer of the desk: --computer "Server=B[\w-]{86}@Home"\nChanged: no$/);
  assert.equal(again[1]!.says, 'desk/desk.json says that already, and nothing was changed.\nChanged: no');
  for (const line of [['setup', '--desk', PAGE, '--name', 'Attic'], ['setup', '--desk', PAGE, '--name', 'Server', '--area', 'Halden'], ['setup', '--desk', PAGE, '--name', 'Server', '--called', 'attic']]) {
    const { code, says: said } = await server.types(...line);
    assert.deepEqual([code, /is there already and says something else, so it was left as it is\./.test(said)], [1, true], said);
  }
  assert.equal((await server.types(...lines[0], '--exactly')).code, 2, 'computer.json has no such word');
  assert.deepEqual([server.disk.steps(), server.disk.files], [steps, files]);
  server.disk.files.set(DESK, '{ "form": 1, ');
  assert.equal((await server.types(...lines[1])).code, 1, 'a file that nobody can read is somebody\'s too');
  server.disk.files.set(COMPUTER, '{ "form": 1, ');
  assert.equal((await server.types(...lines[0])).code, 1);
  assert.deepEqual([server.disk.files.get(DESK), server.disk.files.get(COMPUTER)], ['{ "form": 1, ', '{ "form": 1, ']);
});

test('on a computer that is at work the same line leaves nothing for a person to do', async () => {
  const { types, studio } = await studioIn((await twoAreas()).at, { wants: { server: { address: 'https://desk.hanna.example', key_file: KEY } } });
  const { server: { address } } = says(studio.disk.files.get(COMPUTER));
  const { code, says: said } = await types('setup', '--desk', address, '--name', 'Studio', '--called', 'attic');
  assert.deepEqual([code, /says that already/.test(said), /Left for a person/.test(said)], [0, true, false], said);
});

test('whatever makes no good file is refused with the word that has to change, and nothing is written', async () => {
  const typed = (...more: string[]) => ['setup', '--desk', PAGE, '--name', 'Server', ...more];
  const onComputer: readonly (readonly [readonly string[], RegExp])[] = [
    [['setup'], /typed in one of two ways/], [['setup', '--desk', PAGE], /typed in one of two ways/], [typed('--person', 'Hanna Wilk'), /typed in one of two ways/], [typed('--port', '80'), /typed in one of two ways/], [['setup', 'desk', '--desk', PAGE, '--name', 'Server'], /typed in one of two ways/],
    ...['http://desk.example.com', 'desk.example.com', `${PAGE}/`].map((one) => [['setup', '--desk', one, '--name', 'Server'], /^--desk has to be the address/] as const),
    [['setup', '--desk', PAGE, '--name', ' '], /^--name has to be/], [typed('--area', 'a'.repeat(61)), /^--area has to be/], [typed('--called', ''), /^--called has to be/], [['setup', 'desk', '--person', 'Hanna Wilk', '--called', 'attic'], /typed in one of two ways/],
    [['setup', '--desk', 'https://example.com', '--name', 'Server'], /^The network has to be a name of at least two parts/], [typed('--network', 'com'), /^The network has to be/], [typed('--network', 'other.example'), /^The network has to be/],
  ];
  for (const [line, why] of onComputer) {
    const computer = fresh();
    const { code, says: said } = await computer.types(...line);
    assert.deepEqual([code, why.test(said), /Nothing was written\.\nChanged: no$/.test(said), computer.disk.files.size], [2, true, true, 0], `${line.join(' ')}: ${said}`);
  }
  const server = fresh();
  assert.match((await server.types('setup', 'desk', '--person', 'Hanna Wilk')).says, /First: front-desk setup --desk/);
  const own = /=([\w-]+)@/.exec((await server.types(...typed())).says)?.[1];
  const onDesk = [
    [['--person', ' '], /"people\.1\.name" has to be a name/], [['--person', 'Hanna Wilk', '--port', 'web'], /"port" has to be a port/],
    [['--person', 'Hanna Wilk', '--computer', 'Laptop'], /"computers\.2\.name"/], [['--person', 'Hanna Wilk', '--computer', 'Laptop=x'], /"computers\.2\.key" has to be the key of that computer/],
    [['--person', 'Hanna Wilk', '--computer', `Laptop=${own}`], /"computers\.2\.key" stands there twice/], [['--person', 'Hanna Wilk', '--area', 'Home'], /typed in one of two ways/],
  ] as const;
  for (const [line, why] of onDesk) {
    const { code, says: said } = await server.types('setup', 'desk', ...line);
    assert.deepEqual([code, why.test(said), server.disk.files.has(DESK)], [2, true, false], said);
  }
});

test('a computer that comes to a desk of another name is set up with that name, and then nothing stands between them', async () => {
  const studio = fresh('Studio');
  assert.equal((await studio.types('setup', '--desk', PAGE, '--name', 'Studio', '--called', 'attic')).code, 0);
  const { code, says: said } = await studio.types('status');
  assert.deepEqual([code, /The desk answers\./.test(said), /has to be|is missing|does not know/.test(said)], [0, true, false], said);
});

test('a network of its own is taken, an area and a port too, and a key that lies there is kept', async () => {
  const server = agentsComputer({ called: 'Server', settings: null });
  const key = server.disk.files.get(KEY);
  const { code, says: said } = await server.types('setup', '--desk', 'https://a.b.example.com', '--name', 'Server', '--area', 'Halden', '--network', 'example.com');
  assert.deepEqual([code, says(server.disk.files.get(COMPUTER)).network, server.disk.files.get(KEY), /Made a key/.test(said)], [0, undefined, key, false], said);
  assert.equal((await server.types('setup', 'desk', '--person', 'Hanna Wilk', '--port', '4710')).code, 0);
  const { port, areas } = says(server.disk.files.get(DESK));
  assert.deepEqual([port, areas], [4710, [{ name: 'Halden', first: 1 }]]);
});

test('for a desk of one computer alone the two lines name no network, no port and no other computer, and nothing sends anybody to a web server or a phone', async () => {
  const [server, page] = [fresh('Laptop'), 'http://localhost:4710'];
  const { code, says: said } = await server.types('setup', '--desk', page, '--name', 'Laptop');
  assert.deepEqual([code, says(server.disk.files.get(COMPUTER))], [0, { form: 1, server: { address: page, key_file: KEY }, name: 'Laptop', desk: 'Laptop', area: 'Home' }], said);
  assert.match(said, /serves this computer alone\.\nThat is for a computer that one person uses: [\s\S]*\n {2}front-desk setup <folder> --person <name>\nChanged: yes$/);
  const { code: ends, says: next } = await server.types('setup', 'desk', '--person', 'Hanna Wilk');
  const read = readDesk(server.disk.files.get(DESK) ?? '');
  assert.deepEqual([ends, read.ok && [read.value.address, read.value.port, read.value.computers.map((one) => one.name)]], [0, [page, 4710, ['Laptop']]], next);
  assert.deepEqual([/front-desk-service desk\n/.test(next), /Open http:\/\/localhost:4710 in a browser of this computer\./.test(next), /web server|certificate|[Oo]n each other computer/.test(next)], [true, true, false], next);
});

test('a desk of one computer alone takes no other network, no other port and no other computer', async () => {
  const page = 'http://localhost:4710';
  for (const [line, why] of [[['--desk', page, '--network', 'example.com'], /^The network has to be/], [['--desk', PAGE, '--network', 'localhost'], /^The network has to be/], [['--desk', 'https://localhost:4710'], /^The network has to be/], [['--desk', 'http://localhost'], /^--desk has to be the address/]] as const) {
    const { code, says: said } = await fresh().types('setup', '--name', 'Server', ...line);
    assert.deepEqual([code, why.test(said)], [2, true], said);
  }
  const server = fresh();
  const own = keyFrom((await fresh('Studio').types('setup', '--desk', PAGE, '--name', 'Studio')).says);
  await server.types('setup', '--desk', page, '--name', 'Server');
  for (const [line, why] of [[['--port', '4600'], /"port" has to be the port in "address"/], [['--computer', own], /"computers\.2" is one computer too many/]] as const) {
    const { code, says: said } = await server.types('setup', 'desk', '--person', 'Hanna Wilk', ...line);
    assert.deepEqual([code, why.test(said), server.disk.files.has(DESK)], [2, true, false], said);
  }
});

test('a new desk takes each computer in the area that somebody typed beside it, and one whose line names none is refused', async () => {
  const [server, laptop, attic] = [fresh(), fresh('Laptop'), fresh('Attic')];
  await server.types('setup', '--desk', PAGE, '--name', 'Server');
  const [other, same] = [keyFrom((await laptop.types('setup', '--desk', PAGE, '--name', 'Laptop', '--area', 'Halden')).says), keyFrom((await attic.types('setup', '--desk', PAGE, '--name', 'Attic')).says)];
  assert.deepEqual([other.endsWith('@Halden'), same.endsWith('@Home')], [true, true], `${other} ${same}`);
  const none = await server.types('setup', 'desk', '--person', 'Hanna Wilk', '--computer', same.replace('@Home', ''));
  assert.deepEqual([none.code, /^The line of "Attic" names no area.*Nothing was written\.\nChanged: no$/.test(none.says), server.disk.files.has(DESK)], [2, true, false], none.says);
  const { code, says: said } = await server.types('setup', 'desk', '--person', 'Hanna Wilk', '--computer', other, '--computer', same);
  assert.equal(code, 0, said);
  assert.match(said, /This desk has 2 areas now, "Home" and "Halden", and the computers of one learn nothing of the other\. The questions of "Halden" begin at 100001\.\n/);
  const { areas, computers } = says(server.disk.files.get(DESK));
  assert.deepEqual([areas, computers.map((one: { name: string; area: string }) => [one.name, one.area])], [[{ name: 'Home', first: 1 }, { name: 'Halden', first: 100001 }], [['Server', 'Home'], ['Laptop', 'Halden'], ['Attic', 'Home']]]);
  const odd = keyFrom((await fresh('Mill').types('setup', '--desk', PAGE, '--name', 'Mill = 2', '--area', 'North = @1')).says);
  const north = fresh();
  await north.types('setup', '--desk', PAGE, '--name', 'Server', '--area', 'North = @1');
  const came = await north.types('setup', 'desk', '--person', 'Hanna Wilk', '--computer', odd);
  assert.deepEqual([came.code, says(north.disk.files.get(DESK))?.computers[1]?.name], [0, 'Mill = 2'], came.says);
});

/** A desk in use on the computer "Server", with "Laptop" beside it, and what each other computer printed. */
async function inUse(more: object = {}) {
  const server = fresh();
  const lineFor = async (name: string, area = 'Home') => keyFrom((await fresh(name).types('setup', '--desk', PAGE, '--name', name, '--area', area)).says);
  const [laptop, mill] = [await lineFor('Laptop'), await lineFor('Mill', 'Halden')];
  await server.types('setup', '--desk', PAGE, '--name', 'Server');
  await server.types('setup', 'desk', '--person', 'Hanna Wilk', '--computer', laptop);
  server.disk.files.set(DESK, JSON.stringify({ ...says(server.disk.files.get(DESK)), ...more }));
  const desk = (...lines: string[]) => server.types('setup', 'desk', '--person', 'Hanna Wilk', ...lines.flatMap((one) => one.includes('=') ? ['--computer', one] : [one]));
  return { server, laptop, mill, lineFor, desk, written: () => says(server.disk.files.get(DESK)) };
}

test('a computer of a second area comes into a desk in use by its line, above the highest row, and nothing else changes', async () => {
  const areas = [{ name: 'Home', first: 1 }, { name: 'Depot', first: 500000, coordinator: null }, { name: 'Yard', first: 2000 }];
  const { desk, mill, lineFor, written } = await inUse({ areas, alarms: ['Laptop'] });
  const before = written();
  const { code, says: said } = await desk(mill);
  assert.deepEqual([code, said], [0, [
    'desk/desk.json has "Mill" now, in the area "Halden". Nothing else in it was changed.',
    'This desk has 4 areas now, "Home", "Depot", "Yard" and "Halden", and the computers of one learn nothing of the other. The questions of "Halden" begin at 600000.',
    'The page opens for nobody until "no_page_for" stands there: the addresses of "Mill" in the network, or [] when it may see the page.',
    'Start the desk again, for it reads this file only then.',
    'Changed: yes',
  ].join('\n')]);
  const after = written();
  assert.deepEqual(after, { ...before, areas: [...areas, { name: 'Halden', first: 600000 }], computers: [...before.computers, after.computers.at(-1)] });
  assert.ok(readDesk(JSON.stringify(after)).ok);
  const again = await desk(mill);
  assert.deepEqual([again.code, /says that already/.test(again.says)], [0, true], again.says);
  const one = await desk(await lineFor('Book', 'Halden'));
  assert.deepEqual([one.code, one.says.split('\n').length, written().areas.length], [0, 3, 4], one.says);
});

test('a line that says something else than the desk changes nothing, and with --exactly the desk says what the line says', async () => {
  const { server, desk, lineFor, written } = await inUse();
  const [other, book] = [(await lineFor('Spare')).replace('Spare=', 'Laptop='), await lineFor('Book')];
  const before = server.disk.files.get(DESK);
  const { code, says: said } = await desk(other, book);
  assert.deepEqual([code, said], [1, 'desk/desk.json says something else, and nothing was changed:\n- "Laptop" has another key there.\nWith --exactly the file says what this line says: "Laptop" gets this key.\nChanged: no']);
  const port = await desk('--port', '4800');
  assert.deepEqual([port.code, port.says.split('\n')[1]], [1, '- It has port 4600, and the line says 4800.']);
  assert.match((await desk(other.replace('@Home', '@Halden'))).says, /"Laptop" is in the area "Home" there, and the line says "Halden"\. Only somebody's hand changes that\.\nChanged: no$/);
  const person = await server.types('setup', 'desk', '--person', 'Aunt Vera', '--exactly');
  assert.deepEqual([person.code, /Hanna Wilk runs the page there, and the line names Aunt Vera/.test(person.says)], [1, true], person.says);
  assert.equal(server.disk.files.get(DESK), before);
  const exactly = await desk(book, '--exactly', '--port', '4800');
  assert.equal(exactly.code, 0, exactly.says);
  assert.match(exactly.says, /^desk\/desk\.json was changed:\n- "Book" is in it now, in the area "Home"\.\n- The desk listens on port 4800 now\.\n- "Laptop" is taken out\.\n/);
  assert.deepEqual([written().port, written().computers.map((one: { name: string }) => one.name)], [4800, ['Server', 'Book']]);
  const alone = await desk('--exactly');
  assert.deepEqual([alone.code, written().computers.map((one: { name: string }) => one.name), written().port], [0, ['Server'], 4800], 'the computer of the desk stays, and a port that no line says');
  const unnamed = await inUse({ first_keys: [] });
  assert.deepEqual([(await unnamed.desk('--exactly')).code, unnamed.written().computers.map((one: { name: string }) => one.name)], [0, ['Server']], 'also where nothing else in the file names it');
  for (const at of ['first_keys', 'answers']) {
    const held = await inUse({ first_keys: ['Laptop'], ...at === 'answers' ? { first_keys: ['Server'], answers: ['Laptop'] } : {} });
    const came = await held.desk('--exactly');
    assert.deepEqual([came.code, came.says.includes(`"Laptop" stands under "${at}" there`), held.written().computers.length], [1, true, 2], came.says);
  }
  for (const [more, at] of [[{ copies: 'Laptop' }, 'copies'], [{ alarms: ['Laptop'] }, 'alarms'], [{ confirms: [{ computer: 'Laptop', area: 'Home' }] }, 'confirms'], [{ areas: [{ name: 'Home', first: 1, coordinator: { on: 'Laptop', title: 'All projects lead' } }] }, 'coordinator']] as const) {
    const held = await inUse(more);
    const came = await held.desk('--exactly');
    assert.deepEqual([came.code, came.says.includes(`"Laptop" stands under "${at}" there`), held.written().computers.length], [1, true, 2], came.says);
  }
});

test('a new area waits for a line by hand while a computer keeps the copies, or whoever runs the page would not see it', async () => {
  const copied = await inUse({ copies: 'Laptop' });
  const before = copied.server.disk.files.get(DESK);
  const came = await copied.desk(copied.mill);
  assert.deepEqual([came.code, came.says], [1, '"Laptop" keeps the copies of this desk and would read "Halden" too. When it may, write { "name": "Halden", "first": 100001 } into "areas" and type the same again.\nChanged: no']);
  assert.equal(copied.server.disk.files.get(DESK), before);
  copied.server.disk.files.set(DESK, JSON.stringify({ ...copied.written(), areas: [{ name: 'Home', first: 1 }, { name: 'Halden', first: 100001 }] }));
  assert.equal((await copied.desk(copied.mill)).code, 0);

  const listed = await inUse({ people: [{ name: 'Hanna Wilk', runs_the_page: true, areas: ['Home'], keys: [] }] });
  const not = await listed.desk(listed.mill);
  assert.deepEqual([not.code, not.says], [1, 'Hanna Wilk would not see the questions of "Halden". Write it into "areas" of Hanna Wilk and type the same again.\nChanged: no']);
  listed.server.disk.files.set(DESK, JSON.stringify({ ...listed.written(), people: [{ name: 'Hanna Wilk', runs_the_page: true, areas: ['Home', 'Halden'], keys: [] }] }));
  const then = await listed.desk(listed.mill);
  assert.deepEqual([then.code, listed.written().areas.at(-1)], [0, { name: 'Halden', first: 100001 }], then.says);
});

test('a second folder for the desk of this computer gets no settings, and nothing is written into it', async () => {
  const { server } = await inUse();
  server.disk.files.set('~/.config/front-desk/beside.json', JSON.stringify({ form: 1, desk: '~/work/desk', added: null }));
  const { code, says: said } = await server.types('setup', 'other', '--person', 'Hanna Wilk');
  assert.deepEqual([code, said, server.disk.files.has('~/work/other/desk.json')], [1, 'The desk of this computer lies in ~/work/desk already, so no second one was written. To bring it here, end its service, type mv ~/work/desk other, name other in the start of the service, and start it.\nChanged: no', false]);
  for (const spoils of ['blind', 'damaged'] as const) {
    if (spoils === 'blind') server.disk.blind.add('~/work/desk/desk.json'); else server.disk.files.set('~/.config/front-desk/beside.json', '{');
    const came = await server.types('setup', 'other', '--person', 'Hanna Wilk');
    assert.deepEqual([came.code !== 0, server.disk.files.has('~/work/other/desk.json')], [true, false], came.says);
    server.disk.blind.clear();
  }
  server.disk.files.delete('~/work/desk/desk.json');
  server.disk.files.set('~/.config/front-desk/beside.json', JSON.stringify({ form: 1, desk: '~/work/desk', added: null }));
  assert.equal((await server.types('setup', 'other', '--person', 'Hanna Wilk')).code, 0, 'a folder whose desk is gone stands in nobody\'s way');
});

test('a disk that is full or closed is never told as done', async () => {
  for (const spoils of ['full', 'shut', 'blind'] as const) for (const line of [['setup', '--desk', PAGE, '--name', 'Server'], ['setup', 'desk', '--person', 'Hanna Wilk']]) {
    const server = fresh();
    if (line[1] === 'desk') await server.types('setup', '--desk', PAGE, '--name', 'Server');
    const file = line[1] === 'desk' ? DESK : COMPUTER;
    if (spoils === 'full') server.disk.full = true; else server.disk[spoils].add(file);
    if (spoils === 'blind') server.disk.files.set(file, 'somebody wrote this');
    const { code, says: said } = await server.types(...line);
    assert.deepEqual([code, spoils === 'full' ? /no room on the disk/.test(said) : /could not be read or written/.test(said)], [5, true], `${spoils}: ${said}`);
    assert.equal(server.disk.files.get(file), spoils === 'blind' ? 'somebody wrote this' : undefined);
  }
});

test('after its files have moved, a computer is set up by the same line all the same, and names the place where they lie', async () => {
  const before = agentsComputer({ settings: null, hasKey: false });
  const line = ['setup', '--desk', 'https://desk.example.com', '--name', 'Studio'];
  assert.equal((await before.types(...line)).code, 0);
  const text = before.disk.files.get('~/.config/front-desk/computer.json')!;
  const moved = agentsComputer({ settings: text, hasKey: false, stands: 'new' });
  const { code, says } = await moved.types(...line);
  assert.equal(code, 0, says);
  assert.match(says, /~\/\.oma\/front-desk\/config\/computer\.json says that already/);
  assert.match(says, /Made a key in ~\/\.oma\/front-desk\/data\/computer\/key/);
  assert.equal(moved.disk.files.get('~/.config/front-desk/computer.json'), text);
  /** The way back to a copy asks this, and takes a computer only when the file is what it would write itself. */
  const wanted = { address: PAGE, name: 'Studio', area: 'Home', called: null, network: null };
  for (const place of ['old', 'new'] as const) assert.equal(await maySetUp({ get: async () => ({ text }) }, wanted, place), 'set', place);
});

test('--no-page-for writes who must not see the page, and takes an address out only with --exactly', async () => {
  const { server, desk, written } = await inUse();
  const before = server.disk.files.get(DESK);
  const odd = await desk('--no-page-for', '192.0.2.7', 'mill.example.com');
  assert.deepEqual([odd.code, odd.says.startsWith('"mill.example.com" is no address of a device.'), server.disk.files.get(DESK)], [2, true, before], odd.says);
  const added = await desk('--no-page-for', '192.0.2.7', '2001:DB8::31');
  assert.deepEqual([added.code, written().no_page_for], [0, ['192.0.2.7', '2001:db8::31']], added.says);
  const more = await desk('--no-page-for', '192.0.2.8');
  assert.deepEqual([more.code, written().no_page_for], [0, ['192.0.2.7', '2001:db8::31', '192.0.2.8']], more.says);
  const listed = server.disk.files.get(DESK);
  for (const line of [['--no-page-for', '192.0.2.8'], []]) {
    const same = await desk(...line);
    assert.deepEqual([same.code, /says that already/.test(same.says), server.disk.files.get(DESK)], [0, true, listed], same.says);
  }
  const nobody = await desk('--no-page-for', 'nobody');
  assert.deepEqual([nobody.code, nobody.says.includes('and the line says nobody.'), server.disk.files.get(DESK)], [1, true, listed], nobody.says);
  const exactly = await desk('--no-page-for', '192.0.2.9', '--exactly');
  assert.deepEqual([exactly.code, written().no_page_for], [0, ['192.0.2.9']], exactly.says);
});

test('a new desk has the list that the line gives it, and nobody makes an empty one', async () => {
  for (const [line, list] of [[['--no-page-for', 'nobody'], []], [['--no-page-for', '192.0.2.7'], ['192.0.2.7']], [[], undefined]] as const) {
    const server = fresh();
    await server.types('setup', '--desk', PAGE, '--name', 'Server');
    const came = await server.types('setup', 'desk', '--person', 'Hanna Wilk', ...line);
    assert.deepEqual([came.code, says(server.disk.files.get(DESK)).no_page_for], [0, list], came.says);
  }
});
