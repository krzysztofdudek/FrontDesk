import type { ReplyTo } from '../../questions/offers.ts';
import { LITTLE, PIECE, piecesOf, takePiece, together } from '../../shared/acts/files.ts';
import type { Result } from '../../shared/domain/result.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import type { CopiedPart } from '../../shared/domain/whole-copy.ts';
import type { Written } from '../../shared/ports/journal.ts';
import { COMING, FILES, folderOf } from '../domain/kept.ts';
import type { About, Why } from '../forms/copies.ts';
import type { Folders } from '../ports/folders.ts';
import { FILE_OF } from './whole-desk.ts';

export type Listed = Omit<ReplyTo<'copy'>, 'form' | 'ok'>;
type File = Listed['files'][number];
/** Why there is no copy, and what was wrong where one thing was. */
export type NoCopy = { ok: false; why: Why; about: About | null };
export type Came<Value> = { ok: true; value: Value } | NoCopy;
export const came = <Value>(value: Value): Came<Value> => ({ ok: true, value });
export const noCopy = (why: Why, about: About | null = null): NoCopy => ({ ok: false, why, about });

export const aboutPart = (of: CopiedPart, line: number | null = null): About => ({ of, line, sha256: null, name: null, item: null });

/** The desk, as whoever copies it sees it. `gone`: there is no such piece any more. */
export type Gives = {
  list(): Promise<Came<Listed>>;
  piece(one: { of: CopiedPart | 'file'; sha256: string | null; from: number; bytes: number }): Promise<Uint8Array | 'gone' | NoCopy>;
};
/** Why nothing can be read or written there: the folder is not there any more, or it is closed. */
export const noDisk = async (folders: Folders): Promise<NoCopy> => noCopy(await folders.stands() === 'nothing there' ? 'no-folder' : 'closed-folder');
const notWritten = async (folders: Folders, put: Exclude<Written, 'written'>) => put === 'no room' ? noCopy('no-room') : noDisk(folders);

/** Takes away what an earlier try left. */
export async function clearsAway(folders: Folders): Promise<Came<null>> {
  const names = await folders.names();
  if (typeof names === 'string') return noDisk(folders);
  for (const name of names) if (name.endsWith(COMING) && await folders.drop(name) !== 'gone') return noDisk(folders);
  return came(null);
}

/** One part whole, or `changes` when it is no longer what the list says. */
async function partFrom(desk: Gives, { of, bytes, sha256 }: Listed['parts'][number]): Promise<Came<Uint8Array>> {
  const all = new Uint8Array(bytes);
  for (let from = 0; from < bytes; from += PIECE) {
    const wanted = Math.min(PIECE, bytes - from);
    const piece = await desk.piece({ of, sha256: null, from, bytes: wanted });
    if (piece === 'gone') return noCopy('changes');
    if (!(piece instanceof Uint8Array)) return piece;
    if (piece.length !== wanted) return noCopy('changes');
    all.set(piece, from);
  }
  return sumOf(all) === sha256 ? came(all) : noCopy('changes');
}
/** Brings one file into the folder of all files. Whether it is the right one shows when it is read back. */
export async function fetchFile(folders: Folders, desk: Gives, { sha256, bytes }: File): Promise<Came<null>> {
  for (let from = 0; from < bytes; from += PIECE) {
    const piece = await desk.piece({ of: 'file', sha256, from, bytes: Math.min(PIECE, bytes - from) });
    if (piece === 'gone') return noCopy('changes');
    if (!(piece instanceof Uint8Array)) return piece;
    const took: Result<null> = await takePiece(folders.store(FILES), { sha256, part: from / PIECE, by: null }, piece);
    if (!took.ok) return took.refused === 'no-room' ? noCopy('no-room') : noDisk(folders);
  }
  return came(null);
}
/** Fetches the list and everything that it names and that does not lie here yet, into a folder that is no copy. `lay`: the files that lay here before, which nobody has read yet. */
export async function fetchAll(folders: Folders, desk: Gives): Promise<Came<{ listed: Listed; lay: readonly File[] }>> {
  const list = await desk.list();
  if (!list.ok) return list;
  const listed = list.value;
  const [names, room] = [await folders.store(FILES).names(), await folders.room()];
  if (names === 'could not ask' || room === 'could not ask') return noDisk(folders);
  const lies = new Set(names);
  const isHere = (one: File) => piecesOf(one).every((name) => lies.has(name));
  const lacks = listed.files.filter((one) => !isHere(one));
  if (room - together([...listed.parts, ...lacks]) < LITTLE) return noCopy('no-room');
  const store = folders.store(`${folderOf(listed.at)}${COMING}`);
  for (const part of listed.parts) {
    const bytes = await partFrom(desk, part);
    if (!bytes.ok) return bytes;
    const put = await store.put(FILE_OF[part.of], bytes.value);
    if (put !== 'written') return notWritten(folders, put);
  }
  for (const file of lacks) { const brought = await fetchFile(folders, desk, file); if (!brought.ok) return brought; }
  return came({ listed, lay: listed.files.filter(isHere) });
}
