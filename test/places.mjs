// Whether a planted fault still finds its place. Code moves on, and a fault that plants nothing proves nothing.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Every file of a folder, if it is there, without what git, npm and Lawcheck keep for themselves. */
export const filesOf = (folder, below = '') => !existsSync(join(folder, below)) ? [] : readdirSync(join(folder, below), { withFileTypes: true }).flatMap((one) => {
  const path = join(below, one.name);
  if (['node_modules', '.git', '.local'].includes(one.name)) return [];
  return one.isDirectory() ? filesOf(folder, path) : [path];
});
const textOf = (folder, path) => existsSync(join(folder, path)) ? readFileSync(join(folder, path), 'utf8') : '';
export const holding = (folder, { rename: [word], within }) => within.flatMap((top) => filesOf(folder, top)).filter((path) => new RegExp(`\\b${word}\\b`).test(textOf(folder, path)));

/** Says what is gone, or nothing. */
export function lostIn(folder, { at, swap, drop, rename, within, tests = [] }) {
  if (swap && textOf(folder, at).split(swap[0]).length !== 2) return `its text does not stand once in ${at}`;
  if (drop && !existsSync(join(folder, at))) return `there is no ${at}`;
  if (rename && !holding(folder, { rename, within }).length) return `no file holds the word ${rename[0]}`;
  const gone = tests.find((path) => !existsSync(join(folder, path)));
  return gone && `there is no ${gone} to notice it`;
}
