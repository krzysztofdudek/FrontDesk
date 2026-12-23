import { isMoment } from '../../shared/domain/moment.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import type { Compared } from '../domain/doubt.ts';

/** The file in the settings folder of Minions. Its form was agreed with Minions, which reads it; this program reads it only when its own journal is gone or behind. */
export const FORM = 1;
export const DOUBTS = 'doubts.json';

export const writeDoubts = (pages: readonly Compared[]) => `${JSON.stringify({ form: FORM, pages }, null, 2)}\n`;

const isObject = (one: unknown): one is Record<string, unknown> => typeof one === 'object' && one !== null;
const isMomentOrNull = (one: unknown) => one === null || isMoment(one);
const isDifference = (one: unknown) => isObject(one) && typeof one['print'] === 'string' && isMoment(one['since']) && isMomentOrNull(one['until']);
const isCompared = (one: unknown): one is Compared => isObject(one) && typeof one['page'] === 'string' && isMomentOrNull(one['checked']) && Array.isArray(one['differed']) && one['differed'].every(isDifference);

export function readDoubts(text: string): Result<readonly Compared[]> {
  let said: { form?: unknown; pages?: unknown } | null;
  try { said = JSON.parse(text); } catch { return refuse('damaged-doubts'); }
  if (said?.form !== FORM || !Array.isArray(said.pages) || !said.pages.every(isCompared)) return refuse('damaged-doubts');
  return done(said.pages);
}
