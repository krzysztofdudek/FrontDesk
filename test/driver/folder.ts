import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { TestContext } from 'node:test';

/** An example that a version wrote, by its path under test/saved/. */
export const savedText = (path: string) => readFile(new URL(`../saved/${path}`, import.meta.url), 'utf8');
const blocksIn = async (document: string, kind: string) => [...(await readFile(new URL(`../../docs/${document}`, import.meta.url), 'utf8')).matchAll(/^```(\w*)\n([\s\S]*?)^```$/gm)].filter(([, one]) => one === kind).map(([, , text]) => text as string);
/** The examples in JSON that a document of docs/ shows, in their order and as they stand there. */
export const examplesIn = (document: string) => blocksIn(document, 'json');
/** The lines that a document of docs/ has somebody type after a "$", each with what it shows under it. A shell takes the quotes away, and so does this. */
export const typedIn = async (document: string) => (await blocksIn(document, '')).flatMap((block) => block.split(/^\$ /m).slice(1)).map((one) => {
  const [line = '', ...shows] = one.trimEnd().split('\n');
  return { words: [...line.matchAll(/"([^"]*)"|(\S+)/g)].map(([, quoted, bare]) => quoted ?? bare ?? ''), shows };
});

/** Linux keeps this folder in memory. On a disk a line that has to be there before the answer waits for everything that others write to the same disk: once for 20 seconds. */
const IN_MEMORY = '/dev/shm';
/** In a container the usual temporary folder may lie in memory too, and this one lies on the disk. Whoever has named a folder of their own keeps it. */
const ON_DISK = '/var/tmp';
const roomy = () => process.env['TMPDIR'] === undefined && existsSync(ON_DISK) ? ON_DISK : tmpdir();

/** A folder of its own for one test, gone after it. `isRoomy`: on the disk, for the memory of a container is so small that the desk calls it full. */
export async function folderFor(t: TestContext, { isRoomy = false } = {}) {
  const folder = await mkdtemp(join(isRoomy ? roomy() : existsSync(IN_MEMORY) ? IN_MEMORY : tmpdir(), 'front-desk-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  return {
    path: (name: string) => join(folder, name),
    async put(name: string, text: string) { await mkdir(dirname(join(folder, name)), { recursive: true }); await writeFile(join(folder, name), text, { mode: 0o600 }); },
    async text(name: string) { try { return await readFile(join(folder, name), 'utf8'); } catch (error) { if ((error as { code?: string }).code === 'ENOENT') return null; throw error; } },
  };
}
