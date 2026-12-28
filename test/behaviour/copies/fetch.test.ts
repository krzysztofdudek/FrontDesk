import assert from 'node:assert/strict';
import test from 'node:test';
import { decision, file } from '../../../sim/worlds/agents-ask.ts';
import { copiedDesk, HOUR, LOOKS, PARTS, ROOT, type CopiedDesk } from '../../../sim/worlds/copied.ts';
import type { Disk } from '../../../sim/things/disk.ts';
import { sumOf } from '../../../src/shared/domain/sum.ts';

const FIRST = '2026-12-23T04-57-00.000Z';
const JOURNALS = ['talk', 'answers', 'questions', 'people'] as const;
/** A desk with something in each journal and in its files, of both areas, and one good copy from before that. */
async function used() {
  const one = await copiedDesk();
  const page = await one.at.browser('Hanna Wilk', 'computer');
  await one.asks('Home', decision({ text: 'Is a caf\u00e9 a shop?', files: [file('plan.png')] }));
  await one.asks('Halden', decision({ files: [file('list.png')] }));
  await one.at.pass(12_000);
  await page.go('1001');
  await page.press('30 days');
  page.close();
  one.attics.files.set('desk/talk.jsonl', `${JSON.stringify({ form: 1, at: one.at.clock.now(), kind: 'alarm', on: 'Mill', name: 'disk', area: 'Halden', from: 'Mill', since: one.at.clock.now(), text: 'The disk is full', night: false })}\n`);
  await one.at.pass(12_000);
  return one;
}
const under = ({ files }: Disk, folder: string) => [...files.keys()].filter((path) => path.startsWith(`${folder}/`));
/** Somebody takes what lies under these names to another place. */
function takesAway({ disk }: CopiedDesk, start: string) { for (const all of [disk.files, disk.folders]) for (const path of [...all.keys()]) if (path.startsWith(start)) all.delete(path); }
const why = (one: CopiedDesk) => { const { why, about } = one.notes()!; return [why, about?.of ?? null]; };
/** Everything that carries the name of a copy opens whole. */
async function allWhole(one: CopiedDesk, says: string) {
  for (const { name } of one.copies()) { const came = await one.openCopy(`${ROOT}/${name}`); assert.equal(typeof came, 'object', `${says}: ${name} is ${came}`); }
}
/** Calls `sees` with each text as it comes to lie on the disk of Studio, and puts there what that gives. */
function changesOnTheWay(one: CopiedDesk, sees: (path: string, text: string) => string) {
  const set = one.disk.files.set.bind(one.disk.files);
  one.disk.files.set = (path, text) => set(path, sees(path, text));
  return () => { one.disk.files.set = set; };
}

test('once a day Studio fetches all that the desk keeps, of every area and to the letter, and both sides know that it held', async () => {
  const one = await used();
  assert.deepEqual(one.copies().map(({ name }) => name), [FIRST]);
  /** Where Studio stands the new day begins at 18:15. */
  one.at.clock.set('2026-12-23T18:03:00.000Z');
  await one.at.pass(LOOKS);
  assert.equal(one.copies().length, 1, 'it is not midnight there');
  await one.at.pass(LOOKS);
  assert.equal(one.copies().length, 2);
  const { name, copy } = one.copies()[1]!;
  assert.match(copy.at, /^2026-12-23T18:/);
  for (const part of PARTS) assert.equal(one.disk.files.get(`${ROOT}/${name}/${part}`), one.attics.files.get(`desk/${part}`), part);
  assert.deepEqual([copy.version, copy.desk, copy.at, copy.went_back], ['0.1.8', 'attic', name.replace(/T(\d\d)-(\d\d)-/, 'T$1:$2:'), null]);
  assert.ok(copy.parts.every(({ lines }) => lines !== 0), 'each journal has something in it');
  for (const { sha256 } of copy.files) assert.equal(one.disk.files.get(`${ROOT}/files/${sha256}.0`), one.attics.files.get(`files/${sha256}.0`));
  assert.equal(copy.files.length, 2);
  assert.deepEqual(one.notes(), { form: 1, tried: copy.at, why: null, held: copy.at, told: true });
  assert.deepEqual(one.told(), { form: 1, tried: copy.at, held: true, copied: copy.at, where: `Studio:${ROOT}` });
  const before = one.calls.length;
  await one.at.pass(3 * LOOKS);
  assert.equal(one.calls.length, before, 'and it does not ask again on the same day');
  assert.deepEqual([one.lies().some((path) => /secrets|calls\.json|copied\.json|\.coming/.test(path)), one.at.own.failed], [false, []]);
});

