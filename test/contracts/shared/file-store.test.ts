import assert from 'node:assert/strict';
import files, { cp, lstat, mkdir, rename, stat, statfs, symlink, writeFile } from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import test, { type TestContext } from 'node:test';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { invented } from '../../../sim/ports/shared/file-store.ts';
import { makeDisk } from '../../../sim/things/disk.ts';
import { folderStore } from '../../../src/shared/adapters/file-store/folder.ts';
import { ownStore } from '../../../src/shared/adapters/file-store/own.ts';
import type { FileStore } from '../../../src/shared/ports/file-store.ts';
import { hurt, waitedForDisk } from '../../driver/cut.ts';
import { folderFor } from '../../driver/folder.ts';

/** `another` is a second program at the same folder, and `die` leaves the folder as a program does that ended without a word. */
type Place = { store: FileStore; another(): FileStore; die(): Promise<void>; text(name: string): Promise<string | null>; cutAt(change: number, run: () => Promise<unknown>): Promise<boolean>; full(run: () => Promise<unknown>): Promise<void> };

function contract(side: string, make: (t: TestContext) => Promise<Place>) {
  test(`${side} file-store: a file is as it was put last, in a folder that need not be there yet`, async (t) => {
    const { store, text } = await make(t);
    assert.deepEqual([await store.put('a.json', 'a longer one'), await store.put('b.json', 'b'), await store.put('a.json', 'short')], ['written', 'written', 'written']);
    assert.deepEqual([await text('a.json'), await text('b.json')], ['short', 'b']);
  });
  test(`${side} file-store: gives back what was put, and says when nothing was`, async (t) => {
    const { store } = await make(t);
    assert.equal(await store.get('a.json'), 'nothing there');
    await store.put('a.json', 'a \u00e9');
    assert.deepEqual(await store.get('a.json'), { text: 'a \u00e9' });
  });
  test(`${side} file-store: bytes come back one for one, also those that are no letters, and nothing is said when nothing was put`, async (t) => {
    const { store } = await make(t);
    assert.equal(await store.bytes('a.bin'), 'nothing there');
    const all = Uint8Array.from({ length: 256 }, (_one, at) => at);
    assert.equal(await store.put('a.bin', all), 'written');
    assert.deepEqual(await store.bytes('a.bin'), all);
    await store.put('a.txt', 'caf\u00e9 \u2026');
    assert.deepEqual(await store.bytes('a.txt'), new TextEncoder().encode('caf\u00e9 \u2026'), 'and those of a text as every program writes them');
  });
  test(`${side} file-store: names what lies there, and what was dropped is gone, also when nothing was there or no room is left`, async (t) => {
    const { store, text, full } = await make(t);
    assert.deepEqual([await store.names(), await store.drop('a.bin')], [[], 'gone']);
    await store.put('a.bin', 'a');
    await store.put('b.bin', 'b');
    assert.deepEqual((await store.names() as string[]).toSorted(), ['a.bin', 'b.bin']);
    await full(async () => { assert.equal(await store.drop('a.bin'), 'gone'); });
    assert.deepEqual([await store.names(), await text('a.bin'), await text('b.bin'), await store.bytes('a.bin')], [['b.bin'], null, 'b', 'nothing there']);
  });
  test(`${side} file-store: one program holds a file, and may ask again; no other does, and another file is free`, async (t) => {
    const { store, another } = await make(t);
    const second = another();
    assert.deepEqual([await store.hold('a.json'), await store.hold('a.json'), await second.hold('a.json'), await second.hold('b.json')], ['held', 'held', 'held by another', 'held']);
    assert.deepEqual([await store.put('a.json', 'x'), await second.hold('a.json')], ['written', 'held by another']);
  });
  test(`${side} file-store: whoever only asks whether a file is held hears it, and holds nothing`, async (t) => {
    const { store, another, die } = await make(t);
    const second = another();
    assert.deepEqual([await second.isHeld('a.json'), await store.hold('a.json')], [false, 'held']);
    assert.deepEqual([await second.isHeld('a.json'), await store.isHeld('a.json'), await second.isHeld('b.json')], [true, true, false]);
    await die();
    assert.deepEqual([await another().isHeld('a.json'), await another().hold('a.json')], [false, 'held']);
  });
  test(`${side} file-store: what a program left that died stops nobody`, async (t) => {
    const { store, another, die } = await make(t);
    assert.equal(await store.hold('a.json'), 'held');
    await die();
    assert.equal(await another().hold('a.json'), 'held');
  });
  test(`${side} file-store: after a cut at any change the file is whole, the old one or the new one`, async (t) => {
    for (let change = 1; ; change += 1) {
      const { store, text, cutAt } = await make(t);
      await store.put('a.json', 'the old text');
      const cut = await cutAt(change, () => store.put('a.json', 'the new text'));
      assert.equal(await text('a.json'), cut ? 'the old text' : 'the new text', `cut at change ${change}`);
      assert.equal(await store.put('a.json', 'after it'), 'written');
      assert.equal(await text('a.json'), 'after it');
      if (!cut) { assert.ok(change > 2); break; }
    }
  });
  test(`${side} file-store: says how much may still be written, also into a folder that is not there yet`, async (t) => {
    const { store } = await make(t);
    const room = await store.room();
    assert.ok(typeof room === 'number' && Number.isInteger(room) && room > 0, `${room}`);
  });
  test(`${side} file-store: without room it says so and the old file stays`, async (t) => {
    const { store, text, full } = await make(t);
    await store.put('a.json', 'old');
    await full(async () => { assert.equal(await store.put('a.json', 'new'), 'no room'); });
    assert.deepEqual([await text('a.json'), await text('a.json.new')], ['old', null], 'and nothing beside it takes the room that is left');
  });
}

