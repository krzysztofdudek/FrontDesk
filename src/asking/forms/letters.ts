import { closed, only, orNull, text } from '../../shared/domain/closed.ts';

/** `letters.json` beside `computer.json`: what stands in the way of letters on this computer, as whoever carries them says. An agent looks from another place, where the program that keeps the threads may well answer. */
export const FORM = 1;
export const LETTERS = 'letters.json';
/** Whoever carries them holds this in the same folder, so of two on a computer one brings letters, and everybody else sees whether one does. */
export const CARRIES = 'letters';
export type Stands = { trouble: string | null; since: string | null };
const WHOLE = closed({ form: only(FORM), trouble: orNull(text(60)), since: orNull(text(40)) });

export const writeLetters = ({ trouble, since }: Stands) => `${JSON.stringify({ form: FORM, trouble, since }, null, 2)}\n`;
/** Null for a text that says nothing this version can read. */
export function readLetters(written: string): Stands | null {
  let said: unknown;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  return WHOLE(said) === null ? said as Stands : null;
}
