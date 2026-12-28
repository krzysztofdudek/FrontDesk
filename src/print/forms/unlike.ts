import { isPlain, type OtherHeader, type Unlike } from '../domain/unlike.ts';

/** The carrier writes here how a page differs, for `front-desk status` on the same computer. It decides nothing: whether an answer counts stands in `doubts.json`. */
export const FORM = 1;
export const UNLIKE = 'unlike.json';

/** `print` is that of the page that was seen, as in `doubts.json`. */
export type Seen = Unlike & { page: string; print: string };

export const writeUnlike = (pages: readonly Seen[]) => `${JSON.stringify({ form: FORM, pages }, null, 2)}\n`;

const isObject = (one: unknown): one is Record<string, unknown> => typeof one === 'object' && one !== null;
const isCount = (one: unknown) => Number.isSafeInteger(one) && Number(one) >= 0;
const isHeader = (one: unknown): one is OtherHeader => isObject(one) && (one['name'] === null || isPlain(one['name'])) && ['added', 'missing', 'other'].includes(`${one['how']}`);
const areVersions = (one: unknown) => one === null || (isObject(one) && isPlain(one['here']) && isPlain(one['there']));
const isSeen = (one: unknown): one is Seen => isObject(one) && typeof one['page'] === 'string' && typeof one['print'] === 'string' && areVersions(one['versions'])
  && Array.isArray(one['headers']) && one['headers'].every(isHeader) && isCount(one['more']) && isCount(one['files']) && (one['first'] === null || typeof one['first'] === 'string');

/** Null for a file that nobody can read. Then nobody says how the page differs, only that it does. */
export function readUnlike(text: string): readonly Seen[] | null {
  let said: { form?: unknown; pages?: unknown } | null;
  try { said = JSON.parse(text); } catch { return null; }
  return said?.form === FORM && Array.isArray(said.pages) && said.pages.every(isSeen) ? said.pages : null;
}
