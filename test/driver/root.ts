import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

/** Where this repository lies. */
export const rootPath = fileURLToPath(new URL('../../', import.meta.url));
/** A file of this repository as it ships, by its path from the root. */
export const rootText = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');
export const rootFile = async (path: string): Promise<unknown> => JSON.parse(await rootText(path));
