import assert from 'node:assert/strict';
import test from 'node:test';
import { agentsComputer } from '../../../sim/command.ts';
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
    form: 1, server: { address: PAGE, key_file: KEY }, name: 'Laptop', network: 'example.com', pages: [PAGE], desk: 'desk', area: 'Home',
  });
  assert.match(second.says, /^Made a key in ~\/\.config\/front-desk\/key.*\n.*"Laptop" in the area "Home".*\nEvery key of a person belongs to the name example\.com/);

  const { code, says: next } = await server.types('setup', 'desk/', '--person', 'Hanna Wilk', '--computer', keyFrom(second.says));
  assert.equal(code, 0, next);
  const read = readDesk(server.disk.files.get(DESK) ?? '');
  assert.ok(read.ok, JSON.stringify(read));
  const { name, address, network, port, areas, computers, firstKeys, people } = read.value;
  assert.deepEqual({ name, address, network, port, areas, firstKeys }, { name: 'desk', address: PAGE, network: 'example.com', port: 4600, areas: [{ name: 'Home', first: 1, coordinator: null }], firstKeys: ['Server'] });
  assert.deepEqual(computers.map((one) => [one.name, one.area, one.key]), [['Server', 'Home', keyIn(first.says)], ['Laptop', 'Home', keyIn(second.says)]]);
  assert.deepEqual(people.map(({ person, keys }) => [person.name, person.runsThePage, keys]), [['Hanna Wilk', true, []]]);
  assert.match(next, /takes questions from Server, Laptop\. Hanna Wilk runs the page\.\n\nNext:\n1\. Put a web server .* for desk\.example\.com in front of port 4600\..*\n2\. .*front-desk-service desk\n3\. .*front-desk first-key\n4\. /);
});

test('what somebody wrote before stays as it is, in both files, and the same line typed again says the same', async () => {
  const server = fresh();
  const lines = [['setup', '--desk', PAGE, '--name', 'Server'], ['setup', 'desk', '--person', 'Hanna Wilk']] as const;
  const once = [await server.types(...lines[0]), await server.types(...lines[1])];
  const files = new Map(server.disk.files);
  const again = [await server.types(...lines[0]), await server.types(...lines[1])];
  assert.deepEqual([again.map(({ code }) => code), once[0]!.says.endsWith(again[0]!.says), again[1]!.says], [[0, 0], true, once[1]!.says]);
  for (const line of [['setup', '--desk', PAGE, '--name', 'Attic'], ['setup', 'desk', '--person', 'Aunt Vera']]) {
    const { code, says: said } = await server.types(...line);
    assert.deepEqual([code, /is there already and says something else, so it was left as it is\./.test(said)], [1, true], said);
  }
  server.disk.files.set(COMPUTER, '{ "form": 1, ');
  assert.equal((await server.types(...lines[0])).code, 1, 'a file that nobody can read is somebody\'s too');
  files.set(COMPUTER, '{ "form": 1, ');
  assert.deepEqual(server.disk.files, files);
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
    assert.deepEqual([code, why.test(said), /Nothing was written\.$/.test(said), computer.disk.files.size], [2, true, true, 0], `${line.join(' ')}: ${said}`);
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
  assert.deepEqual([code, says(server.disk.files.get(COMPUTER)).network, server.disk.files.get(KEY), /Made a key/.test(said)], [0, 'example.com', key, false], said);
  assert.equal((await server.types('setup', 'desk', '--person', 'Hanna Wilk', '--port', '4710')).code, 0);
  const { port, areas } = says(server.disk.files.get(DESK));
  assert.deepEqual([port, areas], [4710, [{ name: 'Halden', first: 1 }]]);
});

test('for a desk of one computer alone the two lines name no network, no port and no other computer, and nothing sends anybody to a web server or a phone', async () => {
  const [server, page] = [fresh('Laptop'), 'http://localhost:4710'];
  const { code, says: said } = await server.types('setup', '--desk', page, '--name', 'Laptop');
  assert.deepEqual([code, says(server.disk.files.get(COMPUTER))], [0, { form: 1, server: { address: page, key_file: KEY }, name: 'Laptop', network: 'localhost', pages: [page], desk: 'Laptop', area: 'Home' }], said);
  assert.match(said, /serves this computer alone\.\nThat is for a computer that one person uses: [\s\S]*\n {2}front-desk setup <folder> --person <name>$/);
  const { code: ends, says: next } = await server.types('setup', 'desk', '--person', 'Hanna Wilk');
  const read = readDesk(server.disk.files.get(DESK) ?? '');
  assert.deepEqual([ends, read.ok && [read.value.address, read.value.network, read.value.port, read.value.computers.map((one) => one.name)]], [0, [page, 'localhost', 4710, ['Laptop']]], next);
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

test('a computer of another area is never written into that of the desk: the line that it prints names its area, and one that differs or names none is refused', async () => {
  const [server, laptop, attic] = [fresh(), fresh('Laptop'), fresh('Attic')];
  await server.types('setup', '--desk', PAGE, '--name', 'Server');
  const [other, same] = [keyFrom((await laptop.types('setup', '--desk', PAGE, '--name', 'Laptop', '--area', 'Halden')).says), keyFrom((await attic.types('setup', '--desk', PAGE, '--name', 'Attic')).says)];
  assert.deepEqual([other.endsWith('@Halden'), same.endsWith('@Home')], [true, true], `${other} ${same}`);
  for (const [line, why] of [[other, /^"Laptop" counts itself to the area "Halden", and a new desk has the one area "Home"/], [same.replace('@Home', ''), /^The line of "Attic" names no area/]] as const) {
    const { code, says: said } = await server.types('setup', 'desk', '--person', 'Hanna Wilk', '--computer', line);
    assert.deepEqual([code, why.test(said), /Nothing was written\.$/.test(said), server.disk.files.has(DESK)], [2, true, true, false], said);
  }
  assert.equal((await server.types('setup', 'desk', '--person', 'Hanna Wilk', '--computer', same)).code, 0);
  const odd = keyFrom((await fresh('Mill').types('setup', '--desk', PAGE, '--name', 'Mill = 2', '--area', 'North = @1')).says);
  const north = fresh();
  await north.types('setup', '--desk', PAGE, '--name', 'Server', '--area', 'North = @1');
  const { code, says: said } = await north.types('setup', 'desk', '--person', 'Hanna Wilk', '--computer', odd);
  assert.deepEqual([code, says(north.disk.files.get(DESK))?.computers[1]?.name], [0, 'Mill = 2'], said);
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
