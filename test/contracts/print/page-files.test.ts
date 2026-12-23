import assert from 'node:assert/strict';
import { symlink } from 'node:fs/promises';
import test, { type TestContext } from 'node:test';
import { invented } from '../../../sim/ports/print/page-files.ts';
import { pageFolders } from '../../../src/print/adapters/page-files/folders.ts';
import type { PageFiles } from '../../../src/print/ports/page-files.ts';
import { folderFor } from '../../driver/folder.ts';

type Files = Readonly<Record<string, string>>;
const PAGE: Files = { 'src/page/index.html': '<!doctype html>', 'src/page/look/deep/page.css': 'a {}', 'src/shared/both/signed.js': '1', 'src/words/sentences/answers.js': '2' };

function contract(side: string, make: (t: TestContext, version: string, files: Files) => Promise<PageFiles>) {
  const read = async (t: TestContext, files: Files) => {
    const came = await (await make(t, '1.2.3', files)).read();
    assert.ok(came !== 'could not ask');
    return { version: came.version, files: Object.fromEntries(came.files.map(({ path, bytes }) => [path, new TextDecoder().decode(bytes)])) };
  };
  test(`${side} page-files: gives the version and every file of the folders, by its path`, async (t) => {
    assert.deepEqual(await read(t, PAGE), { version: '1.2.3', files: PAGE });
  });
  test(`${side} page-files: leaves out no file, whatever its name`, async (t) => {
    const more = { ...PAGE, 'src/page/.hidden': 'x', 'src/page/no-ending': 'x', 'src/page/look/deep/er/a b.woff2': 'x', 'src/shared/both/.map': 'x' };
    assert.deepEqual((await read(t, more)).files, more);
  });
  test(`${side} page-files: without the files it says that it could not read them`, async (t) => {
    assert.equal(await (await make(t, '', {})).read(), 'could not ask');
  });
}

contract('simulated', async (_, version, files) => {
  const all = Object.entries(files).map(([path, text]) => ({ path, bytes: new TextEncoder().encode(text) }));
  return invented(() => all.length ? { version, files: all } : null);
});
contract('real', async (t, version, files) => {
  const folder = await folderFor(t);
  if (version) await folder.put('package.json', JSON.stringify({ version }));
  for (const [path, text] of Object.entries({ ...files, 'src/page.ts': 'no file of the page', 'src/shared/domain/other.ts': 'nor this' })) await folder.put(path, text);
  return pageFolders(folder.path('.'));
});

test('real page-files: a link counts as the file it leads to, and one that leads nowhere is not passed over', async (t) => {
  const folder = await folderFor(t);
  for (const [path, text] of Object.entries({ ...PAGE, 'package.json': '{ "version": "1.0.0" }', 'elsewhere.js': 'x' })) await folder.put(path, text);
  await symlink(folder.path('elsewhere.js'), folder.path('src/page/linked.js'));
  const came = await pageFolders(folder.path('.')).read();
  assert.ok(came !== 'could not ask' && came.files.some(({ path }) => path === 'src/page/linked.js'));
  await symlink(folder.path('gone.js'), folder.path('src/page/broken.js'));
  assert.equal(await pageFolders(folder.path('.')).read(), 'could not ask');
});

test('real page-files: a version that is none, and a folder that is missing, are no installation', async (t) => {
  for (const [version, files] of [['{}', PAGE], ['{ "version": 1 }', PAGE], ['{ "version": "1.0.0" }', { 'src/page/index.html': '' }]] as const) {
    const folder = await folderFor(t);
    for (const [path, text] of Object.entries({ ...files, 'package.json': version })) await folder.put(path, text);
    assert.equal(await pageFolders(folder.path('.')).read(), 'could not ask');
  }
});

