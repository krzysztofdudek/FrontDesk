import assert from 'node:assert/strict';
import test from 'node:test';
import { copiedHouse, DESK, newAttic, ROOT } from '../../../sim/worlds/gone-back.ts';
import { consent, decision, file } from '../../../sim/worlds/agents-ask.ts';
import { back } from '../../../src/words/typed/go-back.ts';

const SEND = 'Agree and send';
const [MINUTE, DAY] = [60_000, 86_400_000];
const COMPUTER = '~/.config/front-desk/computer.json';
type Attic = ReturnType<typeof newAttic>;

/** A desk that has something of each kind, and a copy of it. */
async function used() {
  const one = await copiedHouse();
  const { studio, attic, mill } = one;
  const item = {
    plain: await studio.asks(decision()), mail: await studio.asks(consent()), open: await studio.asks(consent({ text: 'And this one?' })),
    alone: await attic.asks(decision({ text: 'How many depots?' })), theirs: await mill.asks(consent({ text: 'Can Halden send this?' })),
  };
  await one.answers(item.plain, '30 days');
  await one.answers(item.mail, SEND);
  return { ...one, item, copy: await one.copies() };
}
/** Everything of Front Desk on this computer beside the copies. */
const ownOf = ({ disk }: Attic) => new Map([...disk.files].filter(([path]) => !path.startsWith(`${ROOT}/`)).toSorted(([one], [other]) => one < other ? -1 : 1));

test('go-back makes the desk, the key and computer.json, and does nothing to the copy', async () => {
  const one = await used();
  const attic = one.dies();
  const before = new Map(attic.disk.files);
  const { code, says: told } = await attic.goesBack();
  const { item } = one;
  assert.equal(code, 0, told);
  const lines = told.split('\n');
  assert.deepEqual(lines.slice(0, 7), [
    '~/desk is the desk "attic" as it was 2026-12-24 05:07 UTC, and this computer is "Attic". New questions begin at 101003 in "Home", 190003 in "Halden".',
    `2 open questions would order an act, and are closed: ${item.open}, ${item.theirs}.`, `1 answer orders an act and was not used: ${item.mail}. Nobody can use it now.`,
    `1 open question came from the old Attic, and no thread gets its answer: ${item.alone}. Whoever leads its area withdraws it, and asks anew what is needed.`, '', 'Next:', '1. The old Attic never starts the desk with its disk again: end its service, or empty that disk.',
  ]);
  assert.deepEqual(attic.lies().map((path) => path.slice(DESK.length + 1)), ['answers.jsonl', 'desk.json', 'people.jsonl', 'questions.jsonl', 'secrets/calls.json', 'talk.jsonl']);
  for (const [path, text] of before) if (path.startsWith(ROOT)) assert.equal(attic.disk.files.get(path), text, `the copy stays: ${path}`);
  const computer = JSON.parse(attic.disk.files.get(COMPUTER)!);
  assert.deepEqual(computer, { form: 1, server: { address: one.at.own.page, key_file: '~/.config/front-desk/key' }, name: 'Attic', desk: 'attic', area: 'Home' });
  const [was, is] = [one.at.own.disk.files.get('desk/desk.json')!, attic.disk.files.get(`${DESK}/desk.json`)!].map((text) => JSON.parse(text));
  assert.notEqual(is.computers.find((its: { name: string }) => its.name === 'Attic').key, was.computers.find((its: { name: string }) => its.name === 'Attic').key);
  const step = 100_002;
  for (const area of was.areas) area.first += step;
  for (const its of was.computers) if (its.name === 'Attic') its.key = is.computers.find((other: { name: string }) => other.name === 'Attic').key;
  assert.deepEqual(is, was, 'nothing else of it changes');
});

