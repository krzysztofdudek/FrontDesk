import { done, refuse, type Result } from '../../shared/domain/result.ts';

export const FORM = 1;
/** What the page says of itself. Nobody believes the version; it is only one more thing that has to be the same. */
export type List = { version: string; files: readonly string[] };

/** A page of more files than this is none of ours, and would keep a computer busy for ever. */
const MOST = 1000;
const isAddress = (one: unknown) => typeof one === 'string' && one.startsWith('/');
const areFiles = (all: unknown): all is readonly string[] => Array.isArray(all) && all.length <= MOST && all.every(isAddress) && new Set(all).size === all.length;

export const writeList = ({ version, files }: List) => `${JSON.stringify({ form: FORM, version, files })}\n`;

export function readList(text: string): Result<List> {
  let said: Partial<List & { form: unknown }> | null;
  try { said = JSON.parse(text); } catch { return refuse('no-list'); }
  if (said?.form !== FORM || typeof said.version !== 'string' || !areFiles(said.files)) return refuse('no-list');
  return done({ version: said.version, files: said.files });
}
