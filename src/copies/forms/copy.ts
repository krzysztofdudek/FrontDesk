import { also, closed, moment, only, orNull, spelled, text, type Of } from '../../shared/domain/closed.ts';
import { WENT_BACK } from '../../shared/domain/went-back.ts';
import { WHOLE_COPY } from '../../shared/domain/whole-copy.ts';

/** `copy.json`, the last file that goes into the folder of a copy: without it there is no copy. It says what lies there, as the desk said it, and that a program of this version has read all of it back. */
export const FORM = 1;
export const COPY = 'copy.json';
/** `at`: when the desk began to read, which is the name of the copy. `went_back`: the last return in the journals that were copied, or null when that desk never went back. */
const WHOLE = also(closed({ form: only(FORM), version: spelled(/^\d{1,4}\.\d{1,4}\.\d{1,4}$/), desk: text(120), at: moment, went_back: orNull(WENT_BACK), ...WHOLE_COPY }), ({ at, went_back: back }) => back !== null && back.at > at ? 'went_back' : null);
export type CopyJson = Of<typeof WHOLE>;

export const writeCopy = (one: Omit<CopyJson, 'form'>) => `${JSON.stringify({ form: FORM, ...one }, null, 2)}\n`;
/** Null for a text that says nothing this version can read. */
export function readCopy(written: string): CopyJson | null {
  let said: unknown;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  return WHOLE(said) === null ? said as CopyJson : null;
}
