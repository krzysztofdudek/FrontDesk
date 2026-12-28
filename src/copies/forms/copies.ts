import { also, closed, list, moment, only, orNull, sum, text, whole, yesOrNo, type Of } from '../../shared/domain/closed.ts';
import { COPIED } from '../../shared/domain/whole-copy.ts';

/** `copies.json` beside `computer.json`, on the computer that keeps the copies: what came of the last try, for `front-desk status` there. */
export const FORM = 1;
export const COPIES = 'copies.json';
/**
 * Why no copy came of a try. `no-folder`: the folder of the settings is not there, and `closed-folder`: nobody can write into it. `no-desk`: the desk did not answer. `other-version`: it does not know the call. `changes`: a journal was another one each time it was read.
 * `wrong-sum`: what was read back is not what the desk gave. `damaged`: the readers of the desk do not open it. `misfit`: the settings do not fit the people and keys. `fewer-lines`: a journal has fewer lines than in the last good copy. `old-desk`: it knows nothing of a return of which this computer has heard.
 */
export const WHYS = ['no-folder', 'closed-folder', 'no-room', 'no-desk', 'not-yours', 'other-version', 'changes', 'wrong-sum', 'damaged', 'misfit', 'fewer-lines', 'old-desk'] as const;
export type Why = (typeof WHYS)[number];
/** What was wrong, where one thing was: a part, with its line where one cannot be read, or a file with its sum, its name and the number of a question that names it. Null for `item`: only the talk names it. */
const ABOUT = closed({ of: only(...COPIED, 'file'), line: orNull(whole(1)), sha256: orNull(sum), name: orNull(text(300)), item: orNull(whole(1)) });
export type About = Of<typeof ABOUT>;
/** A file that lay at the desk no more when the last good copy was made, though a journal names it and the desk never throws it away. */
const MISSING = closed({ sha256: sum, name: orNull(text(300)), item: orNull(whole(1)) });
export type Missing = Of<typeof MISSING>;
/** `tried`: when the last try ended, by the clock of this computer. `why`: null when it held. `held`: the last copy that did, by the hour of the desk. `told`: whether the desk has heard what came of it. `missing`: what the last good copy lacks. */
const WHOLE = also(closed({ form: only(FORM), tried: moment, why: orNull(only(...WHYS)), held: orNull(moment), told: yesOrNo }, { about: ABOUT, missing: list(MISSING, 50_000, 1) }), ({ why, held, about, missing }) => why === null && held === null ? 'held' : why === null && about ? 'about' : held === null && missing ? 'missing' : null);
export type Copies = Of<typeof WHOLE>;

export const writeCopies = (one: Omit<Copies, 'form'>) => `${JSON.stringify({ form: FORM, ...one }, null, 2)}\n`;
/** Null for a text that says nothing this version can read. */
export function readCopies(written: string): Copies | null {
  let said: unknown;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  return WHOLE(said) === null ? said as Copies : null;
}
