import assert from 'node:assert/strict';
import { readdir, readFile, symlink } from 'node:fs/promises';
import test, { type TestContext } from 'node:test';
import { invented } from '../../../sim/ports/print/page-files.ts';
import { pageFolders } from '../../../src/print/adapters/page-files/folders.ts';
import { pageOf, printOf } from '../../../src/print/domain/page.ts';
import type { PageFiles } from '../../../src/print/ports/page-files.ts';
import { sumOf } from '../../../src/shared/domain/sum.ts';
import { folderFor } from '../../driver/folder.ts';
import { rootFile, rootPath, rootText } from '../../driver/root.ts';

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

/** A browser takes the first for a tab, an iPhone the second for its Home Screen, and other devices those of the manifest. One that is not served is left out without a word. */
test('real page-files: every icon that the page names is served, as the kind and in the size that it says', async () => {
  const here = await pageFolders(rootPath).read();
  assert.ok(here !== 'could not ask');
  const page = pageOf(here, 'hanna.example');
  const textAt = (address: string) => new TextDecoder().decode(page.get(address)!.bytes);
  const links = [...textAt('/').matchAll(/<link\b[^>]*>/g)].map(([tag]) => Object.fromEntries([...tag.matchAll(/([a-z]+)="([^"]*)"/g)].map(([, name, value]) => [name, value])) as Record<string, string>);
  const at = (rel: string) => links.filter((one) => one['rel'] === rel).map((one) => ({ src: one['href']!, sizes: one['sizes'], type: one['type'] }));
  const inManifest = JSON.parse(textAt(at('manifest')[0]!.src)).icons as ReturnType<typeof at>;
  assert.deepEqual([at('icon').length, at('apple-touch-icon').length, inManifest.length > 0], [1, 1, true]);
  for (const { src, sizes, type = 'image/png' } of [...at('icon'), ...at('apple-touch-icon'), ...inManifest]) {
    const icon = page.get(src);
    assert.ok(icon, `${src} is served`);
    const picture = new DataView(icon.bytes.buffer, icon.bytes.byteOffset);
    const [wide, high] = [picture.getUint32(16), picture.getUint32(20)];
    assert.deepEqual([new Map(icon.headers).get('content-type'), new TextDecoder().decode(icon.bytes.subarray(1, 4)), wide], [type, 'PNG', high], src);
    assert.equal(sizes ?? `${wide}x${high}`, `${wide}x${high}`, src);
  }
});

/** Computers learn the page once for each number. It is asked with everything else that is real: for a batch that is finished, and at GitHub for what everybody installs. A run before a commit leaves it out, for the page changes long before its next number. */
test('real page-files: the page of this version is the one with which it got its number', async () => {
  const here = await pageFolders(rootPath).read();
  assert.ok(here !== 'could not ask');
  const numbered = await rootFile(`test/saved/versions/${here.version}.json`).catch(() => null) as { network: string; print: string } | null;
  assert.equal(numbered && printOf(pageOf(here, numbered.network)), numbered?.print ?? 'a print', `the page changed since it was numbered ${here.version}, and every computer would take it for a changed page. Give it a new number: node test/version.mjs <number>`);
});

/** An example that was edited to fit new code proves nothing of the files that an older program has written. A new form gets a new example beside the old one. */
test('real page-files: no saved example has changed since a version got its number', async () => {
  const versions = await readdir(`${rootPath}/test/saved/versions`);
  assert.ok(versions.length > 0);
  for (const version of versions) {
    const { saved } = await rootFile(`test/saved/versions/${version}`) as { saved: Record<string, string> };
    assert.ok(Object.keys(saved).length > 0, version);
    for (const [path, sum] of Object.entries(saved)) assert.equal(await readFile(`${rootPath}/test/saved/${path}`).then(sumOf, () => null), sum, `test/saved/${path} is not what it was in ${version}: put it back, and save the new form as a new example`);
  }
});

/** A computer goes back to the version before when this one is bad. The program of that version is kept when it gets its number. */
test('real page-files: the way back is tried with the version before this one', async () => {
  const { version: here } = await rootFile('package.json') as { version: string };
  const parts = (version: string) => version.split('.').map(Number);
  const isBelow = (one: string, other: string) => { const [mine, theirs] = [parts(one), parts(other)]; const n = mine.findIndex((part, at) => part !== theirs[at]); return n >= 0 && mine[n]! < theirs[n]!; };
  const all = (await readdir(`${rootPath}/test/saved/versions`)).map((name) => name.replace('.json', '')).sort((one, other) => isBelow(one, other) ? -1 : 1);
  const before = all.filter((one) => isBelow(one, here)).at(-1) ?? here;
  assert.ok((await rootText('test/behaviour/desk/version-before.test.ts')).includes(`saved/programs/${before}.mjs'`), `test/behaviour/desk/version-before.test.ts does not run ${before}`);
  const kept = await readdir(`${rootPath}/test/saved/programs`);
  assert.ok(kept.includes(`${here}.mjs`), `no program of ${here} is kept`);
  /** One that does not open would be found only with the version after it. */
  for (const name of kept) {
    const program = await import(`${rootPath}/test/saved/programs/${name}`) as Record<string, unknown>;
    for (const part of ['command', 'typed', 'written', 'letters', 'desk']) assert.equal(typeof program[part], 'function', `${name}: ${part}`);
  }
});
