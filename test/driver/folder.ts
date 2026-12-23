import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { TestContext } from 'node:test';

/** An example that a version wrote, by its path under test/saved/. */
export const savedText = (path: string) => readFile(new URL(`../saved/${path}`, import.meta.url), 'utf8');

/** Linux keeps this folder in memory. On a disk a line that has to be there before the answer waits for everything that others write to the same disk: once for 20 seconds. */
const IN_MEMORY = '/dev/shm';

/** A folder of its own for one test, gone after it. */
export async function folderFor(t: TestContext) {
  const folder = await mkdtemp(join(existsSync(IN_MEMORY) ? IN_MEMORY : tmpdir(), 'front-desk-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  return {
    path: (name: string) => join(folder, name),
    async put(name: string, text: string) { await mkdir(dirname(join(folder, name)), { recursive: true }); await writeFile(join(folder, name), text); },
    async text(name: string) { try { return await readFile(join(folder, name), 'utf8'); } catch (error) { if ((error as { code?: string }).code === 'ENOENT') return null; throw error; } },
  };
}
