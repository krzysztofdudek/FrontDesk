import { also, closed, list, moment, only, orNull, text } from '../../shared/domain/closed.ts';
import type { WentBack } from '../../shared/domain/went-back.ts';

/** `went-back.json` beside `computer.json`: that the desk of this name went back to a copy, as this computer heard it. No desk of that name that says less is believed here from then on. */
export const FORM = 1;
export const WENT_BACK_FILE = 'went-back.json';
/** `told`: the threads that have heard what this return took from them. Null stands for what was asked outside every thread. */
export type HeardBack = WentBack & { desk: string; told: readonly (string | null)[] };
const WHOLE = also(closed({ form: only(FORM), desk: text(120), at: moment, copy: moment, told: list(orNull(text(200)), 100_000) }), ({ at, copy }) => at < copy ? 'at' : null);

export const writeWentBack = ({ desk, at, copy, told }: HeardBack) => `${JSON.stringify({ form: FORM, desk, at, copy, told }, null, 2)}\n`;
/** Null for a text that says nothing this version can read. */
export function readWentBack(written: string): HeardBack | null {
  let said: unknown;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  if (WHOLE(said) !== null) return null;
  const { form: _, ...one } = said as HeardBack & { form: number };
  return one;
}
