import { seenOnly } from '../../shared/both/letters.js';
import { nameOf } from './question.ts';

/** The name of a file that comes from elsewhere, as it may lie in a folder here: no way out of the folder, nothing hidden, nothing that nobody sees. */
export const safeName = (name: string): string => (seenOnly(nameOf(name)).replace(/[<>:"|?*]/g, ' ').replace(/^[.\s]+|[.\s]+$/g, '') || 'file').slice(-120);
/** The same name once more gets a number. */
export function free(name: string, taken: ReadonlySet<string>): string {
  const [, before = name, end = ''] = /^(.+?)(\.[^.]+)?$/.exec(name) ?? [];
  for (let n = 1; ; n += 1) { const one = n === 1 ? name : `${before} (${n})${end}`; if (!taken.has(one.toLowerCase())) return one; }
}
