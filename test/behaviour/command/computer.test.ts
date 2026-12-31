import assert from 'node:assert/strict';
import test from 'node:test';
import { agentsComputer, SET_UP } from '../../../sim/command.ts';
import former from '../../saved/asking/computer/1.json' with { type: 'json' };
import withCopies from '../../saved/asking/computer/1-copies.json' with { type: 'json' };
import withLead from '../../saved/asking/computer/1-coordinator.json' with { type: 'json' };
import yesEverywhere from '../../saved/asking/computer/1-yes-everywhere.json' with { type: 'json' };
import letters from '../../saved/asking/letters/1.json' with { type: 'json' };

const { server } = SET_UP;
const without = (name: string) => Object.fromEntries(Object.entries(SET_UP).filter(([one]) => one !== name));

test('what a service wrote of its letters is read by the next version too, and what nobody can read says nothing', async () => {
  const stands = async (text: string) => { const computer = agentsComputer(); computer.disk.files.set('~/.config/front-desk/letters.json', text); computer.disk.held.set('~/.config/front-desk/letters.lock', {}); return computer.types('status'); };
  const { code, says } = await stands(JSON.stringify(letters));
  assert.deepEqual([code, says.includes('Since 2026-12-27 14:00 UTC no answer comes into a thread of this computer: ')], [5, true], says);
  for (const text of ['', '{', '{"form":2,"trouble":"closed-threads","since":null}', '{"form":1,"trouble":null,"since":null}', '{"form":1,"trouble":"no-answer","since":null}']) assert.equal((await stands(text)).code, 0, text);
});

test('a computer whose settings name no thread is right without T3, and says how an answer is fetched there', async () => {
  const stands = async (settings: object, trouble: string, thread: string | null = null) => { const computer = agentsComputer({ settings, thread }); computer.disk.files.set('~/.config/front-desk/letters.json', JSON.stringify({ ...letters, trouble })); computer.disk.held.set('~/.config/front-desk/letters.lock', {}); return computer.types('status'); };
  const plain = without('lasting');
  const { code, says } = await stands(plain, 'closed-threads');
  assert.deepEqual([code, /\nNo answer comes into a thread of this computer, .*front-desk wait <number>\. If T3 Code is used here, the service finds no program t3/.test(says), /Since 2026/.test(says)], [0, true, false], says);
  /** Whoever has a thread has T3, and any other trouble is one everywhere. */
  for (const [settings, trouble, thread] of [[{ ...plain, lasting: ' • Lead' }, 'closed-threads', null], [{ ...plain, coordinator: 'All projects lead' }, 'closed-threads', null], [plain, 'closed-threads', '11111111-1111-4111-8111-111111111111'], [plain, 'no-memory', null]] as const) {
    const came = await stands(settings, trouble, thread);
    assert.deepEqual([came.code, /front-desk wait/.test(came.says)], [5, false], came.says);
  }
});

test('a computer that is set up says where its questions go and which key the desk has to know', async () => {
  const { code, says } = await agentsComputer().types('status');
  assert.equal(code, 0);
  assert.match(says, /^Studio: questions go to https:\/\/desk\.example\.com\.\nThe key of this computer, as the desk has to know it: [\w-]{87}\nThe desk answers\.\nThe page does not talk with the agents of this computer\. "talks": true in ~\/\.config\/front-desk\/computer\.json lets it\.$/);
});

test('no file, and a file without a server, are both a computer without a desk, and each says which it is', async () => {
  const [none, half] = [await agentsComputer({ settings: null }).types('status'), await agentsComputer({ settings: { form: 1 } }).types('status')];
  assert.deepEqual([none.code, half.code], [3, 3]);
  assert.match(none.says, /there is no ~\/\.config\/front-desk\/computer\.json\. Questions stay in the chat\.$/);
  assert.match(half.says, /computer\.json names no "server"\. Questions stay in the chat\.$/);
});

