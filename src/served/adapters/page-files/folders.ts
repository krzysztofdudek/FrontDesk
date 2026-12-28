import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { FOLDERS } from '../../domain/page.ts';
import type { PageFiles } from '../../ports/page-files.ts';

/** `root` is where the program is installed. */
export const pageFolders = (root: string): PageFiles => ({
  async read() {
    try {
      const { version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
      const found = await Promise.all(Object.keys(FOLDERS).map((folder) => readdir(join(root, folder), { recursive: true, withFileTypes: true })));
      const paths = found.flat().filter((one) => !one.isDirectory()).map((one) => join(one.parentPath, one.name));
      const files = await Promise.all(paths.map(async (path) => ({ path: relative(root, path).split(sep).join('/'), bytes: new Uint8Array(await readFile(path)) })));
      return typeof version === 'string' ? { version, files } : 'could not ask';
    } catch { return 'could not ask'; }
  },
});
