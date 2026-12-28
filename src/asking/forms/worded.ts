import { closed, moment, only, spelled, sum, text } from '../../shared/domain/closed.ts';
import type { Worded } from '../domain/asked.ts';
import { PRINT } from './asked.ts';

/** `worded.jsonl` beside `asked.jsonl`: in which words each question went out, by their sum, and since when. It is a file of its own, for a version up to 0.1.3 reads `asked.jsonl` too, and would call no answer signed with a line there that it does not know. */
export const FORM = 1;
export const WORDED = 'worded.jsonl';
const LINE = closed({ form: only(FORM), at: moment, desk: text(120), print: spelled(PRINT), shown: sum });

export const writeWorded = (line: Worded) => JSON.stringify({ form: FORM, ...line });
/** Null for a line that this version cannot read. It may say that these words were asked long ago, so nobody passes it over. */
export function readWorded(written: string): Worded | null {
  let said: unknown;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  if (LINE(said) !== null) return null;
  const { form: _, ...line } = said as Worded & { form: number };
  return line;
}
