import assert from 'node:assert/strict';
import files, { lstat, mkdir, rename, stat, writeFile } from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import test, { type TestContext } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { invented } from '../../../sim/ports/shared/journal.ts';
import { makeDisk } from '../../../sim/things/disk.ts';
import { fileJournal } from '../../../src/shared/adapters/journal/file.ts';
import { ownJournal } from '../../../src/shared/adapters/journal/own.ts';
import type { Journal } from '../../../src/shared/ports/journal.ts';
import { hurt, keptNames, waitedForDisk } from '../../driver/cut.ts';
import { folderFor } from '../../driver/folder.ts';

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

for (const [side, at] of [['real own', '.config/front-desk'], ['real moved', '.oma/front-desk/data/computer']] as const) {
  contract(side, async (t) => {
    const folder = await folderFor(t);
    const home = folder.path('home');
    await mkdir(folder.path(`home/${at}`), { recursive: true, mode: 0o700 });
    return {
      open: () => ownJournal(home, 'journal.jsonl'),
      put: (text) => folder.put(`home/${at}/journal.jsonl`, text),
      aside: () => folder.text(`home/${at}/journal.jsonl.half`),
      cutAt: async (change, run) => await hurt(change, 'cut', run) >= change,
      async full(run) { await hurt(1, 'full', run); },
    };
  });
}

test('real own journal: what was moved after the look at the place is read and written at the new one', async (t) => {
  for (const [call, does, came, holds] of [['open', 'lines', ['one'], 'one\n'], ['stat', 'add', 'written', 'one\ntwo\n']] as const) {
    const folder = await folderFor(t);
    const home = folder.path('home');
    await folder.put('home/.config/front-desk/journal.jsonl', 'one\n');
    const journal = ownJournal(home, 'journal.jsonl');
    const real = files[call] as (...all: unknown[]) => Promise<unknown>;
    let isMoved = false;
    (files as unknown as Record<string, unknown>)[call] = async (...all: unknown[]) => {
      if (!isMoved) {
        isMoved = true;
        await mkdir(`${home}/.oma/front-desk/data`, { recursive: true });
        await rename(`${home}/.config/front-desk`, `${home}/.oma/front-desk/data/computer`);
        await writeFile(`${home}/.config/front-desk`, '');
      }
      return real(...all);
    };
    syncBuiltinESMExports();
    try { assert.deepEqual(await (does === 'add' ? journal.add('two') : journal.lines()), came, call); } finally {
      (files as unknown as Record<string, unknown>)[call] = real;
      syncBuiltinESMExports();
    }
    assert.equal(await folder.text('home/.oma/front-desk/data/computer/journal.jsonl'), holds, call);
  }
});

test('real own journal: writing makes no folder, and without one nothing is there', async (t) => {
  const folder = await folderFor(t);
  const journal = ownJournal(folder.path('home'), 'journal.jsonl');
  assert.deepEqual([await journal.lines(), await journal.add('one'), await journal.keep([])], ['nothing there', 'could not ask', 'could not ask']);
  await assert.rejects(lstat(folder.path('home')), { code: 'ENOENT' });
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

/** The hold that another program has on a journal while it writes. */
function writing(lock: string): DatabaseSync {
  const other = new DatabaseSync(lock);
  other.exec('PRAGMA journal_mode = MEMORY; BEGIN EXCLUSIVE');
  return other;
}

test('real journal: a line that another program is writing is waited for, and is not taken for a cut one', async (t) => {
  for (const how of ['add', 'keep'] as const) {
    const folder = await folderFor(t);
    await folder.put('journal.jsonl', 'one\ntw');
    const other = writing(folder.path('journal.jsonl.lock'));
    let rests = 0;
    const journal = fileJournal(folder.path('journal.jsonl'), async () => {
      rests += 1;
      await folder.put('journal.jsonl', 'one\ntwo\n');
      other.close();
    });
    assert.equal(await (how === 'add' ? journal.add('three') : journal.keep(['one', 'two', 'three'])), 'written', how);
    assert.deepEqual([rests, await journal.lines(), await folder.text('journal.jsonl.half')], [1, ['one', 'two', 'three'], null], how);
  }
});

test('real journal: while another program holds it for good nothing is written, and reading asks for no hold', async (t) => {
  const folder = await folderFor(t);
  await folder.put('journal.jsonl', 'one\ntw');
  const other = writing(folder.path('journal.jsonl.lock'));
  t.after(() => other.close());
  const journal = fileJournal(folder.path('journal.jsonl'), async () => {});
  assert.deepEqual([await journal.add('two'), await journal.keep([]), await journal.lines(), await folder.text('journal.jsonl')], ['could not ask', 'could not ask', ['one'], 'one\ntw']);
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
  const modeOf = async (path: string) => (await stat(folder.path(path))).mode & 0o777;
  assert.deepEqual([await modeOf('own'), await modeOf('own/journal.jsonl'), await modeOf('own/journal.jsonl.lock')], [0o700, 0o600, 0o600]);
});

test('real journal: every line is on the disk before it says "written"', async (t) => {
  const journal = fileJournal((await folderFor(t)).path('journal.jsonl'));
  assert.deepEqual(await waitedForDisk(async () => { await journal.add('one'); await journal.add('two'); await journal.keep(['three']); }), [true, true, true]);
});
