import { clearOut } from '../../shared/acts/files.ts';
import { COMING, copiesIn, FILES, folderOf, heldAgainst, KEEPS, shorter } from '../domain/kept.ts';
import { COPY, readCopy, writeCopy, type CopyJson } from '../forms/copy.ts';
import type { Folders } from '../ports/folders.ts';
import { aboutPart, came, noCopy, noDisk, type Came } from './fetch.ts';

/** What stands beside each copy that lies here, the newest first. Null for one whose `copy.json` nobody can read. */
async function kept(folders: Folders): Promise<Came<readonly { at: string; copy: CopyJson | null }[]>> {
  const names = await folders.names();
  if (typeof names === 'string') return noDisk(folders);
  const all = [];
  for (const at of copiesIn(names)) {
    const said = await folders.store(folderOf(at)).get(COPY);
    if (said === 'could not ask') return noDisk(folders);
    all.push({ at, copy: said === 'nothing there' ? null : readCopy(said.text) });
  }
  return came(all);
}
/** Makes a copy out of what was read back whole, unless a line is missing that an earlier one has. Until the folder has its name there is none. */
export async function counts(folders: Folders, copy: Omit<CopyJson, 'form'>): Promise<Came<null>> {
  const before = await kept(folders);
  if (!before.ok) return before;
  const last = heldAgainst(copy, before.value.map((one) => one.copy).filter((one) => one !== null));
  const of = last && shorter(copy, last);
  if (of) return noCopy('fewer-lines', aboutPart(of));
  const [name, coming] = [folderOf(copy.at), `${folderOf(copy.at)}${COMING}`];
  const put = await folders.store(coming).put(COPY, writeCopy(copy));
  if (put !== 'written') return put === 'no room' ? noCopy('no-room') : noDisk(folders);
  return await folders.rename(coming, name) === 'renamed' ? came(null) : noDisk(folders);
}
/** Takes the copies of this desk away that are more than stay, the oldest first, and then the files that no copy names. Only somebody who has just made a good one asks for it. */
export async function letsGo(folders: Folders, desk: string): Promise<void> {
  const all = await kept(folders);
  if (!all.ok) return;
  const last = all.value.filter(({ copy }) => copy?.desk === desk)[KEEPS - 1];
  /** One that nobody can read is no good copy, and goes when its time has come. That of another desk stays. */
  const old = last ? all.value.filter(({ at, copy }) => at < last.at && (copy === null || copy.desk === desk)).toReversed() : [];
  /** Under this name it is no copy, so one that is cut while it goes never passes for a whole one. */
  for (const name of old.map(({ at }) => folderOf(at))) if (await folders.rename(name, `${name}${COMING}`) !== 'renamed' || await folders.drop(`${name}${COMING}`) !== 'gone') return;
  const stay = all.value.filter((one) => !old.includes(one)).map(({ copy }) => copy);
  /** What a copy names that nobody can read, nobody knows. */
  if (stay.includes(null)) return;
  const named = new Set(stay.flatMap((copy) => copy?.files.map(({ sha256 }) => sha256) ?? []));
  await clearOut(folders.store(FILES), (sha256) => named.has(sha256));
}
