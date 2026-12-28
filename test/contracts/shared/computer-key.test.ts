import assert from 'node:assert/strict';
import { chmod, stat } from 'node:fs/promises';
import test, { type TestContext } from 'node:test';
import { invented } from '../../../sim/ports/shared/computer-key.ts';
import { makeDisk } from '../../../sim/things/disk.ts';
import { keyFile } from '../../../src/shared/adapters/computer-key/file.ts';
import { ownKey } from '../../../src/shared/adapters/computer-key/own.ts';
import type { ComputerKey, OpenKey } from '../../../src/shared/ports/computer-key.ts';
import { hurt } from '../../driver/cut.ts';
import { folderFor } from '../../driver/folder.ts';

type Place = { key: ComputerKey; again(): ComputerKey; lay(text: string): Promise<void>; letOthersRead(): Promise<void>; full(run: () => Promise<unknown>): Promise<void> };
const opened = async (key: ComputerKey): Promise<OpenKey> => { const came = await key.open(); assert.ok(typeof came === 'object', String(came)); return came; };
async function isBy(open: OpenKey, text: string, signature: string) {
  const pair = await crypto.subtle.importKey('raw', Buffer.from(open.public, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair, Buffer.from(signature, 'base64url'), new TextEncoder().encode(text));
}

function contract(side: string, make: (t: TestContext) => Promise<Place>) {
  test(`${side} computer-key: is made once, and is the same one after that`, async (t) => {
    const { key, again } = await make(t);
    assert.equal(await key.open(), 'nothing there');
    assert.deepEqual([await key.make(), await key.make()], ['written', 'there already']);
    assert.equal((await opened(key)).public, (await opened(again())).public);
  });
  test(`${side} computer-key: vouches for these letters and no others`, async (t) => {
    const { key } = await make(t);
    await key.make();
    const open = await opened(key);
    const signature = await open.vouch('a \u00e9');
    assert.deepEqual([await isBy(open, 'a \u00e9', signature), await isBy(open, 'a e', signature)], [true, false]);
    assert.equal(Buffer.from(signature, 'base64url').length, 64);
  });
  test(`${side} computer-key: what is no key is said, and is never written over`, async (t) => {
    const { key, lay } = await make(t);
    await lay('something else');
    assert.deepEqual([await key.open(), await key.make(), await key.open()], ['no key', 'there already', 'no key']);
  });
  test(`${side} computer-key: a key that others can read is not used`, async (t) => {
    const { key, letOthersRead } = await make(t);
    await key.make();
    await letOthersRead();
    assert.equal(await key.open(), 'open to others');
  });
  test(`${side} computer-key: without room it says so, and there is no key`, async (t) => {
    const { key, full } = await make(t);
    await full(async () => { assert.equal(await key.make(), 'no room'); });
    assert.equal(await key.open(), 'nothing there');
  });
}

contract('simulated', async () => {
  const disk = makeDisk();
  const open = new Set<string>();
  const key = () => invented(disk, 'key', { open });
  return { key: key(), again: key, async lay(text) { disk.files.set('key', text); }, async letOthersRead() { open.add('key'); }, async full(run) { disk.full = true; await run(); disk.full = false; } };
});
contract('real', async (t) => {
  const folder = await folderFor(t);
  const path = folder.path('settings/key');
  return { key: keyFile(path), again: () => keyFile(path), async lay(text) { await folder.put('settings/key', text); await chmod(path, 0o600); }, letOthersRead: () => chmod(path, 0o640), async full(run) { await hurt(1, 'full', run); } };
});

contract('real own', async (t) => {
  const folder = await folderFor(t);
  const key = () => ownKey(folder.path('home'), '~/.config/front-desk/key');
  const path = folder.path('home/.oma/front-desk/data/computer/key');
  return { key: key(), again: key, async lay(text) { await folder.put('home/.oma/front-desk/data/computer/key', text); await chmod(path, 0o600); }, letOthersRead: () => chmod(path, 0o640), async full(run) { await hurt(1, 'full', run); } };
});

test('real computer-key: one account alone may read the file', { skip: process.platform === 'win32' }, async (t) => {
  const folder = await folderFor(t);
  await keyFile(folder.path('settings/key')).make();
  assert.equal((await stat(folder.path('settings/key'))).mode & 0o777, 0o600);
});
test('real computer-key: a file that cannot be opened is no missing key', async (t) => {
  const folder = await folderFor(t);
  await folder.put('key/file', 'a folder where the key should be');
  await chmod(folder.path('key'), 0o700);
  await folder.put('settings', 'a file where the folder should be');
  assert.deepEqual([await keyFile(folder.path('key')).open(), await keyFile(folder.path('settings/key')).open(), await keyFile(folder.path('settings/key')).make()], ['could not ask', 'could not ask', 'could not ask']);
});