test('no computer gets a copy or a piece of one that the settings do not name for it, and the desk opens nothing before it has asked for the right', async () => {
  for (const keeper of ['Studio', null] as const) {
    const one = await copiedDesk({ keeper });
    const asked = await one.asks('Home', decision({ files: [file('plan.png')] }));
    const sha256 = under(one.attics, 'files')[0]!.slice(6, 70);
    const read: string[] = [];
    const get = one.attics.files.get.bind(one.attics.files);
    one.attics.files.get = (path) => { read.push(path); return get(path); };
    for (const other of [one.mill, one.attic]) {
      assert.equal((await other.call('copy', {}))?.refused, 'not-yours');
      assert.equal((await other.call('copied', { held: true, copied: one.at.clock.now(), where: '/srv/copies' }))?.refused, 'not-yours');
      for (const of of [...JOURNALS, 'settings']) assert.equal(await other.copyPiece({ of, sha256: null, from: 0, bytes: 100 }), null, of);
      assert.equal(await other.copyPiece({ of: 'file', sha256, from: 0, bytes: 100 }), null);
    }
    assert.deepEqual([asked?.ok, read], [true, []]);
    if (keeper === null) assert.deepEqual([why(one), one.copies(), one.told()], [['not-yours', null], [], null]);
  }
});

test('Studio is cut at each step on its disk, and there is a whole copy or none, and a new one with the next look', async () => {
  const one = await used();
  for (let step = 1; ; step += 1) {
    const [before, all] = [one.copies().length, one.disk];
    one.at.clock.set(new Date(Date.parse(one.at.clock.now()) + 24 * HOUR).toISOString());
    all.mend();
    all.cutAt(step);
    await one.at.pass(LOOKS);
    const isCut = all.isCut();
    await allWhole(one, `cut at step ${step}`);
    assert.ok(one.copies().length >= Math.min(before, 14), `cut at step ${step}: ${one.copies().length} of ${before}`);
    if (!isCut) { assert.ok(step > 12, `${step}`); break; }
    await one.studio.carries();
    await one.at.pass(1000);
    assert.equal(one.notes()!.why, null, `after a cut at step ${step}`);
  }
  assert.deepEqual(one.lies().filter((path) => path.includes('.coming')), [], 'and what a cut left is gone');
});

test('the desk falls silent at each call, and nothing is a copy until all has come', async () => {
  const one = await used();
  await one.nextDay();
  const calls = one.calls.length;
  await one.nextDay();
  const each = one.calls.length - calls;
  assert.ok(each >= 7, `${one.calls.slice(calls)}`);
  for (let call = 1; call < each; call += 1) {
    const before = one.copies().length;
    let n = 0;
    one.meanwhile(() => { n += 1; return n < call; });
    await one.nextDay();
    assert.deepEqual([one.copies().length, one.notes()!.why, one.notes()!.told], [before, 'no-desk', false], `silent from call ${call} on`);
    one.meanwhile(null);
    await one.at.pass(LOOKS);
    assert.deepEqual([one.copies().length, one.notes()!.why, one.told()!.held], [Math.min(before + 1, 14), null, true]);
  }
  /** Only the word of what came of it is lost. */
  one.meanwhile((what) => what !== 'copied');
  await one.nextDay();
  assert.deepEqual([one.notes()!.why, one.notes()!.told, one.told()!.copied === one.notes()!.held], [null, false, false]);
  one.meanwhile(null);
  await one.at.pass(LOOKS);
  assert.deepEqual([one.notes()!.told, one.told()!.copied === one.notes()!.held], [true, true]);
});

