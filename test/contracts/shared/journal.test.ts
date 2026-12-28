import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import test, { type TestContext } from 'node:test';
import { invented } from '../../../sim/ports/shared/journal.ts';
import { makeDisk } from '../../../sim/things/disk.ts';
import { after, comparedIn, linesFor, NOTHING } from '../../../src/print/domain/memory.ts';
import { writeDoubts } from '../../../src/print/forms/doubts.ts';
import { readList, writeList } from '../../../src/print/forms/list.ts';
import { readLine, writeLine } from '../../../src/print/forms/prints.ts';
import { fileJournal } from '../../../src/shared/adapters/journal/file.ts';
import type { Journal } from '../../../src/shared/ports/journal.ts';
import { hurt, keptNames, waitedForDisk } from '../../driver/cut.ts';
import { folderFor, savedText } from '../../driver/folder.ts';

/** `open` starts the program anew over the same file. `cutAt` runs something and cuts it at that change, and says whether it came so far. */
type Place = { open(): Journal; put(text: string): Promise<void>; aside(): Promise<string | null>; cutAt(change: number, run: () => Promise<unknown>): Promise<boolean>; full(run: () => Promise<unknown>): Promise<void> };

function contract(side: string, make: (t: TestContext) => Promise<Place>) {
  test(`${side} journal: gives back its lines in order, also to the next start; without a file it says so`, async (t) => {
    const place = await make(t);
    const journal = place.open();
    assert.equal(await journal.lines(), 'nothing there');
    for (const line of ['one', 'two']) assert.equal(await journal.add(line), 'written');
    assert.deepEqual([await journal.lines(), await place.open().lines()], [['one', 'two'], ['one', 'two']]);
  });
  test(`${side} journal: keeps only the lines it is told to`, async (t) => {
    const place = await make(t);
    const journal = place.open();
    await journal.add('one');
    assert.equal(await journal.keep(['two', 'three']), 'written');
    await journal.add('four');
    assert.deepEqual(await place.open().lines(), ['two', 'three', 'four']);
    await journal.keep([]);
    assert.deepEqual(await place.open().lines(), []);
  });
  test(`${side} journal: a half line at the end is none; reading leaves it, and the first writing of either kind sets it aside`, async (t) => {
    for (const how of ['add', 'keep'] as const) {
      const place = await make(t);
      await place.put('\u00e9n\ntw');
      const journal = place.open();
      assert.deepEqual([await journal.lines(), await place.aside()], [['\u00e9n'], null]);
      assert.equal(await (how === 'add' ? journal.add('three') : journal.keep(['\u00e9n', 'three'])), 'written');
      assert.deepEqual(await place.open().lines(), ['\u00e9n', 'three']);
      assert.equal(await place.aside(), 'tw\n');
    }
  });
  test(`${side} journal: after a cut at any change the lines before it are all there`, async (t) => {
    for (let change = 1; ; change += 1) {
      const place = await make(t);
      const journal = place.open();
      await journal.add('one');
      const cut = await place.cutAt(change, async () => { await journal.add('two'); await journal.keep(['one', 'two', 'three']); });
      const lines = await place.open().lines() as readonly string[];
      assert.deepEqual(lines, ['one', 'two', 'three'].slice(0, lines.length), `cut at change ${change}`);
      assert.ok(lines.length >= Math.min(change, 2));
      if (!cut) { assert.ok(change > 3); break; }
    }
  });
  test(`${side} journal: without room it says so, and the lines before stay as they were`, async (t) => {
    const place = await make(t);
    const journal = place.open();
    await place.full(async () => { assert.equal(await journal.add('none'), 'no room'); });
    assert.equal(await journal.add('one'), 'written');
    await place.full(async () => { assert.equal(await journal.add('two'), 'no room'); });
    await place.full(async () => { assert.equal(await journal.keep(['three']), 'no room'); });
    assert.equal(await journal.add('four'), 'written');
    assert.deepEqual(await place.open().lines(), ['one', 'four']);
    assert.equal(await place.aside(), null);
  });
}

contract('simulated', async () => {
  const disk = makeDisk();
  return {
    open: () => invented(disk),
    put: async (text) => { disk.files.set('journal.jsonl', text); },
    aside: async () => disk.files.get('journal.jsonl.half') ?? null,
    async cutAt(change, run) { disk.cutAt(change); const came = await disk.orCut(run()); disk.mend(); return came === 'cut'; },
    async full(run) { disk.full = true; await run(); disk.full = false; },
  };
});
contract('real', async (t) => {
  const folder = await folderFor(t);
  return {
    open: () => fileJournal(folder.path('own/journal.jsonl')),
    put: (text) => folder.put('own/journal.jsonl', text),
    aside: () => folder.text('own/journal.jsonl.half'),
    cutAt: async (change, run) => await hurt(change, 'cut', run) >= change,
    async full(run) { await hurt(1, 'full', run); },
  };
});

