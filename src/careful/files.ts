import { appendFile, mkdir, readFile, rename, rm, stat, truncate, writeFile } from 'node:fs/promises';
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
const folderOf = (path: string) => mkdir(dirname(path), { recursive: true, mode: FOR_ONE_ACCOUNT.folder });

/** The line is on the disk before this answers. Without room nothing of it stays, or the next line would be glued to it. */
export async function addLine(path: string, line: string): Promise<'written' | 'no room'> {
  await folderOf(path);
  const before = (await orNothing(stat(path)))?.size ?? null;
  try {
    await appendFile(path, `${line}\n`, { flush: true, mode: FOR_ONE_ACCOUNT.file });
    return 'written';
  } catch (error) {
    const answer = noRoom(error);
    if (before === null) await rm(path, { force: true });
    else await truncate(path, before);
    return answer;
  }
}

export const textOf = (path: string): Promise<string | null> => orNothing(readFile(path, 'utf8'));

/** All whole lines, or null without a file. What stands after the last of them was cut while it was written. Reading changes nothing, for another program may be writing. */
export async function linesOf(path: string): Promise<readonly string[] | null> {
  const text = await textOf(path);
  return text === null ? null : text.split('\n').slice(0, -1);
}
/** What was cut while it was written moves to a file beside, or the next line would be glued to it. */
export async function setHalfAside(path: string): Promise<void> {
  const text = await textOf(path) ?? '';
  const end = text.lastIndexOf('\n') + 1;
  if (end === text.length) return;
  await addLine(`${path}.half`, text.slice(end));
  await truncate(path, Buffer.byteLength(text.slice(0, end)));
}

/** Written beside and renamed in one move, so whoever reads finds the whole file before or the whole new one. */
export async function replaceFile(path: string, text: string): Promise<'written' | 'no room'> {
  const beside = `${path}.new`;
  await folderOf(path);
  try {
    await writeFile(beside, text, { flush: true, mode: FOR_ONE_ACCOUNT.file });
    await rename(beside, path);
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

/**
 * Whether this program is now the only one that holds the file. The database that comes with Node asks the system for the
 * hold, and the system ends it with the program. A number written into a file would outlive it.
 */
export async function holdFile(path: string): Promise<boolean> {
  await folderOf(path);
  await appendFile(path, '', { mode: FOR_ONE_ACCOUNT.file });
  const file = new DatabaseSync(path);
  try {
    file.exec('PRAGMA journal_mode = MEMORY; BEGIN EXCLUSIVE');
    held.push(file);
    return true;
  } catch (error) {
    file.close();
    if ((error as { errcode?: unknown }).errcode === TAKEN) return false;
    throw error;
  }
}