test('one letter that the disk of Studio changes in any file of a copy is found when it is read back, and there is never a copy.json', async () => {
  const one = await used();
  const sums = under(one.attics, 'files');
  for (const name of [...PARTS, ...sums]) {
    let isMade = false;
    const back = changesOnTheWay(one, (path, text) => { isMade ||= path.endsWith('copy.json'); return path.endsWith(`/${name}`) ? `${text.slice(0, 20)}#${text.slice(21)}` : text; });
    await one.nextDay();
    assert.deepEqual([one.copies().length, isMade, one.notes()!.why], [1, false, 'wrong-sum'], name);
    assert.deepEqual(one.told(), { ...one.told(), held: false, copied: '2026-12-23T04:57:00.000Z' });
    back();
    takesAway(one, `${ROOT}/files/`);
  }
  await one.nextDay();
  assert.deepEqual([one.copies().length, one.notes()!.why], [2, null]);
});

test('a file that lay on Studio before is read again each day, and one that is damaged there comes anew from the desk', async () => {
  const one = await used();
  await one.nextDay();
  const [path] = under(one.disk, `${ROOT}/files`);
  const whole = one.disk.files.get(path!)!;
  one.disk.files.set(path!, `#${whole.slice(1)}`);
  assert.equal(await one.openCopy(`${ROOT}/${one.copies()[1]!.name}`), 'wrong-sum');
  /** The desk has it no more, so nothing can mend it, and that is said. */
  one.meanwhile((what) => what !== 'file');
  await one.nextDay();
  assert.deepEqual([one.copies().length, one.notes()!.why], [2, 'no-desk']);
  one.meanwhile(null);
  await one.at.pass(LOOKS);
  assert.deepEqual([one.copies().length, one.disk.files.get(path!)], [3, whole]);
  await allWhole(one, 'the damaged one is whole again too');
});

test('a line less in any journal than in the last good copy makes no copy, all earlier ones stay, and status says the way out', async () => {
  for (const of of JOURNALS) {
    const one = await used();
    await one.nextDay();
    const text = one.attics.files.get(`desk/${of}.jsonl`)!;
    /** Of people the last line is no key that the settings name. */
    one.attics.files.set(`desk/${of}.jsonl`, text.split('\n').slice(0, -2).map((line) => `${line}\n`).join(''));
    await one.nextDay();
    assert.deepEqual([one.copies().length, ...why(one)], [2, 'fewer-lines', of]);
    const { code, says } = await one.types('status');
    assert.deepEqual([code, says.includes(`: ${of}.jsonl on the computer of the desk has fewer lines than in the last good copy, so somebody took some out, or its disk lost them. All good copies stay until somebody has looked. When it was meant, move the older copies in ${ROOT} to another place, and the next one counts.`)], [5, true], says);
    takesAway(one, `${ROOT}/2`);
    await one.at.pass(HOUR + LOOKS);
    assert.deepEqual([one.copies().length, one.notes()!.why], [1, null]);
  }
});

test('a journal that is written anew between two pieces brings a new list, and after three of them the next hour', async () => {
  const one = await used();
  const anew = () => { one.attics.files.set('desk/answers.jsonl', one.attics.files.get('desk/answers.jsonl')!.replace('"form":1,', '"form":1, ')); };
  let changes = 1;
  one.meanwhile((what) => { if (what === 'answers' && changes > 0) { changes -= 1; anew(); } });
  await one.nextDay();
  assert.deepEqual([one.copies().length, one.notes()!.why, one.calls.filter((what) => what === 'copy').length], [2, null, 2]);
  assert.equal(one.disk.files.get(`${ROOT}/${one.copies()[1]!.name}/answers.jsonl`), one.attics.files.get('desk/answers.jsonl'));
  changes = Infinity;
  const before = one.calls.length;
  await one.nextDay();
  assert.deepEqual([one.copies().length, one.notes()!.why, one.calls.slice(before).filter((what) => what === 'copy').length], [2, 'changes', 3]);
  await one.at.pass(HOUR / 2);
  assert.equal(one.calls.slice(before).filter((what) => what === 'copy').length, 3, 'it waits an hour');
  changes = 0;
  await one.at.pass(HOUR / 2);
  assert.deepEqual([one.copies().length, one.notes()!.why], [3, null]);
});