contract('simulated', async () => {
  const disk = makeDisk();
  return {
    store: invented(disk, 'store'),
    another: () => invented(disk, 'store'),
    die: async () => { disk.held.clear(); },
    text: async (name) => disk.files.get(`store/${name}`) ?? null,
    async cutAt(change, run) { disk.cutAt(change); const came = await disk.orCut(run()); disk.mend(); return came === 'cut'; },
    async full(run) { disk.full = true; await run(); disk.full = false; },
  };
});
contract('real', async (t) => {
  const folder = await folderFor(t);
  let place = 'store';
  return {
    store: folderStore(folder.path('store')),
    another: () => folderStore(folder.path(place)),
    /** Everything on the disk is there after it, and only the hold of the system is not. */
    async die() { await cp(folder.path('store'), folder.path('left'), { recursive: true }); place = 'left'; },
    text: (name) => folder.text(`store/${name}`),
    cutAt: async (change, run) => await hurt(change, 'cut', run) >= change,
    async full(run) { await hurt(1, 'full', run); },
  };
});

/** The files of one account, either where they lay at first or where they have moved to. */
for (const [side, at] of [['real own', '.config/front-desk'], ['real moved', '.oma/front-desk/data/computer']] as const) {
  contract(side, async (t) => {
    const folder = await folderFor(t);
    let home = 'home';
    await mkdir(folder.path(`home/${at}`), { recursive: true, mode: 0o700 });
    return {
      store: ownStore(folder.path('home')),
      another: () => ownStore(folder.path(home)),
      async die() { await cp(folder.path('home'), folder.path('left'), { recursive: true }); home = 'left'; },
      text: (name) => folder.text(`home/${at}/${name}`),
      cutAt: async (change, run) => await hurt(change, 'cut', run) >= change,
      async full(run) { await hurt(1, 'full', run); },
    };
  });
}

/** Moves the files of an account as soon as the next one of these calls begins, so the look at the place is already over. */
async function movingAt(call: 'readFile' | 'writeFile' | 'readdir' | 'stat' | 'rm', home: string, isLaid: boolean, run: () => Promise<unknown>): Promise<unknown> {
  const real = files[call] as (...all: unknown[]) => Promise<unknown>;
  const [old, moved] = [`${home}/.config/front-desk`, `${home}/.oma/front-desk/data/computer`];
  let isMoved = false;
  (files as unknown as Record<string, unknown>)[call] = async (...all: unknown[]) => {
    if (!isMoved) {
      isMoved = true;
      await mkdir(`${home}/.oma/front-desk/data`, { recursive: true });
      await rename(old, moved);
      if (isLaid) await writeFile(old, '');
    }
    return real(...all);
  };
  syncBuiltinESMExports();
  try { return await run(); } finally {
    (files as unknown as Record<string, unknown>)[call] = real;
    syncBuiltinESMExports();
  }
}

test('real own file-store: what was moved after the look at the place is found at the new one, with a file under the old name or without', async (t) => {
  for (const isLaid of [true, false]) {
    const folder = await folderFor(t);
    const home = folder.path('home');
    const there = async () => { await folder.put('home/.config/front-desk/a.json', 'x'); return ownStore(home); };
    const cases = [
      ['readFile', (store: FileStore) => store.get('a.json'), { text: 'x' }],
      ['readFile', (store: FileStore) => store.bytes('a.json'), new TextEncoder().encode('x')],
      ['readdir', (store: FileStore) => store.names(), ['a.json']],
      ['writeFile', (store: FileStore) => store.put('a.json', 'y'), 'written'],
      ['rm', (store: FileStore) => store.drop('a.json'), 'gone'],
    ] as const;
    for (const [call, does, came] of cases) {
      await files.rm(home, { recursive: true, force: true });
      const store = await there();
      assert.deepEqual(await movingAt(call, home, isLaid, () => does(store)), came, `${call}, ${isLaid}`);
      assert.equal(await folder.text('home/.oma/front-desk/data/computer/a.json'), call === 'writeFile' ? 'y' : call === 'rm' ? null : 'x', `${call}, ${isLaid}`);
    }
  }
});

