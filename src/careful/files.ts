import { appendFile, chmod, lstat, mkdir, open, readdir, readFile, rename, rm, stat, statfs, truncate, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const FOR_ONE_ACCOUNT = { folder: 0o700, file: 0o600 };
const codeOf = (error: unknown) => (error as { code?: unknown } | null)?.code;

/** Says that there is no room, and throws everything else on. */
function noRoom(error: unknown): 'no room' {
  if (codeOf(error) === 'ENOSPC' || codeOf(error) === 'EDQUOT') return 'no room';
  throw error;
}
async function orNothing<T>(asked: Promise<T>): Promise<T | null> {
  try { return await asked; } catch (error) { if (codeOf(error) === 'ENOENT') return null; throw error; }
}
export const folderOf = (path: string) => mkdir(dirname(path), { recursive: true, mode: FOR_ONE_ACCOUNT.folder });
/** The bytes of a new file can be on the disk and its name not yet, so a power failure would take it away. Windows opens no folder. */
async function keepName(path: string): Promise<void> {
  if (process.platform === 'win32') return;
  const folder = await open(dirname(path), 'r');
  try { await folder.sync(); } finally { await folder.close(); }
}

/** What lies under this name. A link is one only when it leads to a folder, and whatever nobody can find out is not "nothing". */
export async function liesAt(path: string): Promise<'nothing' | 'folder' | 'link' | 'file' | 'could not ask'> {
  try {
    const under = await lstat(path);
    if (!under.isSymbolicLink()) return under.isDirectory() ? 'folder' : 'file';
    return (await stat(path)).isDirectory() ? 'link' : 'could not ask';
  } catch (error) {
    if (codeOf(error) !== 'ENOENT') return 'could not ask';
    /** A link that leads nowhere fails in the same way as no name at all, so the name is looked at by itself. */
    return lstat(path).then(() => 'could not ask' as const, (itself) => codeOf(itself) === 'ENOENT' ? 'nothing' as const : 'could not ask' as const);
  }
}

/** Whether the folders above a file are made before it is written, or are left as they are. */
type Folders = 'made' | 'left';

/**
 * The line is on the disk before this answers. Without room nothing of it stays, or the next line would be glued to it.
 * With `left` no folder is made, and a folder that is not there is a failure.
 */
export async function addLine(path: string, line: string, folders: Folders = 'made'): Promise<'written' | 'no room'> {
  if (folders === 'made') await folderOf(path);
  const before = (await orNothing(stat(path)))?.size ?? null;
  try {
    await appendFile(path, `${line}\n`, { flush: true, mode: FOR_ONE_ACCOUNT.file });
    if (before === null) await keepName(path);
    return 'written';
  } catch (error) {
    const answer = noRoom(error);
    if (before === null) await rm(path, { force: true });
    else await truncate(path, before);
    return answer;
  }
}

/** So many bytes this account may still write into a folder that is there. A part of a disk is often kept for the system alone. */
export async function roomIn(folder: string): Promise<number> {
  const { bavail, bsize } = await statfs(folder);
  return bavail * bsize;
}
/** The same for a folder that need not be there yet, and nothing is made: the disk of the nearest one above it counts. */
export async function roomNear(folder: string): Promise<number> {
  return await orNothing(roomIn(folder)) ?? (dirname(folder) === folder ? 0 : roomNear(dirname(folder)));
}
/** The same, and the folder is made when nobody has made it yet. */
export async function roomAt(folder: string): Promise<number> {
  await mkdir(folder, { recursive: true, mode: FOR_ONE_ACCOUNT.folder });
  return roomIn(folder);
}

export const textOf = (path: string): Promise<string | null> => orNothing(readFile(path, 'utf8'));
export const bytesOf = async (path: string): Promise<Uint8Array | null> => { const bytes = await orNothing(readFile(path)); return bytes && new Uint8Array(bytes); };

/** What lies in a folder, by its names. Nothing lies in one that is not there. */
export const namesIn = async (folder: string): Promise<readonly string[]> => await orNothing(readdir(folder)) ?? [];
/** It is no loss when the power fails before the disk has it: whoever asks again finds it and takes it away again. */
export const dropFile = (path: string): Promise<void> => rm(path, { force: true });

/** What lies in a folder, each with whether it is a folder itself, or null when the folder is not there. */
export async function insideOf(folder: string): Promise<readonly { name: string; isFolder: boolean }[] | null> {
  const all = await orNothing(readdir(folder, { withFileTypes: true }));
  return all && all.map((one) => ({ name: one.name, isFolder: one.isDirectory() }));
}
/** One that is taken stays as it is. */
export async function renameFolder(from: string, to: string): Promise<'renamed' | 'taken'> {
  if (await orNothing(stat(to)) !== null) return 'taken';
  await rename(from, to);
  await keepName(to);
  if (dirname(from) !== dirname(to)) await keepName(from);
  return 'renamed';
}
/** Takes a folder away with everything in it. */
export const dropFolder = (path: string): Promise<void> => rm(path, { recursive: true, force: true });

/** A journal grows for years, so it is never read in one piece: a text has a longest length, and one beyond it would keep the program from starting. */
const PART = 1_000_000;
const END_OF_LINE = 10;

/** All whole lines, or null without a file. What stands after the last of them was cut while it was written. Reading changes nothing, for another program may be writing. */
export async function linesOf(path: string): Promise<readonly string[] | null> {
  const file = await orNothing(open(path, 'r'));
  if (file === null) return null;
  const lines: string[] = [];
  let begun = Buffer.alloc(0);
  for await (const part of file.createReadStream({ highWaterMark: PART })) {
    const bytes = begun.length ? Buffer.concat([begun, part]) : part as Buffer<ArrayBuffer>;
    let from = 0;
    for (let end = bytes.indexOf(END_OF_LINE); end >= 0; end = bytes.indexOf(END_OF_LINE, from)) { lines.push(bytes.toString('utf8', from, end)); from = end + 1; }
    begun = bytes.subarray(from);
  }
  return lines;
}
/** What stands behind the last whole line, and where it begins. */
async function halfOf(path: string): Promise<{ at: number; half: string } | null> {
  const file = await orNothing(open(path, 'r'));
  if (file === null) return null;
  try {
    let [at, half] = [(await file.stat()).size, Buffer.alloc(0)];
    if (at > 0 && (await file.read(Buffer.alloc(1), 0, 1, at - 1)).buffer[0] === END_OF_LINE) return { at, half: '' };
    while (at > 0) {
      const from = Math.max(0, at - PART);
      const { buffer: part } = await file.read(Buffer.alloc(at - from), 0, at - from, from);
      const end = part.lastIndexOf(END_OF_LINE) + 1;
      half = Buffer.concat([part.subarray(end), half]);
      at = from + end;
      if (end > 0) break;
    }
    return { at, half: half.toString('utf8') };
  } finally { await file.close(); }
}
/** What was cut while it was written moves to a file beside, or the next line would be glued to it. */
export async function setHalfAside(path: string): Promise<void> {
  const found = await halfOf(path);
  if (found === null || found.half === '') return;
  await addLine(`${path}.half`, found.half, 'left');
  await truncate(path, found.at);
}

/** Written beside and renamed in one move, so whoever reads finds the whole file before or the whole new one. */
export async function replaceFile(path: string, what: string | Uint8Array, folders: Folders = 'made'): Promise<'written' | 'no room'> {
  if (folders === 'made') await folderOf(path);
  return replaced(path, what);
}
/** The same, and at most the one folder of the file is made. When the one above it is missing this fails: the disk to which both belong may only be taken out. */
export async function replaceFileInOne(path: string, what: string | Uint8Array): Promise<'written' | 'no room'> {
  const folder = dirname(path);
  try {
    await mkdir(folder, { mode: FOR_ONE_ACCOUNT.folder });
    await keepName(folder);
  } catch (error) { if (codeOf(error) !== 'EEXIST') return noRoom(error); }
  return replaced(path, what);
}
async function replaced(path: string, what: string | Uint8Array): Promise<'written' | 'no room'> {
  const beside = `${path}.new`;
  try {
    await writeFile(beside, what, { flush: true, mode: FOR_ONE_ACCOUNT.file });
    await rename(beside, path);
    await keepName(path);
    return 'written';
  } catch (error) {
    const answer = noRoom(error);
    await rm(beside, { force: true });
    return answer;
  }
}

/** What this program holds. Without this the file would be let go as soon as nobody names it. */
const held: DatabaseSync[] = [];
const TAKEN = 5;
/** Whoever only looks is in the way for less than a thousandth of a second. */
const LOOKS_MS = 50;
/** Together ten seconds of rest: whoever holds a journal for so long hangs. */
const RESTS_MS = 5;
const TRIES = 2000;
const restABit = () => new Promise<void>((done) => { setTimeout(done, RESTS_MS); });

/**
 * The database that comes with Node asks the system for the hold, and the system ends it with the program. A number
 * written into a file would outlive it. Nothing but the database may open the file: the system lets go of every hold that
 * a program has on a file as soon as the program closes it in any other way.
 */
async function lockOn(path: string, timeout: number): Promise<DatabaseSync | 'taken'> {
  const isNew = await orNothing(stat(path)) === null;
  const file = new DatabaseSync(path, { timeout });
  try {
    if (isNew) await chmod(path, FOR_ONE_ACCOUNT.file);
    file.exec('PRAGMA journal_mode = MEMORY; BEGIN EXCLUSIVE');
    return file;
  } catch (error) {
    file.close();
    if ((error as { errcode?: unknown }).errcode === TAKEN) return 'taken';
    throw error;
  }
}

/** Whether this program is now the only one that holds the file. */
export async function holdFile(path: string, folders: Folders = 'made'): Promise<boolean> {
  if (folders === 'made') await folderOf(path);
  const file = await lockOn(path, LOOKS_MS);
  if (file === 'taken') return false;
  held.push(file);
  return true;
}
/**
 * Does the work while no other program does any on this path, and lets go after it. The database gets no time of its own
 * to wait, for the whole program would stand still. A folder that is not there fails, and is not called taken.
 */
export async function alone<T>(path: string, work: () => Promise<T>, rest: () => Promise<void> = restABit): Promise<T | 'taken'> {
  await stat(dirname(path));
  for (let tries = 0; tries < TRIES; tries += 1) {
    const hold = await lockOn(`${path}.lock`, 0);
    if (hold !== 'taken') {
      try { return await work(); } finally { hold.close(); }
    }
    await rest();
  }
  return 'taken';
}
/** Whether a program holds the file now. It is only read, so an account that may not write there can ask too. */
export async function isHeldFile(path: string): Promise<boolean> {
  if (await orNothing(stat(path)) === null) return false;
  const file = new DatabaseSync(path, { readOnly: true });
  try { file.exec('SELECT count(*) FROM sqlite_schema'); return false; } catch (error) {
    if ((error as { errcode?: unknown }).errcode === TAKEN) return true;
    throw error;
  } finally { file.close(); }
}