test('a bad file is never taken for a missing one: it names the field, and what has to stand there', async () => {
  const bad: readonly (readonly [unknown, RegExp])[] = [
    ['{ "form": 1, ', /it is not JSON/], ['[]', /one object in braces/], ['null', /one object in braces/], ['', /it is not JSON/],
    [without('form'), /"form" is missing/],
    [{ ...SET_UP, server: null }, /"server" has to be an object/], [{ ...SET_UP, server: server.address }, /"server" has to be an object/],
    [{ ...SET_UP, server: { key_file: server.key_file } }, /"server\.address" is missing/], [{ ...SET_UP, server: { address: server.address } }, /"server\.key_file" is missing/],
    ...['http://desk.example.com', 'https://desk.example.com/', 'https://desk.example.com/page', 'https://DESK.example.com', 'https://desk.example.com:443', 'desk.example.com', '', null, 1].map((address) => [{ ...SET_UP, server: { ...server, address } }, /"server\.address" has to be the address of the desk: https/] as const),
    ...['key', './key', '~', '', 5].map((file) => [{ ...SET_UP, server: { ...server, key_file: file } }, /"server\.key_file" has to be a whole path/] as const),
    [without('name'), /"name" is missing/],
    ...['', ' Studio', 'two\nlines', 'a'.repeat(61), 7].map((name) => [{ ...SET_UP, name }, /"name" has to be the name of this computer/] as const),
    [{ ...SET_UP, network: 'Hanna Example' }, /"network" has to be/],
    ...[[], ['https://desk.example.com', 'http://desk.example.com'], 'https://desk.example.com'].map((pages) => [{ ...SET_UP, pages }, /"pages" has to be a list/] as const),
    [{ ...SET_UP, desk: ' ' }, /"desk" has to be the name of the desk/], [{ ...SET_UP, area: 'Home\n' }, /"area" has to be the name of the area/], [{ ...SET_UP, lasting: ' ' }, /"lasting" has to be how the titles/],
    ...['', ' All projects', 'All\nprojects', 'a'.repeat(121), null, true].map((coordinator) => [{ ...SET_UP, coordinator }, /"coordinator" has to be the whole title of the thread/] as const),
    [{ form: 1, name: '' }, /"name" has to be/],
  ];
  for (const [settings, says] of bad) {
    const came = await agentsComputer({ settings }).types('status');
    assert.equal(came.code, 5, JSON.stringify(settings));
    assert.match(came.says, says, JSON.stringify(settings));
    assert.match(came.says, /is bad: .*mend it.*ask in the chat/s);
  }
});

test('a computer may name the folder of its copies, by its whole path and in letters that can go into a terminal', async () => {
  const says = async (settings: object) => { const { code, says } = await agentsComputer({ settings }).types('status'); return [code, says] as const; };
  const plain = await says({ ...SET_UP });
  for (const copies of ['/srv/copies/front-desk', '~/copies', "/srv/copies (2)/Hanna's desk", 'D:\\Copies']) assert.deepEqual(await says({ ...SET_UP, copies }), [5, `${plain[1]}\nNo copy of the desk "attic" yet: ${copies} is not there. Is its disk plugged in?`], copies);
  for (const copies of ['copies', './copies', '~', '/', '', null, ['/srv/copies'], '/srv/\u001b[31m', '/srv/copies\n', '/srv/a:b']) {
    const [code, said] = await says({ ...SET_UP, copies });
    assert.deepEqual([code, /"copies" has to be the whole path of a folder/.test(said)], [5, true], JSON.stringify(copies));
  }
  assert.match((await says(withCopies))[1], new RegExp(`No copy of the desk .*: ${withCopies.copies} is not there`));
});

test('another form is a bad file, whatever else stands there, and nothing of it is read', async () => {
  for (const form of [2, 0, '1', null, 1.5]) {
    const { code, says } = await agentsComputer({ settings: { form, server: 'elsewhere', more: true } }).types('status');
    assert.equal(code, 5);
    assert.match(says, /"form" is not 1/);
    assert.doesNotMatch(says, /elsewhere|"more"/);
  }
});

