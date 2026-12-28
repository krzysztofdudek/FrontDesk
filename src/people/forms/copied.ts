import { also, closed, moment, only, orNull, spelled, yesOrNo } from '../../shared/domain/closed.ts';
import { latest } from '../../shared/domain/moment.ts';
import { FOLDER_THERE } from '../../shared/domain/spelled.ts';

/** `copied.json` in the folder of the desk: what came of its last copy, as the program says that makes it. Its form is written down for that program in architecture 9. */
export const FORM = 1;
export const COPIED = 'copied.json';
/** `tried`: when the last try ended. `held`: whether that copy was opened and found whole. `copied`: when the last one that held was begun, or null when none ever did. `where`: where it lies. */
export type Copied = { tried: string; held: boolean; copied: string | null; where: string };

const LARGEST = 4096;
const WHOLE = also(closed({ form: only(FORM), tried: moment, held: yesOrNo, copied: orNull(moment), where: spelled(FOLDER_THERE) }), ({ tried, held, copied }) => (copied === null ? held : copied > tried) ? 'copied' : null);

/** What the computer `there` says of its last try, as `copied.json`. A name may hold a space, and a place none, so that is a line there. An hour before the copy itself was never right, and the later of the two stands. */
export function copiedBy(there: string, { tried, held, copied, where }: Copied): string {
  const name = there.replace(/[^\p{L}\p{N}._-]/gu, '-').replace(/^[._-]+/, '');
  return `${JSON.stringify({ form: FORM, tried: copied === null ? tried : latest(tried, copied), held, copied, where: `${name === '' ? 'other' : name}:${where}` }, null, 2)}\n`;
}
/** Null for a text that says nothing this version can read. */
export function readCopied(written: string): Copied | null {
  if (written.length > LARGEST) return null;
  let said: unknown;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  return WHOLE(said) === null ? said as Copied : null;
}
