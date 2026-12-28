import { COPY_OLD_MS } from '../../people/offers.ts';
import { between } from '../../shared/domain/moment.ts';
import { hasFile } from '../../shared/acts/files.ts';
import type { FileStore } from '../../shared/ports/file-store.ts';
import { copiesIn, FILES, folderOf } from '../domain/kept.ts';
import { COPIES, readCopies, type About, type Missing, type Why } from '../forms/copies.ts';
import { COPY, readCopy } from '../forms/copy.ts';
import type { Folders } from '../ports/folders.ts';

/** So many are looked for. Whoever lost more than these mends the disk first. */
const LOOKS_FOR = 20;
/** `copy`: the hour of the last copy here that still has the file whole, or null when none has. */
export type Lacks = Pick<Missing, 'sha256' | 'name' | 'item'> & { copy: string | null };
/**
 * How it stands with the copies that this computer keeps. `count`: so many lie there. `held`: the last one that was read back whole. `why`: null when that one still lies there and is young enough, or what is in the way:
 * the word for the last failure, `not-yet` before the first try, `gone` when the last good one is not there any more, `no-service` when nobody has tried for too long, `unknown` when nobody can read what came of it.
 * `lacks`: files that are missing at the desk, and `more`: how many beside these.
 */
export type Kept = { count: number; held: string | null; tried: string | null; why: Why | 'not-yet' | 'gone' | 'no-service' | 'unknown' | null; about: About | null; lacks: readonly Lacks[]; more: number };

/** Which copy has each of these files. It is read once more, for a disk can lose here what it kept well before. */
async function lacksOf(folders: Folders, copies: readonly string[], missing: readonly Missing[]): Promise<readonly Lacks[]> {
  if (missing.length === 0) return [];
  const read = [];
  for (const at of copies) { const said = await folders.store(folderOf(at)).get(COPY); const files = typeof said === 'string' ? undefined : readCopy(said.text)?.files; if (files) read.push({ at, files }); }
  const all = [];
  for (const one of missing) {
    const has = read.flatMap(({ at, files }) => { const file = files.find(({ sha256 }) => sha256 === one.sha256); return file ? [{ at, file }] : []; })[0];
    all.push({ ...one, copy: has && await hasFile(folders.store(FILES), { ...has.file, by: null }) ? has.at : null });
  }
  return all;
}
/** What `front-desk status` says of them. It looks for the folder itself, for a disk can be taken out after a good copy. */
export async function copiesHere(settings: Pick<FileStore, 'get'>, folders: Folders, now: string): Promise<Kept> {
  const [lies, names] = [await settings.get(COPIES), await folders.names()];
  const last = typeof lies === 'string' ? null : readCopies(lies.text);
  const all = typeof names === 'string' ? [] : copiesIn(names);
  const why = (): Kept['why'] => {
    if (typeof names === 'string') return names === 'nothing there' ? 'no-folder' : 'closed-folder';
    if (last === null) return lies === 'nothing there' ? 'not-yet' : 'unknown';
    if (last.why !== null) return last.why;
    if (last.held === null || !all.includes(last.held)) return 'gone';
    return between(last.held, now) > COPY_OLD_MS ? 'no-service' : null;
  };
  const missing = last?.missing ?? [];
  return { count: all.length, held: last?.held ?? null, tried: last?.tried ?? null, why: why(), about: last?.about ?? null, lacks: await lacksOf(folders, all, missing.slice(0, LOOKS_FOR)), more: Math.max(0, missing.length - LOOKS_FOR) };
}