test('a field that nobody knows is told, and stops nothing', async () => {
  const came = await agentsComputer({ settings: { ...SET_UP, nmae: 'Studio', server: { ...server, port: 1 }, constructor: 1 } }).types('status');
  assert.equal(came.code, 0);
  assert.match(came.says, /\nWarning: .* holds "nmae", "constructor", "server\.port", which this version does not know and passes over\./);
  const half = await agentsComputer({ settings: { form: 1, sevrer: server } }).types('status');
  assert.equal(half.code, 3);
  assert.match(half.says, /names no "server".*\nWarning: .*"sevrer"/);
});

test('a file that cannot be opened is neither missing nor bad', async () => {
  const computer = agentsComputer();
  computer.disk.blind.add('~/.config/front-desk/computer.json');
  const { code, says } = await computer.types('status');
  assert.equal(code, 5);
  assert.match(says, /is there and cannot be opened/);
});

test('settings at both places are said as that, by every command that would say that the file cannot be opened', async () => {
  const computer = agentsComputer({ stands: 'both' });
  computer.disk.blind.add('~/.config/front-desk/computer.json');
  for (const words of [['status'], ['help', 'agents'], ['setup', '--desk', server.address, '--name', 'Studio']]) {
    const { code, says } = await computer.types(...words);
    assert.deepEqual([code, says.split('\n')[0]], [5, '~/.config/front-desk and ~/.oma/front-desk both hold the settings of this computer, and nobody knows which are newer. Nothing is asked, brought or used here until somebody has moved one of them away.'], says);
  }
});

test('a key that is missing, no key, open to others or shut is said by name, and what to do', async () => {
  const file = server.key_file;
  const says = async (change: (computer: ReturnType<typeof agentsComputer>) => void) => { const computer = agentsComputer(); change(computer); const came = await computer.types('status'); assert.equal(came.code, 5); return came.says; };
  assert.match(await says(({ disk }) => { disk.files.delete(file); }), /has no key: there is no .*Make one with: front-desk key$/m);
  assert.match(await says(({ disk }) => { disk.files.set(file, 'x'); }), /holds no key that this version can use/);
  assert.match(await says(({ open }) => { open.add(file); }), /can be read by other accounts, so it is not used.*chmod 600/);
  assert.match(await says(({ disk }) => { disk.blind.add(file); }), /cannot be opened, so this computer cannot say who it is/);
});

test('the key is made once, where the file says, and only on a computer with a desk', async () => {
  const computer = agentsComputer({ hasKey: false });
  const [first, second] = [await computer.types('key'), await computer.types('key')];
  assert.deepEqual([first.code, second.code], [0, 0]);
  assert.match(first.says, /^Made a key in ~\/\.config\/front-desk\/key, for this account alone\.\n/);
  assert.equal(first.says.split('\n').slice(1).join('\n'), second.says);
  assert.match((await computer.types('status')).says, new RegExp(second.says.split('\n')[1] ?? 'nothing'));
  const none = agentsComputer({ settings: null, hasKey: false });
  assert.equal((await none.types('key')).code, 3);
  assert.equal(none.disk.files.size, 0);
});

test('a key that could not be made is never told as made', async () => {
  const [full, shut] = [agentsComputer({ hasKey: false }), agentsComputer({ hasKey: false })];
  full.disk.full = true;
  shut.disk.shut.add(server.key_file);
  const [noRoom, noRight] = [await full.types('key'), await shut.types('key')];
  assert.deepEqual([noRoom.code, noRight.code], [5, 5]);
  assert.match(noRoom.says, /no room on the disk.*no key was made/);
  assert.match(noRight.says, /could not be written, so no key was made/);
});

