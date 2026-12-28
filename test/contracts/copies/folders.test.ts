import assert from 'node:assert/strict';
import { mkdir, readdir, rename, stat } from 'node:fs/promises';
import test, { type TestContext } from 'node:test';
import { invented } from '../../../sim/ports/copies/folders.ts';
import { makeDisk } from '../../../sim/things/disk.ts';
import { foldersOnDisk } from '../../../src/copies/adapters/folders/disk.ts';
import type { Folders } from '../../../src/copies/ports/folders.ts';
import { hurt, keptNames, waitedForDisk } from '../../driver/cut.ts';
import { folderFor } from '../../driver/folder.ts';

/** `folders` stand in a folder that somebody has made by hand. `takesOut`: its disk is gone, and `isBack` once more there. `lies`: whether there is anything at the place meanwhile. */
type Place = { folders: Folders; takesOut(): Promise<void>; isBack(): Promise<void>; lies(): Promise<boolean>; cutAt(change: number, run: () => Promise<unknown>): Promise<boolean>; full(run: () => Promise<unknown>): Promise<void> };
const sorted = (names: Awaited<ReturnType<Folders['names']>>) => typeof names === 'string' ? names : names.toSorted();

function contract(side: string, make: (t: TestContext) => Promise<Place>) {
  test(`${side} folders: says whether its place is there and whether it is empty, and never makes it`, async (t) => {
    const { folders, takesOut, isBack, lies } = await make(t);
    assert.deepEqual([await folders.stands(), await folders.names()], ['empty', []]);
    assert.equal(await folders.store('one').put('a.json', 'a'), 'written');
    assert.deepEqual([await folders.stands(), await folders.names()], ['filled', ['one']]);
    await takesOut();
    assert.deepEqual([await folders.stands(), await folders.names(), await folders.room()], ['nothing there', 'nothing there', 'could not ask']);
    assert.deepEqual([await folders.store('one').put('b.json', 'b'), await folders.store('two').put('b.json', 'b'), await folders.rename('one', 'two'), await folders.stands()], ['could not ask', 'could not ask', 'could not ask', 'nothing there']);
    assert.equal(await lies(), false, 'nothing may lie where a missing disk belongs');
    await isBack();
    assert.deepEqual([await folders.names(), await folders.store('one').get('a.json'), await folders.store('one').get('b.json')], [['one'], { text: 'a' }, 'nothing there']);
  });
  test(`${side} folders: the files of one of them are as they were put last, texts and bytes alike`, async (t) => {
    const { folders } = await make(t);
    const [one, all] = [folders.store('one'), Uint8Array.from({ length: 256 }, (_one, at) => at)];
    assert.deepEqual([await one.names(), await one.get('a.json'), await one.bytes('a.bin')], [[], 'nothing there', 'nothing there']);
    assert.deepEqual([await one.put('a.json', 'a longer one'), await one.put('a.json', 'caf\u00e9'), await one.put('a.bin', all)], ['written', 'written', 'written']);
    assert.deepEqual([await one.get('a.json'), await one.bytes('a.json'), await one.bytes('a.bin')], [{ text: 'caf\u00e9' }, new TextEncoder().encode('caf\u00e9'), all]);
    assert.deepEqual([(await one.names() as string[]).toSorted(), await one.drop('a.bin'), await one.drop('a.bin'), await one.names()], [['a.bin', 'a.json'], 'gone', 'gone', ['a.json']]);
    assert.deepEqual(await folders.store('two').names(), [], 'and another folder has none of it');
  });
  test(`${side} folders: one gets a new name with all that lies in it, and never one that is taken`, async (t) => {
    const { folders } = await make(t);
    await folders.store('one').put('a.json', 'a');
    await folders.store('two').put('b.json', 'b');
    assert.deepEqual([await folders.rename('one', 'two'), await folders.store('two').get('a.json')], ['taken', 'nothing there']);
    assert.deepEqual([await folders.rename('one', 'three'), sorted(await folders.names()), await folders.store('three').get('a.json')], ['renamed', ['three', 'two'], { text: 'a' }]);
    assert.equal(await folders.rename('one', 'four'), 'could not ask');
  });
  test(`${side} folders: one that was dropped is gone with all that lay in it, also without room`, async (t) => {
    const { folders, full } = await make(t);
    for (const name of ['one', 'two']) for (const file of ['a.json', 'b.json']) await folders.store(name).put(file, name);
    await full(async () => { assert.equal(await folders.drop('one'), 'gone'); });
    assert.deepEqual([await folders.drop('one'), await folders.names(), await folders.store('one').get('a.json'), await folders.store('two').get('b.json')], ['gone', ['two'], 'nothing there', { text: 'two' }]);
  });
  test(`${side} folders: says how much may still be written, and says when there is no room`, async (t) => {
    const { folders, full } = await make(t);
    const room = await folders.room();
    assert.ok(typeof room === 'number' && Number.isInteger(room) && room > 0, `${room}`);
    await folders.store('one').put('a.json', 'old');
    await full(async () => { assert.equal(await folders.store('one').put('a.json', 'new'), 'no room'); });
    assert.deepEqual(await folders.store('one').get('a.json'), { text: 'old' });
  });
  test(`${side} folders: after a cut at any change a new name is there or not, and what has it is whole`, async (t) => {
    for (let change = 1; ; change += 1) {
      const { folders, cutAt } = await make(t);
      const cut = await cutAt(change, async () => { await folders.store('one').put('a.json', 'the whole text'); await folders.rename('one', 'two'); });
      const names = await folders.names();
      if (names.includes('two')) assert.deepEqual(await folders.store('two').get('a.json'), { text: 'the whole text' }, `cut at change ${change}`);
      if (!cut) { assert.deepEqual(names, ['two']); assert.ok(change > 3); break; }
    }
  });
}

