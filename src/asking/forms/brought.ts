import { closed, moment, only, spelled, sum, text } from '../../shared/domain/closed.ts';
import type { Into } from '../domain/asked.ts';
import { MARK } from './asked.ts';

/** `brought.jsonl` beside `asked.jsonl`: into which thread each letter with something signed went. It is a file of its own, for version 0.1.0 reads `asked.jsonl` too, and would call no answer signed with a line there that it does not know. */
export const FORM = 1;
export const BROUGHT = 'brought.jsonl';
const LINE = closed({ form: only(FORM), at: moment, desk: text(120), mark: spelled(MARK), signed: sum, letter: sum, thread: text(200) });

export const writeInto = (line: Into) => JSON.stringify({ form: FORM, ...line });
/** Null for a line that this version cannot read. It may name the thread in which the very same words stand, so nobody passes it over. */
export function readInto(written: string): Into | null {
  let said: unknown;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  if (LINE(said) !== null) return null;
  const { form: _, ...line } = said as Into & { form: number };
  return line;
}