test('go-back is cut at each step on the disk, there is no desk until it is whole, and typed again it makes the same one', async () => {
  const one = await used();
  await one.at.pass(MINUTE);
  const whole = one.dies();
  assert.equal((await whole.goesBack()).code, 0);
  const wanted = ownOf(whole);
  let step = 1;
  for (; ; step += 1) {
    const attic = one.dies();
    attic.disk.cutAt(step);
    const came = await attic.disk.orCut(attic.goesBack());
    if (came !== 'cut') break;
    assert.deepEqual(attic.lies(), [], `cut at step ${step}`);
    attic.disk.mend();
    const { code, says: told } = await attic.goesBack();
    assert.equal(code, 0, `after a cut at step ${step}: ${told}`);
    assert.deepEqual(ownOf(attic), wanted, `after a cut at step ${step}`);
  }
  assert.ok(step > 14, `${step}`);
});

test('whatever stands in the way is said, ends with 1, and not one byte is written', async () => {
  const one = await used();
  const NAME = one.copy.replaceAll(':', '-');
  const change = (path: string, how: (text: string) => string) => (attic: Attic) => { attic.disk.files.set(path, how(attic.disk.files.get(path) ?? '')); };
  const each = (attic: Attic, how: (path: string) => void) => { for (const path of [...attic.disk.files.keys()]) if (path.startsWith(`${ROOT}/`)) how(path); };
  const cases: [string, RegExp, (attic: Attic) => unknown, string[]?][] = [
    ['the folder holds something', /^Something lies in ~\/desk already, and it stays\./, change(`${DESK}/letter.txt`, () => 'keep it')],
    ['this computer belongs to another desk', /^This computer has ~\/\.config\/front-desk\/computer\.json already/, change(COMPUTER, () => '{"form":1}')],
    ['its settings are closed', /computer\.json cannot be read, so nobody knows/, (attic) => { attic.disk.blind.add(COMPUTER); }],
    ['a newer version made the copy', /was made by Front Desk 0\.1\.10, and this one is older/, (attic) => each(attic, (path) => { if (path.endsWith('copy.json')) change(path, (text) => text.replace('"0.1.8"', '"0.1.10"'))(attic); })],
    ['the clock stands before the copy', /^The copy is of 2026-12-24 05:07 UTC, and here it is 2026-12-24 05:06 UTC\. Set the clock/, () => { one.at.clock.set(new Date(Date.parse(one.copy) - MINUTE).toISOString()); }],
    ['the copy is too old', /^The copy is of 2026-12-24 05:07 UTC\. If that is right, it is too old/, () => { one.at.clock.set(new Date(Date.parse(one.copy) + 694 * DAY).toISOString()); }],
    ['a desk still answers there', /^A desk answers at https:\/\/attic\.hanna\.example:8443 now\./, () => { one.at.own.silent = false; }],
    ['there is no copy', /^No copy of a desk lies in \/srv\/copies\/front-desk\./, (attic) => each(attic, (path) => attic.disk.files.delete(path))],
    ['no copy is whole', /^No copy in \/srv\/copies\/front-desk can be read back whole/, (attic) => each(attic, (path) => { if (path.endsWith('desk.json')) change(path, (text) => text.replace('"form"', '"forM"'))(attic); })],
    ['its disk is not there', /^\/srv\/copies\/front-desk is not there\. Is its disk plugged in\?/, (attic) => { attic.disk.out.add('/srv/copies'); }],
    ['nobody can write there', /^Nobody can read or write ~\/desk/, (attic) => { attic.disk.shut.add(DESK); }],
  ];
  const now = one.at.clock.now();
  for (const [what, words, does] of cases) {
    const attic = one.dies();
    does(attic);
    const before = new Map(attic.disk.files);
    const { code, says: told } = await attic.goesBack();
    assert.deepEqual([code, words.test(told), told.endsWith('Nothing is written.')], [1, true, true], `${what}: ${told}`);
    assert.deepEqual(attic.disk.files, before, what);
    one.at.clock.set(now);
  }
  const attic = one.dies();
  const wrong = await attic.types('go-back', ROOT, DESK, '--name', 'Gable');
  assert.deepEqual([wrong.code, wrong.says], [1, 'The desk "attic" knows no computer "Gable". It knows Studio, Attic, Mill. --name takes the one on which the desk ran. Nothing is written.']);
  assert.match((await attic.types('go-back', ROOT, '/srv/nowhere/desk', '--name', 'Attic')).says, /^\/srv\/nowhere\/desk cannot be made: the folder above it is not there\./);
  for (const typed of [['go-back', ROOT, DESK], ['go-back', ROOT, '--name', 'Attic'], ['go-back', ROOT, DESK, '--name', 'Attic', '--keys', 'none']]) assert.equal((await attic.types(...typed)).code, 2, typed.join(' '));
  assert.deepEqual([...ownOf(attic).keys()], []);
});