test('what an agent asks while a copy is on its way is in it whole or not at all', async () => {
  const one = await used();
  let asks = true;
  one.meanwhile(async (what) => { if (what === 'questions' && asks) { asks = false; await one.asks('Halden', decision({ text: 'How many?', files: [file('new.png')] })); } });
  await one.nextDay();
  const holds = (at: number) => { const { name, copy } = one.copies()[at]!; const lines = one.disk.files.get(`${ROOT}/${name}/questions.jsonl`)!; return [lines.includes('How many?'), copy.files.length, lines.endsWith('\n')]; };
  assert.deepEqual([holds(1), one.calls.filter((what) => what === 'copy').length], [[false, 2, true], 1], 'a journal that only grew needs no new list');
  /** Half a line is being written. */
  one.attics.files.set('desk/talk.jsonl', `${one.attics.files.get('desk/talk.jsonl')}{"form":1,"at`);
  await one.nextDay();
  assert.deepEqual([one.notes()!.why, holds(2), one.disk.files.get(`${ROOT}/${one.copies()[2]!.name}/talk.jsonl`)!.endsWith('\n')], [null, [true, 3, true], true]);
});

test('a journal of the desk with a line that nobody can read, and settings with which no desk starts, are no copy, and status names the place', async () => {
  const one = await used();
  await one.nextDay();
  const breaks = async (path: string, change: (text: string) => string, says: RegExp, is: unknown) => {
    const text = one.attics.files.get(path)!;
    one.attics.files.set(path, change(text));
    await one.nextDay();
    const { code, says: said } = await one.types('status');
    assert.deepEqual([one.copies().length, code, why(one)], [2, 5, is], path);
    assert.match(said, says);
    one.attics.files.set(path, text);
  };
  for (const of of JOURNALS) await breaks(`desk/${of}.jsonl`, (text) => `${text}no line\n`, new RegExp(`: line \\d+ of ${of}\\.jsonl on the computer of the desk cannot be read\\. Somebody has to mend it there\\.`), ['damaged', of]);
  /** Somebody has written these since the desk started, and the copy takes them as they lie there. */
  await breaks('desk/desk.json', (text) => text.replace('"port": 4600', '"port": 0'), /: line 6 of desk\.json on the computer of the desk cannot be read/, ['damaged', 'settings']);
  await breaks('desk/desk.json', (text) => { const all = JSON.parse(text); all.people[0].keys = []; return JSON.stringify(all); }, /: the desk\.json of the desk does not fit its people and their keys/, ['misfit', null]);
  await one.nextDay();
  assert.deepEqual([one.copies().length, one.notes()!.why], [3, null]);
});

test('a file that is damaged at the desk makes no copy, and status on Studio names it with its question', async () => {
  const one = await used();
  const [sha256] = under(one.attics, 'files').map((path) => path.slice(6, 70));
  const whole = one.attics.files.get(`files/${sha256}.0`)!;
  one.attics.files.set(`files/${sha256}.0`, `#${whole.slice(1)}`);
  await one.nextDay();
  assert.deepEqual([one.copies().length, one.notes()!.about], [1, { of: 'file', line: null, sha256, name: 'plan.png', item: 1001 }]);
  const { code, says } = await one.types('status');
  assert.equal(code, 5);
  assert.ok(says.includes(`No copy of the desk "attic" since 2026-12-23 04:57 UTC: the file "plan.png" of question 1001 is damaged on the disk of the desk, and no copy counts until that is mended. On the computer of the desk it is what begins with ${sha256} in the folder "files".`), says);
  one.attics.files.set(`files/${sha256}.0`, whole);
  await one.at.pass(HOUR + LOOKS);
  assert.deepEqual([one.copies().length, one.notes()!.why], [2, null]);
  /** One that is not there any more is in no list, and what an earlier copy has of it stays. */
  one.attics.files.delete(`files/${sha256}.0`);
  await one.nextDay();
  assert.deepEqual([one.copies().length, one.copies().at(-1)!.copy.files.length, one.disk.files.get(`${ROOT}/files/${sha256}.0`)], [3, 1, whole]);
});

