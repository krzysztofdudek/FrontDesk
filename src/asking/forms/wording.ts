import { closed, list, only, text, type Form } from '../../shared/domain/closed.ts';
import type { Wording } from '../domain/unfit.ts';

/** `wording.json` beside `computer.json`: what hangs on a language or on a house. Whoever sets a computer up writes it, and without it nothing of the kind is looked at. */
export const FORM = 1;
export const WORDING = 'wording.json';
const read = (pattern: string) => new RegExp(pattern, 'iu');
const pattern: Form<string> = (one, at = '') => {
  const wrong = text(2000)(one, at);
  if (wrong) return wrong;
  try { read(String(one)); return null; } catch (error) { if (error instanceof SyntaxError) return { at, why: 'kind' }; throw error; }
};
/** `in` names the fields of a question where a pattern holds, such as `context` or `options.leads`, and `question.text` for its sentence; the text of `reply` is `words`, of `say` and `alarm` it is `text`. */
const WHOLE = closed({ form: only(FORM), refuses: list(closed({ pattern, in: list(text(60), 40, 1), says: text(500) }), 200), asks: list(pattern, 200) });

/** The place that does not fit, when it is not to be used. Capitals do not count in a pattern. */
export function readWording(written: string): { ok: true; value: Wording } | { ok: false; at: string } {
  let said: unknown;
  try { said = JSON.parse(written.replace(/^\ufeff/, '')); } catch (error) { if (error instanceof SyntaxError) return { ok: false, at: '' }; throw error; }
  const wrong = WHOLE(said);
  if (wrong) return { ok: false, at: wrong.at };
  const { refuses, asks } = said as { refuses: { pattern: string; in: string[]; says: string }[]; asks: string[] };
  return { ok: true, value: { refuses: refuses.map((one) => ({ ...one, pattern: read(one.pattern) })), asks: asks.map(read) } };
}