contract('simulated', async () => {
  const disk = makeDisk();
  disk.folders.add('copies');
  return {
    folders: invented(disk, 'copies'),
    async takesOut() { disk.out.add('copies'); },
    async isBack() { disk.out.clear(); },
    lies: async () => disk.isThere('copies'),
    async cutAt(change, run) { disk.cutAt(change); const came = await disk.orCut(run()); disk.mend(); return came === 'cut'; },
    async full(run) { disk.full = true; await run(); disk.full = false; },
  };
});
contract('real', async (t) => {
  const folder = await folderFor(t);
  await mkdir(folder.path('disk/copies'), { recursive: true });
  return {
    folders: foldersOnDisk(folder.path('disk/copies')),
    takesOut: () => rename(folder.path('disk'), folder.path('away')),
    isBack: () => rename(folder.path('away'), folder.path('disk')),
    lies: async () => (await readdir(folder.path('.'))).includes('disk'),
    cutAt: async (change, run) => await hurt(change, 'cut', run) >= change,
    async full(run) { await hurt(1, 'full', run); },
  };
});

test('real folders: a file is no folder, and a place that cannot be read is said', async (t) => {
  const folder = await folderFor(t);
  await folder.put('copies/a file', 'no folder');
  const folders = foldersOnDisk(folder.path('copies'));
  assert.deepEqual([await folders.names(), await folders.stands(), await folders.rename('one', 'a file')], [[], 'filled', 'taken']);
  const none = foldersOnDisk(folder.path('copies/a file'));
  assert.deepEqual([await none.stands(), await none.names(), await none.store('one').put('a', 'x'), await none.store('one').names(), await none.store('one').get('a'), await none.store('one').bytes('a')], Array(6).fill('could not ask'));
});

test('real folders: one account alone may open them, and the disk has each file and each name before it says so', { skip: process.platform === 'win32' }, async (t) => {
  const folder = await folderFor(t);
  await mkdir(folder.path('copies'));
  const folders = foldersOnDisk(folder.path('copies'));
  const kept = await keptNames(async () => { assert.deepEqual(await waitedForDisk(() => folders.store('one').put('a.json', 'x')), [true]); await folders.rename('one', 'two'); });
  assert.deepEqual(kept, [folder.path('copies'), folder.path('copies/one'), folder.path('copies')]);
  const modeOf = async (path: string) => (await stat(folder.path(path))).mode & 0o777;
  assert.deepEqual([await modeOf('copies/two'), await modeOf('copies/two/a.json')], [0o700, 0o600]);
});