test('without its disk there is no copy and no folder, whether it was never there, is taken out between two days, or in the middle', async () => {
  const never = await copiedDesk({ folders: [] });
  assert.deepEqual([never.notes()!.why, never.lies(), never.disk.isThere(ROOT)], ['no-folder', [], false]);
  assert.deepEqual([never.told()!.held, never.told()!.copied], [false, null]);
  const one = await used();
  const steps = one.lies();
  one.disk.out.add('/srv/copies');
  const { code, says } = await one.types('status');
  assert.deepEqual([code, says.split('\n').at(-1)], [5, `No copy of the desk "attic" since 2026-12-23 04:57 UTC: ${ROOT} is not there. Is its disk plugged in?`], 'also before anybody tried again');
  await one.nextDay();
  assert.deepEqual([one.notes()!.why, one.lies()], ['no-folder', steps]);
  one.disk.out.clear();
  await one.at.pass(HOUR + LOOKS);
  assert.deepEqual([one.notes()!.why, one.copies().length], [null, 2]);
  for (const what of ['copy', 'talk', 'people', 'file']) {
    const [before, lies] = [one.copies().length, one.disk.files.size];
    takesAway(one, `${ROOT}/files/`);
    one.meanwhile((now) => { if (now === what) one.disk.out.add('/srv/copies'); });
    await one.nextDay();
    assert.deepEqual([one.notes()!.why, one.copies().length], ['no-folder', before], what);
    assert.ok(one.disk.files.size <= lies + 4, 'nothing lies on another disk');
    one.disk.out.clear();
    one.meanwhile(null);
    await one.at.pass(HOUR + LOOKS);
    assert.deepEqual([one.notes()!.why, one.copies().length], [null, before + 1]);
  }
});

test('a disk that would keep less than 5 GB, that is full or that is closed gets no copy and loses none', async () => {
  const one = await used();
  for (const [change, back, is] of [
    [() => { one.disk.free = 5_000_000_000; }, () => { one.disk.free = 100_000_000_000; }, 'no-room'],
    [() => { one.disk.full = true; }, () => { one.disk.full = false; }, 'no-room'],
    [() => { one.disk.shut.add(ROOT); }, () => { one.disk.shut.clear(); }, 'closed-folder'],
  ] as const) {
    const before = one.lies();
    change();
    await one.nextDay();
    const { code } = await one.types('status');
    assert.equal(code, 5, is);
    back();
    /** With a full disk nobody could write down why, either. */
    if (is !== 'no-room' || one.notes()!.why !== null) assert.equal(one.notes()!.why, is);
    assert.deepEqual(one.lies(), before, is);
    await one.at.pass(HOUR + LOOKS);
    assert.equal(one.notes()!.why, null);
  }
});

test('fourteen copies stay, an older one goes only when a new one held, and with it the files that no other names', async () => {
  const one = await used();
  await one.nextDay();
  const { sha256 } = one.copies()[1]!.copy.files[0]!;
  one.attics.files.delete(`files/${sha256}.0`);
  for (let lie = one.copies().length; lie < 14; lie += 1) await one.nextDay();
  const all = one.copies().map(({ name }) => name);
  const path = `${ROOT}/files/${sha256}.0`;
  assert.deepEqual([all.length, all[0], one.disk.files.has(path)], [14, FIRST, true]);
  one.meanwhile((what) => what !== 'people');
  await one.nextDay();
  assert.deepEqual(one.copies().map(({ name }) => name), all, 'the new one did not hold');
  /** While it is not known to be whole, none of those before goes. */
  one.meanwhile(null);
  let least = 14;
  const back = changesOnTheWay(one, (_path, text) => { least = Math.min(least, one.copies().length); return text; });
  await one.at.pass(LOOKS);
  back();
  assert.deepEqual([one.copies().length, one.copies()[0]!.name, one.copies().at(-1)!.name > all.at(-1)!, least], [14, all[1], true, 14]);
  assert.ok(one.disk.files.has(path), 'the second copy names it still');
  await one.nextDay();
  assert.deepEqual([one.copies()[0]!.name, one.disk.files.has(path), one.lies().filter((one) => one.startsWith('files/')).length], [all[2], false, 1]);
  await allWhole(one, 'those that stay');
});

