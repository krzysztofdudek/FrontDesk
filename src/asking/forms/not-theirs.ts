import { closed, either, moment, only, spelled, sum, text } from '../../shared/domain/closed.ts';
import type { Line } from '../domain/not-theirs.ts';
import { MARK } from './asked.ts';

/** `not-theirs.jsonl` beside `asked.jsonl`: which answers this computer did not take for the word of a person, and what became of that. It holds no word of a question or an answer. */
export const FORM = 1;
export const NOT_THEIRS = 'not-theirs.jsonl';
/** So long may be what somebody says of one that they settle. */
export const WHY_MOST = 500;
const ITS = { form: only(FORM), at: moment, desk: text(120), mark: spelled(MARK), signed: sum };
const LINE = either('kind', {
  doubted: closed({ kind: only('doubted'), ...ITS, why: spelled(/^[a-z][a-z-]{0,59}$/) }),
  good: closed({ kind: only('good'), ...ITS }),
  settled: closed({ kind: only('settled'), ...ITS, words: text(WHY_MOST) }),
});

export const writeLine = (line: Line) => JSON.stringify({ form: FORM, ...line });
/** Null for a line that this version cannot read. It may be a doubt, so nobody passes it over. */
export function readLine(written: string): Line | null {
  let said: unknown;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  if (LINE(said) !== null) return null;
  const { form: _, ...line } = said as Line & { form: number };
  return line;
}
