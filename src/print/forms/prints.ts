import { isOf, isText, isYesOrNo, listOf, orNull, type Fields, type Fits } from '../../shared/domain/fits.ts';
import { isMoment } from '../../shared/domain/moment.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import type { Entry, Known, Unsure } from '../domain/known.ts';
import type { Hour, Line } from '../domain/memory.ts';

export const FORM = 1;

/** Up to version 0.1.2 an entry was forgotten after 30 days with a look, which were counted in `day` and `days`. Such a version reads no page without the two, and then begins to count anew. */
const OLDER = { page: { day: null }, entry: { days: 0 } };
/** `held` is missing in what a version up to 0.1.2 wrote, and where nothing was held against our own files. */
const ENTRY: Readonly<Record<Exclude<keyof Entry, 'held'> | keyof typeof OLDER.entry, Fits>> = { print: isText, since: isMoment, until: orNull(isMoment), joined: isYesOrNo, silent: isYesOrNo, days: Number.isSafeInteger };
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
  page: { page: isText, low: isMoment, high: isMoment, checked: orNull(isMoment), shown: listOf(isText), unsure: orNull(isOf(UNSURE)), differed: listOf(isOf(ENTRY)), day: orNull(isText) } satisfies Record<keyof Known | keyof typeof OLDER.page | 'page', Fits>,
};

export const writeLine = (line: Line) => JSON.stringify({ form: FORM, ...line, ...line.kind === 'page' && { ...OLDER.page, differed: line.differed.map((one) => ({ ...one, ...OLDER.entry })) } });
function withoutOlder(line: Line): Line {
  if (line.kind !== 'page') return line;
  const { day: _, differed, ...one } = line as typeof line & { day?: unknown };
  return { ...one, differed: differed.map(({ print, since, until, joined, silent, held }) => ({ print, since, until, joined, silent, ...held === true && { held } })) };
}

export function readLine(text: string): Result<Line> {
  let said: Record<string, unknown> | null;
  try { said = JSON.parse(text); } catch { return refuse('damaged-line'); }
  const fields = Object.entries(FIELDS).find(([kind]) => kind === said?.['kind'])?.[1];
  if (!said || said['form'] !== FORM || !fields || !isMoment(said['at']) || !isOf(fields)(said)) return refuse('damaged-line');
  const { form: _, ...line } = said;
  return done(withoutOlder(line as Line));
}