test('real own file-store: reading and writing makes no folder that says which place counts, and a setting goes into config', async (t) => {
  const folder = await folderFor(t);
  const home = folder.path('home');
  const store = ownStore(home);
  assert.deepEqual([await store.get('a.json'), await store.put('a.json', 'x'), await store.hold('a.json'), await store.names(), await store.drop('a.json')], ['nothing there', 'could not ask', 'could not ask', [], 'gone']);
  assert.equal(await store.put('computer.json', '{}'), 'written');
  assert.equal(await folder.text('home/.oma/front-desk/config/computer.json'), '{}');
  for (const gone of ['.config', '.oma/front-desk/data']) await assert.rejects(lstat(folder.path(`home/${gone}`)), { code: 'ENOENT' }, gone);
});

test('real own file-store: settings at the old place beside the folder of the new one close everything, a link to a folder is as good as one, and one that leads nowhere closes', { skip: process.platform === 'win32' }, async (t) => {
  const folder = await folderFor(t);
  const linked = folder.path('linked');
  await folder.put('elsewhere/a.json', 'x');
  await mkdir(`${linked}/.config`, { recursive: true });
  await symlink(folder.path('elsewhere'), `${linked}/.config/front-desk`);
  assert.deepEqual(await ownStore(linked).get('a.json'), { text: 'x' });
  const nowhere = folder.path('nowhere');
  await mkdir(`${nowhere}/.config`, { recursive: true });
  await symlink(folder.path('not-there'), `${nowhere}/.config/front-desk`);
  assert.deepEqual([await ownStore(nowhere).get('a.json'), await ownStore(nowhere).put('computer.json', '{}')], ['could not ask', 'could not ask']);
  await folder.put('both/.config/front-desk/computer.json', '{}');
  await mkdir(folder.path('both/.oma/front-desk/data/computer'), { recursive: true });
  assert.deepEqual([await ownStore(folder.path('both')).get('computer.json'), await ownStore(folder.path('both')).put('a.json', 'x')], ['could not ask', 'could not ask']);
});

test('real file-store: a place that cannot be written is said, and is no lack of room', async (t) => {
  const folder = await folderFor(t);
  await folder.put('store', 'a file where the folder should be');
  const store = folderStore(folder.path('store'));
  assert.deepEqual([await store.hold('a.json'), await store.put('a.json', 'x'), await store.get('a.json'), await store.room(), await store.names(), await store.drop('a.json'), await store.isHeld('a.json')], Array(7).fill('could not ask'));
  await folder.put('other/a.json/file', 'a folder where the file should be');
  await folder.put('other/b.json.lock', 'something else where the hold should be, longer than the head of a file of the database. '.repeat(3));
  const other = folderStore(folder.path('other'));
  assert.deepEqual([await other.put('a.json', 'x'), await other.hold('b.json'), await other.isHeld('b.json')], ['could not ask', 'could not ask', 'could not ask']);
});

test('real file-store: a hold lasts though nothing in the program names it any more', async (t) => {
  const folder = await folderFor(t);
  assert.equal(await folderStore(folder.path('store')).hold('a.json'), 'held');
  setFlagsFromString('--expose-gc');
  runInNewContext('gc')();
  assert.equal(await folderStore(folder.path('store')).hold('a.json'), 'held by another');
});

test('real file-store: one account alone may open the folder and read the file', { skip: process.platform === 'win32' }, async (t) => {
  const folder = await folderFor(t);
  const store = folderStore(folder.path('store'));
  await store.hold('a.json');
  await store.put('a.json', 'x');
  const modeOf = async (path: string) => (await stat(folder.path(path))).mode & 0o777;
  assert.deepEqual([await modeOf('store'), await modeOf('store/a.json'), await modeOf('store/a.json.lock')], [0o700, 0o600, 0o600]);
});

test('real file-store: the room is that of its disk in bytes, and one that this account may use', async (t) => {
  const folder = await folderFor(t);
  const room = await folderStore(folder.path('store')).room();
  const { bavail, bsize } = await statfs(folder.path('.'));
  /** Others write there meanwhile. */
  assert.ok(typeof room === 'number' && room > bavail * bsize / 2 && room < bavail * bsize * 2, `${room} of ${bavail * bsize}`);
});

test('real file-store: a text is on the disk before it says "written"', async (t) => {
  const folder = await folderFor(t);
  assert.deepEqual(await waitedForDisk(() => folderStore(folder.path('store')).put('a.json', 'x')), [true]);
});

test('real file-store: its tests write to memory, or they would wait for whatever else writes to the disk', { skip: process.platform !== 'linux' }, async (t) => {
  const TMPFS = 0x01021994;
  assert.equal((await statfs((await folderFor(t)).path('.'))).type, TMPFS);
});