test('the computer that keeps the copies becomes the desk once its old files are away, and until then nothing is written', async () => {
  const one = await used();
  const attic = one.dies();
  const [KEY, theirs] = ['~/.config/front-desk/key', one.studio.studio.disk.files];
  for (const path of [KEY, COMPUTER]) attic.disk.files.set(path, theirs.get(path)!);
  const refused = async (words: RegExp) => {
    const before = new Map(attic.disk.files);
    const { code, says: told } = await attic.goesBack();
    assert.deepEqual([code, words.test(told), told.endsWith('Nothing is written.')], [1, true, true], told);
    assert.deepEqual(attic.disk.files, before);
  };
  await refused(/move the file and ~\/\.config\/front-desk\/key away and type the same again/);
  attic.disk.files.delete(COMPUTER);
  await refused(/^~\/\.config\/front-desk\/key is the key of "Studio" for this desk, and no two computers may have one\. Move it away and type the same again/);
  attic.disk.files.delete(KEY);
  assert.equal((await attic.goesBack()).code, 0);
  await attic.starts();
  await one.page.reload();
  assert.equal(one.page.state.given?.you.name, 'Hanna Wilk', 'the desk runs');
});

test('go-back makes the folder of the desk in the new place on a computer that has nothing yet, and no other folder above it', async () => {
  const one = await used();
  const goes = (folder: string) => {
    const attic = one.dies();
    /** A real key lies in `data/computer` there, so making it makes `data/`. Here it lies at the old name. */
    const { change } = attic.disk;
    attic.disk.change = (path, ...more) => { if (path.endsWith('computer.json')) attic.disk.folders.add('~/.oma/front-desk/data'); return change(path, ...more); };
    return attic.types('go-back', ROOT, folder, '--name', 'Attic');
  };
  const [made, other] = [await goes('~/.oma/front-desk/data/desk'), await goes('~/.oma/front-desk/elsewhere/desk')];
  assert.deepEqual([made.code, other.code], [0, 1], `${made.says}\n${other.says}`);
});

test('no desk is made whose new questions would have numbers that no desk takes', async () => {
  const one = await copiedHouse();
  const { files } = one.at.own.disk;
  files.set('desk/desk.json', files.get('desk/desk.json')!.replace('90001', '999999000'));
  await one.copies();
  const attic = one.dies();
  const before = new Map(attic.disk.files);
  const { code, says: told } = await attic.goesBack();
  assert.deepEqual([code, told], [1, 'The questions in "Halden" begin at 999999000 in desk.json of the copy. After the return they would begin above 1000000000, and no desk starts with that, so none is made out of this copy. Nothing is written.']);
  assert.deepEqual(attic.disk.files, before);
});

test('a disk without room or one that is closed while it writes leaves no desk, and typed again it goes on', async () => {
  const one = await used();
  const attic = one.dies();
  attic.disk.full = true;
  const { code, says: told } = await attic.goesBack();
  assert.deepEqual([code, told], [5, 'There is no room on the disk for ~/.config/front-desk/key. Make room and type the same again: it goes on from here. ~/desk is no desk yet.']);
  attic.disk.full = false;
  attic.disk.shut.add(`${DESK}.coming/people.jsonl`);
  const second = await attic.goesBack();
  assert.deepEqual([second.code, second.says], [5, 'people.jsonl could not be read or written. See whether this account may write there and type the same again: it goes on from here. ~/desk is no desk yet.']);
  attic.disk.shut.clear();
  assert.deepEqual([(await attic.goesBack()).code, attic.disk.isThere(`${DESK}.coming`)], [0, false]);
});

