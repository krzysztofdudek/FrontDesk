import { closed, either, moment, only, orNull, text, list, type Form } from '../../shared/domain/closed.ts';
import type { KeyLine } from '../domain/keys.ts';

/** `keys.jsonl` on every computer that acts by an answer: whose key counts there. The carrier adds what the desk tells, and the command `front-desk` what somebody types there. */
export const FORM = 1;
export const KEYS = 'keys.jsonl';
/** What stands in `vouched` and in `ended` is for the checker, which has a word for each fault in it. */
const said: Form<object> = (one, at = '') => typeof one === 'object' && one !== null && !Array.isArray(one) ? null : { at, why: 'kind' };
const name = text(120);
const OWN = { id: text(2000), public: text(4000), site: text(300), pages: list(text(2000), 20, 1), from: text(40), until: orNull(text(40)) };
const [FIRST, VOUCHED] = [closed(OWN), closed({ ...OWN, vouched: said })];
export const ENTRY: Form<object> = (one, at) => (typeof one === 'object' && one !== null && Object.hasOwn(one, 'vouched') ? VOUCHED : FIRST)(one, at);
const KEY = { form: only(FORM), at: moment, person: name, entry: ENTRY };
const LINE = either('kind', { came: closed({ kind: only('came'), ...KEY }), compared: closed({ kind: only('compared'), ...KEY }), ended: closed({ kind: only('ended'), form: only(FORM), at: moment, key: text(2000), ended: said }) });

export const writeLine = (line: KeyLine) => JSON.stringify({ form: FORM, ...line });
/** Null for a line that this version cannot read. It may be the end of a key, so nobody may pass it over. */
export function readLine(line: string): KeyLine | null {
  let one: unknown;
  try { one = JSON.parse(line); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  if (LINE(one) !== null) return null;
  const { form: _, ...rest } = one as KeyLine & { form: number };
  return rest;
}
