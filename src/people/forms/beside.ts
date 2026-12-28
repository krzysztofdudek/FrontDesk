import { closed, only, orNull, spelled, whole } from '../../shared/domain/closed.ts';
import type { Misfit } from '../domain/misfit.ts';
import { lineIn } from './desk.ts';

/** `beside.json` beside `computer.json`: the desk that stands on this computer, as its service says. The command reads no settings of a desk, so it hears here where the folder is. */
export const FORM = 1;
export const BESIDE = 'beside.json';
/** `added`: a key that was added to the settings after the first start, and on which line. The desk passes it over. */
export type Beside = { desk: string; added: { person: string; key: string; line: number } | null };
/** All of it goes into the terminal of an agent, so none of it may hold a mark that steers one. */
const [PATH, NAME] = [spelled(/^[^\p{C}]{1,4096}$/u), spelled(/^[^\p{C}]{1,200}$/u)];
const WHOLE = closed({ form: only(FORM), desk: PATH, added: orNull(closed({ person: NAME, key: NAME, line: whole(1) })) });

/** `settings`: the text of `desk.json` in that folder. */
export const besideOf = (desk: string, settings: string, wrong: Misfit | null): Beside => ({ desk, added: wrong?.why === 'new-key' ? { person: wrong.person, key: wrong.key, line: lineIn(settings, wrong.path) } : null });
export const writeBeside = ({ desk, added }: Beside) => `${JSON.stringify({ form: FORM, desk, added }, null, 2)}\n`;
/** Null for a text that says nothing this version can read. */
export function readBeside(written: string): Beside | null {
  let said: unknown;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  return WHOLE(said) === null ? said as Beside : null;
}