test('an empty folder gives way to the desk, and a copy that is not whole to the one before it', async () => {
  const one = await used();
  const newer = await one.copies();
  const attic = one.dies();
  attic.disk.folders.add(DESK);
  attic.disk.files.set(`${ROOT}/${newer.replaceAll(':', '-')}/talk.jsonl`, 'no line');
  const { code, says: told } = await attic.goesBack();
  const [first, second] = told.split('\n');
  assert.deepEqual([code, first, second!.includes('as it was 2026-12-24 05:07 UTC')], [0, 'The newest copy, of 2026-12-25 05:17 UTC, is not whole, so this is an earlier one.', true], told);
});

test('the files of the copy come with it, each to the letter', async () => {
  const one = await copiedHouse();
  await one.at.own.computer('Mill').ask(decision({ files: [file('plan.png'), file('list.png')] }), { project: 'Intake' });
  const { disk } = one.at.own;
  await one.copies();
  const attic = one.dies();
  assert.equal((await attic.goesBack()).code, 0);
  const files = attic.lies(`${DESK}/files`);
  assert.equal(files.length, 2);
  for (const path of files) assert.equal(attic.disk.files.get(path), disk.files.get(path.replace(DESK + '/', '')));
  /** The next copy is made of the new desk, and holds what this one held. */
  await attic.starts();
  await one.copies();
  const notes = one.studio.studio.notes();
  assert.deepEqual([notes?.why, notes?.missing], [null, undefined]);
  const { copy } = one.studio.studio.copiesIn(ROOT).at(-1)!;
  assert.deepEqual([copy.files.length, copy.went_back !== null], [2, true]);
});

test('no number of a question and no mark of a letter comes twice, after two returns to one copy either', async () => {
  const one = await copiedHouse();
  const { studio } = one;
  const asks = async (n: number) => studio.asks(decision({ text: `Question ${n}?` }));
  const item = [await asks(1), await asks(2)] as const;
  await one.answers(item[1], '30 days');
  await one.copies();
  const numbers: string[] = [...item];
  const goesOn = async () => {
    for (let n = 0; n < 3; n += 1) numbers.push(await asks(numbers.length + 1));
    await one.answers(item[0], '14 days');
    await one.soon();
  };
  await goesOn();
  for (const [name, ms] of [['one', MINUTE], ['two', 4 * MINUTE], ['three', DAY]] as const) {
    const attic = one.dies(name);
    one.at.clock.set(new Date(Date.parse(one.at.clock.now()) + ms).toISOString());
    assert.equal((await attic.goesBack()).code, 0);
    await attic.starts();
    await one.page.reload();
    await one.soon();
    await goesOn();
  }
  assert.deepEqual([numbers.length, new Set(numbers).size], [14, 14], numbers.join());
  const marks = studio.thread.got.flatMap((text) => /^\[front-desk (\d+\/\d+)\]/m.exec(text)?.[1] ?? []);
  assert.deepEqual([marks.length, new Set(marks).size], [5, 5], studio.thread.got.join('\n---\n'));
  /** Whatever was lost in between had a lower one, however many there were in one minute. */
  assert.ok(marks.slice(2).every((mark) => Number(mark.split('/')[1]) > 100), marks.join());
});

test('it prints what the design shows, letter for letter', () => {
  const copy = '2026-12-28T00:03:00.000Z';
  assert.equal(back({ root: '/srv/copies/front-desk', folder: DESK, name: 'Attic' }, { copy, desk: 'ask', begins: [{ area: 'Home', first: 2150 }], back: ['140', '149'], closed: ['144', '147'], unused: ['146', '150'], newer: null, alone: ['139', '142', '151']}), [
    '~/desk is the desk "ask" as it was 2026-12-28 00:03 UTC, and this computer is "Attic". New questions begin at 2150.', '2 answers had not reached their agent, and are taken back: 140, 149.', '2 open questions would order an act, and are closed: 144, 147.',
    '2 answers order an act and were not used: 146, 150. Nobody can use them now.', '3 open questions came from the old Attic, and no thread gets their answers: 139, 142, 151. Whoever leads their area withdraws them, and asks anew what is needed.', '',
    'Next:', '1. The old Attic never starts the desk with its disk again: end its service, or empty that disk.', '2. Start the desk: front-desk-service ~/desk', '3. Turn on notifications on each device.',
  ].join('\n'));
});
