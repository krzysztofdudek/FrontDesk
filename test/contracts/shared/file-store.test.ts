import assert from 'node:assert/strict';
import { cp, stat, statfs } from 'node:fs/promises';
import test, { type TestContext } from 'node:test';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { invented } from '../../../sim/ports/shared/file-store.ts';
import { makeDisk } from '../../../sim/things/disk.ts';
import { folderStore } from '../../../src/shared/adapters/file-store/folder.ts';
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
