import { isMoment } from '../../shared/domain/moment.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import type { Again, Compared } from '../domain/doubt.ts';

/** The file in the settings folder that says what a page showed and since when. Whoever judges an answer reads it; the carrier reads it only when its own journal is gone or behind. */
export const FORM = 1;
export const DOUBTS = 'doubts.json';

export const writeDoubts = (pages: readonly Compared[], again: Again | null = null) => `${JSON.stringify({ form: FORM, ...again && { again }, pages }, null, 2)}\n`;
/** The carrier of a desk that names no other computer says in so many words that nobody compares here, and when it said so last. A file that is missing never means that. */
export const writeAlone = (alone: string) => `${JSON.stringify({ form: FORM, alone, pages: [] }, null, 2)}\n`;
/** `alone`: when that was said last, or null where somebody compares. `again`: null in most files, and in every older one. */
export type Told = { alone: string | null; again: Again | null; pages: readonly Compared[] };

const isObject = (one: unknown): one is Record<string, unknown> => typeof one === 'object' && one !== null;
const isMomentOrNull = (one: unknown) => one === null || isMoment(one);
const isDifference = (one: unknown) => isObject(one) && typeof one['print'] === 'string' && isMoment(one['since']) && isMomentOrNull(one['until']);
const isCompared = (one: unknown): one is Compared => isObject(one) && typeof one['page'] === 'string' && isMomentOrNull(one['checked']) && Array.isArray(one['differed']) && one['differed'].every(isDifference);
const isAgain = (one: unknown): one is Again => isObject(one) && typeof one['version'] === 'string' && typeof one['print'] === 'string';

export function readDoubts(text: string): Result<Told> {
  let said: { form?: unknown; alone?: unknown; again?: unknown; pages?: unknown } | null;
  try { said = JSON.parse(text); } catch { return refuse('damaged-doubts'); }
  if (said?.form !== FORM || !Array.isArray(said.pages) || !said.pages.every(isCompared)) return refuse('damaged-doubts');
  const { alone = null, again = null, pages } = said;
  if (alone !== null && (!isMoment(alone) || pages.length > 0)) return refuse('damaged-doubts');
  if (again !== null && !isAgain(again)) return refuse('damaged-doubts');
  return done({ alone, again, pages });
}
