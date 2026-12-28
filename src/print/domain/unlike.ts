import { sumOf } from '../../shared/domain/sum.ts';
import { readList } from '../forms/list.ts';
import { isCounted } from './headers.ts';
import { LIST, type Page, type Served } from './page.ts';

/** A header by its name, never by its value. The name is null when no person could read it safely in a sentence. */
export type OtherHeader = { name: string | null; how: 'added' | 'missing' | 'other' };
/** How a page that was served differs from the one that is installed here. `versions` is null when both name the same; else nobody counts the files, for all may be others. `more` counts the headers beyond those named, `files` the files that are others, and `first` is one of them that this computer has too. */
export type Unlike = { versions: { here: string; there: string } | null; headers: readonly OtherHeader[]; more: number; files: number; first: string | null };

/** More would fill a screen, and one is enough to look for the cause. */
const NAMED_MOST = 5;
/** Whoever serves the page chooses these words, and a person or an agent reads them. So they are short, and without a space no sentence. */
export const isPlain = (one: unknown): one is string => typeof one === 'string' && /^[a-z\d][a-z\d.-]{0,39}$/.test(one);

function versionIn(page: Page): string | null {
  const list = page.get(LIST);
  const read = list ? readList(new TextDecoder().decode(list.bytes)) : null;
  return read?.ok && isPlain(read.value.version) ? read.value.version : null;
}

const saidIn = ({ headers }: Served, name: string) => JSON.stringify(headers.filter(([one]) => one.toLowerCase() === name).map(([, value]) => value).sort());
const NOTHING = JSON.stringify([]);
function headersApart(own: Served, there: Served): readonly OtherHeader[] {
  const names = [...new Set([...own.headers, ...there.headers].map(([name]) => name.toLowerCase()))].filter(isCounted);
  return names.flatMap((name) => {
    const [ours, theirs] = [saidIn(own, name), saidIn(there, name)];
    return ours === theirs ? [] : [{ name: isPlain(name) ? name : null, how: ours === NOTHING ? 'added' : theirs === NOTHING ? 'missing' : 'other' } as const];
  });
}
const isSameFile = (one: Served, other: Served) => one.status === other.status && one.whole === other.whole && sumOf(one.bytes) === sumOf(other.bytes);

export function unlikeOf(own: Page, there: Page): Unlike {
  const both = [...own].flatMap(([address, ours]) => { const theirs = there.get(address); return theirs ? [{ address, ours, theirs }] : []; });
  const all = new Map(both.flatMap(({ ours, theirs }) => headersApart(ours, theirs)).map((one) => [`${one.how} ${one.name}`, one]));
  const headers = { headers: [...all.values()].slice(0, NAMED_MOST), more: Math.max(0, all.size - NAMED_MOST) };
  const [here, says] = [versionIn(own), versionIn(there)];
  if (here !== null && says !== null && here !== says) return { versions: { here, there: says }, ...headers, files: 0, first: null };
  const others = [...own.keys()].filter((address) => { const [ours, theirs] = [own.get(address), there.get(address)]; return !ours || !theirs || !isSameFile(ours, theirs); });
  return { versions: null, ...headers, files: others.length + [...there.keys()].filter((address) => !own.has(address)).length, first: others.find((address) => address !== LIST) ?? others[0] ?? null };
}
