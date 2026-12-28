import { closed, either, moment, only, orNull, pageAddress, second, spelled, sum, text } from '../../shared/domain/closed.ts';
import type { Line } from '../domain/asked.ts';

/** `asked.jsonl` on every computer that asks and acts, one line for each thing, never changed and never taken out. Whatever changes something stands there before it goes to the desk. */
export const FORM = 1;
export const ASKED = 'asked.jsonl';
const name = spelled(/^[\w-]{16,64}$/);
const CALL = { form: only(FORM), at: moment, sum, id: name, by: name };
const PLACE = { form: only(FORM), at: moment, desk: text(120), item: spelled(/^\d{1,9}$/) };
const ANSWER = { ...PLACE, mark: spelled(/^\d{1,9}\/\d{1,6}$/), answer: sum };
/** The print of a question. */
export const PRINT = /^1:[\da-f]{64}$/;
/** The mark of a letter in which something signed stands. */
export const MARK = /^(?:W\d{1,9}|\d{1,9}\/\d{1,6})$/;
const LINE = either('kind', {
  sent: closed({ kind: only('sent'), ...CALL }), left: closed({ kind: only('left'), ...CALL }), heard: closed({ kind: only('heard'), ...CALL }),
  asked: closed({ kind: only('asked'), ...PLACE, print: spelled(PRINT), thread: orNull(closed({ id: text(200), title: text(120) })) }),
  good: closed({ kind: only('good'), ...ANSWER, given: second, strength: only('finger', 'session'), page: pageAddress }),
  brought: closed({ kind: only('brought'), form: only(FORM), at: moment, desk: text(120), mark: spelled(MARK), signed: sum, letter: sum }),
  printed: closed({ kind: only('printed'), ...ANSWER }),
  used: closed({ kind: only('used'), ...ANSWER, what: text(300), by: name }),
});

export const writeLine = (line: Line) => JSON.stringify({ form: FORM, ...line });
/** Null for a line that this version cannot read. It may be an answer that overtook another one, so whoever checks an answer does not pass it over. */
export function readLine(written: string): Line | null {
  let said: unknown;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  if (LINE(said) !== null) return null;
  const { form: _, ...line } = said as Line & { form: number };
  return line;
}