test('the thread with which the page talks is told on its own computer, and nowhere else, whatever the desk says', async () => {
  for (const [settings, talks] of [[withLead, true], [former, false], [SET_UP, false]] as const) {
    const came = await agentsComputer({ settings: { ...settings, desk: 'attic' } }).types('status');
    assert.deepEqual([came.code, came.says.includes('\nThe page talks with the thread "Returns portal • Lead" on this computer.')], [0, talks], came.says);
  }
});

test('the word that has words count everywhere is one that the file may hold', async () => {
  const came = await agentsComputer({ settings: yesEverywhere }).types('status');
  assert.deepEqual([came.code, came.says.includes('yes_everywhere')], [0, false], came.says);
});

test('the addresses of the page and its network are asked of nobody, and what else is missing is told', async () => {
  const [pages, network] = [await agentsComputer({ settings: without('pages') }).types('status'), await agentsComputer({ settings: without('network') }).types('status')];
  assert.deepEqual([pages.code, network.code], [0, 0]);
  assert.doesNotMatch(pages.says + network.says, /Warning/);
  for (const [name, says] of [['desk', /names no "desk", so no answer counts on this computer/], ['area', /names no "area", so no answer counts on this computer/], ['lasting', /names no "lasting", so no thread here is the lead/]] as const) { const came = await agentsComputer({ settings: without(name) }).types('status'); assert.deepEqual([came.code, says.test(came.says)], [0, true], came.says); }
  const other = await agentsComputer({ settings: { ...SET_UP, desk: 'mill' } }).types('status');
  assert.deepEqual([other.code, /names the desk "mill", and the desk there calls itself "attic"/.test(other.says)], [5, true], other.says);
  const moved = await agentsComputer({ settings: { ...SET_UP, area: 'Halden' } }).types('status');
  assert.deepEqual([moved.code, /names the area "Halden", and the desk there counts this computer to the area "Home"/.test(moved.says)], [5, true], moved.says);
});

test('a computer whose questions reach the desk ends with 0, however much that stops nothing is wrong at once, and all of it is told', async () => {
  const { form, server: at, name } = SET_UP;
  const computer = agentsComputer({ settings: { form, server: { ...at, port: 1 }, name, nmae: 'Studio' } });
  computer.disk.files.set('~/.config/front-desk/wording.json', '{');
  const { code, says } = await computer.types('status');
  const told = [/The desk answers/, /holds "nmae", "server\.port"/, /names no "lasting"/, /wording\.json/].filter((one) => !one.test(says));
  assert.deepEqual([code, told], [0, []], says);
});

test('a silent desk is said aloud, with its address, and never passes for no desk', async () => {
  for (const change of [{ silent: true }, { odd: 'hello' }]) {
    const computer = agentsComputer();
    Object.assign(computer.desk, change);
    const { code, says } = await computer.types('status');
    assert.equal(code, 3);
    assert.match(says, /^Studio: questions go to .*\nThe desk at https:\/\/desk\.example\.com does not answer\. Ask in the chat until it does\.\nThe page does not talk with [^\n]*$/s);
  }
});

test('questions of a computer that is alone go to http://localhost, and no other address may lack a certificate', async () => {
  const at = 'http://localhost:4610';
  const { code, says } = await agentsComputer({ settings: { ...SET_UP, server: { ...server, address: at }, pages: [at], network: 'localhost' } }).types('status');
  assert.deepEqual([code, says.startsWith(`Studio: questions go to ${at}.`), /has to be/.test(says)], [3, true, false], says);
});

test('a page at http://localhost belongs to a desk that has no other, so a file that names one beside it is mended first', async () => {
  const [alone, far] = ['http://localhost:4610', server.address];
  for (const [address, pages, network, field] of [[alone, [alone, far], 'localhost', 'pages'], [alone, [far], 'localhost', 'pages'], [far, [far, alone], SET_UP.network, 'pages'], [alone, ['http://localhost:4611'], 'localhost', 'pages'], [alone, [alone], SET_UP.network, 'network']] as const) {
    const { code, says } = await agentsComputer({ settings: { ...SET_UP, server: { ...server, address }, pages, network } }).types('status');
    assert.deepEqual([code, new RegExp(`computer\\.json is bad: "${field}" has to be`).test(says)], [5, true], says);
  }
});

