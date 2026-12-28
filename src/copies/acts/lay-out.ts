import { piecesOf } from '../../shared/acts/files.ts';
import type { CopiedPart } from '../../shared/domain/whole-copy.ts';
import type { Written } from '../../shared/ports/journal.ts';
import { COMING, FILES } from '../domain/kept.ts';
import type { CopyJson } from '../forms/copy.ts';
import type { Folders, FoldersAt, Store } from '../ports/folders.ts';
import { FILE_OF } from './whole-desk.ts';

/** Where the new desk goes: a folder of this name in `parent`, which somebody has made. `seals` puts there what no copy has. */
export type NewDesk = { parent: string; name: string; texts: Readonly<Record<CopiedPart, string>>; files: CopyJson['files']; seals(secrets: Store): Promise<boolean> };
/** What was not written, by its name in the folder. */
export type NotLaid = { not: Exclude<Written, 'written'> | 'taken'; what: string };
const SECRETS = 'secrets';

/** Makes the folder of a desk out of a copy. It gets its name last, so one that was cut on its way passes for none, and the next try begins it anew. The copy stays as it is. */
export async function layOut(foldersAt: FoldersAt, copies: Folders, { parent, name, texts, files, seals }: NewDesk): Promise<NotLaid | null> {
  const [there, coming] = [foldersAt(parent), `${name}${COMING}`];
  if (await there.drop(coming) !== 'gone') return { not: 'could not ask', what: coming };
  const desk = there.store(coming);
  for (const [of, text] of Object.entries(texts)) {
    const what = FILE_OF[of as CopiedPart];
    const put = await desk.put(what, text);
    if (put !== 'written') return { not: put, what };
  }
  const inside = foldersAt(`${parent}/${coming}`);
  const [from, to] = [copies.store(FILES), inside.store(FILES)];
  for (const what of files.flatMap(piecesOf)) {
    const bytes = await from.bytes(what);
    const put = typeof bytes === 'string' ? 'could not ask' : await to.put(what, bytes);
    if (put !== 'written') return { not: put, what };
  }
  if (!await seals(inside.store(SECRETS))) return { not: 'could not ask', what: SECRETS };
  /** An empty folder gives way, and one with anything in it never does. */
  if (await foldersAt(`${parent}/${name}`).stands() === 'empty' && await there.drop(name) !== 'gone') return { not: 'could not ask', what: name };
  const came = await there.rename(coming, name);
  return came === 'renamed' ? null : { not: came, what: name };
}
