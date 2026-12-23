import { isMoment } from '../../shared/domain/moment.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import type { Entry, Unsure } from '../domain/known.ts';
import type { Hour, Line } from '../domain/memory.ts';

export const FORM = 1;

type Fits = (one: unknown) => boolean;
type Fields = Readonly<Record<string, Fits>>;
const isText: Fits = (one) => typeof one === 'string';
const isYesOrNo: Fits = (one) => typeof one === 'boolean';
const orNull = (fits: Fits): Fits => (one) => one === null || fits(one);
const listOf = (fits: Fits): Fits => (one) => Array.isArray(one) && one.every(fits);
const isOf = (fields: Fields): Fits => (one) => typeof one === 'object' && one !== null && Object.entries(fields).every(([name, fits]) => fits((one as Record<string, unknown>)[name]));

const ENTRY: Readonly<Record<keyof Entry, Fits>> = { print: isText, since: isMoment, until: orNull(isMoment), days: Number.isSafeInteger, joined: isYesOrNo, silent: isYesOrNo };
const UNSURE: Readonly<Record<keyof Unsure, Fits>> = { print: isText, whole: isYesOrNo };
/** The hour itself is looked at in every line. */
const HOUR: Readonly<Record<Exclude<keyof Hour, 'at'>, Fits>> = { passed: Number.isSafeInteger };
const FIELDS: Readonly<Record<Line['kind'], Fields>> = {
  'first-start': { high: isMoment },
  clock: HOUR,
  version: { version: isText, network: isText, print: isText },
  right: { ...HOUR, page: isText, print: isText },
  unsure: { ...HOUR, page: isText, print: isText, whole: isYesOrNo },
  differs: { ...HOUR, page: isText, print: isText, silent: isYesOrNo },
  page: { page: isText, low: isMoment, high: isMoment, checked: orNull(isMoment), shown: listOf(isText), day: orNull(isText), unsure: orNull(isOf(UNSURE)), differed: listOf(isOf(ENTRY)) },
};

export const writeLine = (line: Line) => JSON.stringify({ form: FORM, ...line });

export function readLine(text: string): Result<Line> {
  let said: Record<string, unknown> | null;
  try { said = JSON.parse(text); } catch { return refuse('damaged-line'); }
  const fields = Object.entries(FIELDS).find(([kind]) => kind === said?.['kind'])?.[1];
  if (!said || said['form'] !== FORM || !fields || !isMoment(said['at']) || !isOf(fields)(said)) return refuse('damaged-line');
  const { form: _, ...line } = said;
  return done(line as Line);
}