test('a name that the network does not have, and a certificate that proves nothing, are told by their own words, each with what to look at', async () => {
  for (const [lost, told] of [
    ['no such name', /^Studio: .*\nThis computer finds nothing on the network with the name desk\.example\.com, .*"server" in ~\/\.config\/front-desk\/computer\.json is spelled right, and whether this computer is in the private network now\. .*chat/s],
    ['unknown certificate', /^Studio: .*\nSomething answers at https:\/\/desk\.example\.com, and its certificate does not prove .* NODE_EXTRA_CA_CERTS.* Whoever runs the desk has to look\. .*chat/s],
  ] as const) {
    const computer = agentsComputer();
    computer.desk.lost = lost;
    const { code, says } = await computer.types('status');
    assert.deepEqual([code, told.test(says), /does not answer/.test(says)], [3, true, false], says);
  }
});

test('two clocks that are too far apart are told before the desk refuses everything', async () => {
  for (const [minutes, code] of [[5, 0], [6, 5], [-6, 5]] as const) {
    const computer = agentsComputer();
    computer.deskClock.set(new Date(Date.parse(computer.clock.now()) + minutes * 60_000).toISOString());
    const came = await computer.types('status');
    assert.equal(came.code, code, String(minutes));
    if (code) assert.match(came.says, /are 6 minutes apart/); else assert.match(came.says, /The desk answers/);
  }
});

test('a word too much is refused, and nothing is done', async () => {
  const computer = agentsComputer({ hasKey: false });
  const { code, says } = await computer.types('key', '--again');
  assert.equal(code, 2);
  assert.match(says, /takes no "--again"\. Nothing was done/);
  assert.equal(computer.disk.files.has(server.key_file), false);
});

test('a word that is no command says where the commands stand', async () => {
  for (const word of ['stats', 'constructor', '--status']) assert.deepEqual(await agentsComputer().types(word), { code: 2, says: `There is no "front-desk ${word}". What there is: front-desk help` });
});

test('status --json says for a program what status says, with the same code', async () => {
  const both = async (settings: object | null) => {
    const computer = agentsComputer({ settings });
    const [words, data] = [await computer.types('status'), await computer.types('status', '--json')];
    assert.equal(data.code, words.code, words.says);
    return JSON.parse(data.says);
  };
  const fine = await both(SET_UP);
  assert.deepEqual([fine.form, fine.computer.state, fine.computer.server, fine.desk.answers, fine.desk.knows_this_computer, fine.desk.takes_questions, fine.problem, fine.page, fine.copy, fine.kept_copies], [1, 'desk', server.address, true, true, true, null, null, null, null]);
  assert.match(fine.key.public, /^[\w-]{87}$/);
  assert.deepEqual([(await both(null)).computer.state, (await both({ form: 1 })).computer.state], ['no-file', 'no-server']);
  const bad = await both(without('name'));
  assert.deepEqual([bad.computer.state, bad.computer.wrong.field, bad.key, bad.desk], ['bad-file', 'name', null, null]);
  const other = await both({ ...SET_UP, desk: 'gable' });
  assert.deepEqual(other.other_names.map((one: { what: string; here: string }) => [one.what, one.here]), [['desk', 'gable']]);
});

test('status --json tells a desk that does not answer', async () => {
  const computer = agentsComputer();
  computer.desk.silent = true;
  const { code, says } = await computer.types('status', '--json');
  const { desk, problem } = JSON.parse(says);
  assert.deepEqual([code, desk.answers, desk.why, desk.knows_this_computer, problem], [3, false, 'could not ask', null, null]);
});