test('a copy of another desk and a folder with another name are nobody\'s to take away', async () => {
  const one = await used();
  const { name } = one.copies()[0]!;
  const text = one.disk.files.get(`${ROOT}/${name}/copy.json`)!;
  const other = '2026-01-01T00-00-00.000Z';
  one.disk.files.set(`${ROOT}/${other}/copy.json`, text.replace('"attic"', '"gable"').replace(/"at": "[^"]*"/, '"at": "2026-01-01T00:00:00.000Z"').replace(/"lines": \d+/g, '"lines": 999'));
  one.disk.files.set(`${ROOT}/mine/letter.txt`, 'keep it');
  for (let day = 0; day < 15; day += 1) await one.nextDay();
  assert.deepEqual([one.notes()!.why, one.copies().length, one.copies()[0]!.name, one.disk.files.get(`${ROOT}/mine/letter.txt`)], [null, 15, other, 'keep it']);
});

test('after a start Studio goes by what it wrote down, and a wrong clock brings one copy a day and no more', async () => {
  const one = await used();
  await one.studio.carries();
  await one.at.pass(HOUR);
  assert.equal(one.copies().length, 1);
  /** The clock of Studio alone goes a year ahead, and later back. */
  one.disk.files.set('~/.config/front-desk/copies.json', JSON.stringify({ ...one.notes(), tried: '2027-12-23T04:57:00.000Z' }));
  await one.studio.carries();
  await one.at.pass(3 * HOUR);
  assert.equal(one.copies().length, 2);
  /** Its folder is empty, though the last one held today. */
  takesAway(one, `${ROOT}/`);
  assert.match((await one.types('status')).says, /it does not lie in \/srv\/copies\/front-desk any more/);
  await one.at.pass(LOOKS);
  assert.deepEqual([one.copies().length, sumOf(one.disk.files.get(`${ROOT}/${one.copies()[0]!.name}/people.jsonl`)!)], [1, sumOf(one.attics.files.get('desk/people.jsonl')!)]);
});

test('whoever goes back to a copy gets the newest one that is whole, to the letter, or the word for why there is none', async () => {
  const one = await used();
  assert.deepEqual([await one.newestCopy('/srv/nothing'), await one.openCopy(`${ROOT}/2026-01-01T00-00-00.000Z`), await one.openCopy('/srv/nothing/2026-01-01T00-00-00.000Z')], ['no-folder', 'no-folder', 'no-folder']);
  await one.nextDay();
  await one.nextDay();
  const names = one.copies().map(({ name }) => name);
  const newest = async (root = ROOT) => { const came = await one.newestCopy(root); return typeof came === 'string' ? came : came.path; };
  assert.deepEqual([await newest(), await newest(`${ROOT}/`)], Array(2).fill(`${ROOT}/${names[2]}`));
  const came = await one.openCopy(`${ROOT}/${names[2]}/`);
  assert.ok(typeof came === 'object');
  assert.deepEqual([came.copy, came.settings], [one.copies()[2]!.copy, one.attics.files.get('desk/desk.json')]);
  for (const of of JOURNALS) assert.equal(came.journals[of].map((line) => `${line}\n`).join(''), one.attics.files.get(`desk/${of}.jsonl`), of);
  one.disk.files.delete(`${ROOT}/${names[2]}/people.jsonl`);
  assert.deepEqual([await one.openCopy(`${ROOT}/${names[2]}`), await newest()], ['wrong-sum', `${ROOT}/${names[1]}`]);
  for (const name of names) one.disk.files.set(`${ROOT}/${name}/copy.json`, '{');
  assert.equal(await newest(), 'damaged');
  one.disk.folders.add('/srv/empty');
  assert.equal(await newest('/srv/empty'), 'none');
});