test('real journal: it is read in parts, and no line and no letter is lost where two of them meet', async (t) => {
  const folder = await folderFor(t);
  /** Three bytes each, so that some letter lies in two parts, and a half line that is longer than one. */
  const [long, half] = ['\u20ac'.repeat(900_001), '\u20ac'.repeat(700_001)];
  await folder.put('journal.jsonl', `one\n${long}\n\u2028two\r\n${half}`);
  const journal = fileJournal(folder.path('journal.jsonl'));
  const isWhole = async (...more: string[]) => { const lines = await journal.lines() as readonly string[]; return lines.length === 3 + more.length && lines[0] === 'one' && lines[1] === long && lines[2] === '\u2028two\r' && more.every((one, at) => lines[3 + at] === one); };
  assert.ok(await isWhole());
  assert.equal(await journal.add('three'), 'written');
  assert.ok(await isWhole('three') && await folder.text('journal.jsonl.half') === `${half}\n`);
});

test('real journal: a file that cannot be read is no empty one', async (t) => {
  const folder = await folderFor(t);
  await folder.put('journal.jsonl/file', '');
  for (const path of ['journal.jsonl', 'journal.jsonl/file/journal.jsonl']) {
    const journal = fileJournal(folder.path(path));
    assert.deepEqual([await journal.lines(), await journal.add('one'), await journal.keep([])], ['could not ask', 'could not ask', 'could not ask'], path);
  }
});

test('real journal: a disk that gives this account no more room is a full one, and any other failure is not', async (t) => {
  for (const [code, said] of [['ENOSPC', 'no room'], ['EDQUOT', 'no room'], ['EACCES', 'could not ask']] as const) {
    const journal = fileJournal((await folderFor(t)).path('journal.jsonl'));
    await hurt(1, 'full', async () => { assert.equal(await journal.add('one'), said, code); }, code);
  }
});

test('real journal: after a failure that is no full disk the next line does not stand behind half of the one before', async (t) => {
  const folder = await folderFor(t);
  const journal = fileJournal(folder.path('journal.jsonl'));
  await journal.add('one');
  await hurt(1, 'full', async () => { assert.equal(await journal.add('two'), 'could not ask'); }, 'EIO');
  assert.equal(await journal.add('three'), 'written');
  assert.deepEqual(await journal.lines(), ['one', 'three']);
});

test('real journal: a new file is still there after the power failed, because its name is on the disk too', { skip: process.platform === 'win32' }, async (t) => {
  const folder = await folderFor(t);
  const journal = fileJournal(folder.path('journal.jsonl'));
  const [first, second, anew] = [await keptNames(() => journal.add('one')), await keptNames(() => journal.add('two')), await keptNames(() => journal.keep(['three']))];
  assert.deepEqual([first, second, anew], [[folder.path('')], [], [folder.path('')]]);
});

test('real journal: one account alone may read it', { skip: process.platform === 'win32' }, async (t) => {
  const folder = await folderFor(t);
  await fileJournal(folder.path('own/journal.jsonl')).add('one');
  assert.deepEqual([(await stat(folder.path('own'))).mode & 0o777, (await stat(folder.path('own/journal.jsonl'))).mode & 0o777], [0o700, 0o600]);
});

test('real journal: every line is on the disk before it says "written"', async (t) => {
  const journal = fileJournal((await folderFor(t)).path('journal.jsonl'));
  assert.deepEqual(await waitedForDisk(async () => { await journal.add('one'); await journal.add('two'); await journal.keep(['three']); }), [true, true, true]);
});

test('real journal: reads what form 1 wrote, and doubts.json comes out of it byte for byte', async (t) => {
  const folder = await folderFor(t);
  await folder.put('prints.jsonl', await savedText('print/prints/1.jsonl'));
  const lines = await fileJournal(folder.path('prints.jsonl')).lines();
  assert.ok(typeof lines !== 'string' && lines.length === 12);
  const read = lines.map((line) => { const said = readLine(line); assert.ok(said.ok, line); return said.value; });
  /** Up to 0.1.2 a page counted the days since its entries. Their fields are still written, and say that nothing was counted. */
  const uncounted = (line: string) => { const said = JSON.parse(line); return said.kind === 'page' ? { ...said, day: null, differed: said.differed.map((one: object) => ({ ...one, days: 0 })) } : line; };
  assert.deepEqual(read.map((line) => line.kind === 'page' ? JSON.parse(writeLine(line)) : writeLine(line)), lines.map(uncounted));
  const now = '2031-03-10T10:00:00.000Z';
  const memory = read.reduce(after, NOTHING);
  assert.equal(writeDoubts(comparedIn(memory, [])), await savedText('print/doubts/1.json'));
  assert.deepEqual(linesFor(memory, now).reduce(after, NOTHING), memory);
  const list = await savedText('print/list/1.json');
  const said = readList(list);
  assert.equal(said.ok && writeList(said.value), list);
});
