import { also, closed, moment, only, orNull, spelled, yesOrNo } from '../../shared/domain/closed.ts';

/** `copied.json` in the folder of the desk: what came of its last copy, as the program says that makes it. Its form is written down for that program in architecture 9. */
export const FORM = 1;
export const COPIED = 'copied.json';
/** `tried`: when the last try ended. `held`: whether that copy was opened and found whole. `copied`: when the last one that held was begun, or null when none ever did. `where`: where it lies. */
export type Copied = { tried: string; held: boolean; copied: string | null; where: string };

/** Its text goes into the terminal of an agent, so it holds nothing but what a path can be: at most a name of a computer or a drive before it. */
const PATH = /^(?:[\p{L}\p{N}][\p{L}\p{N}._-]{0,59}:)?~?[\\/][\p{L}\p{N} ._~\\/-]{0,200}$/u;
const LARGEST = 4096;
const WHOLE = also(closed({ form: only(FORM), tried: moment, held: yesOrNo, copied: orNull(moment), where: spelled(PATH) }), ({ tried, held, copied }) => (copied === null ? held : copied > tried) ? 'copied' : null);

/** Null for a text that says nothing this version can read. */
export function readCopied(written: string): Copied | null {
  if (written.length > LARGEST) return null;
  let said: unknown;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  return WHOLE(said) === null ? said as Copied : null;
}
