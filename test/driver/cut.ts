import { syncBuiltinESMExports } from 'node:module';
import files from 'node:fs/promises';

type Changing = 'appendFile' | 'writeFile' | 'rename' | 'truncate' | 'rm';
const CHANGING: readonly Changing[] = ['appendFile', 'writeFile', 'rename', 'truncate', 'rm'];

/**
 * Runs something while the disk of this computer is cut, or full, at the change with this number. A text that was being
 * written is there by half. After a cut every later change fails too, as if the program were gone. `code` is what
 * the system says then. Says how many changes were asked for.
 */
export async function hurt(at: number, how: 'cut' | 'full', run: () => Promise<unknown>, code = how === 'full' ? 'ENOSPC' : 'EIO'): Promise<number> {
  const real = { ...files };
  let asked = 0;
  for (const name of CHANGING) {
    (files as Record<string, unknown>)[name] = async (path: string, what: string, more: unknown) => {
      asked += 1;
      /** A full disk still takes things away. */
      if (asked < at || (how === 'full' && name === 'rm') || (how === 'full' && (asked > at || name === 'rename' || name === 'truncate'))) return (real[name] as (...all: unknown[]) => Promise<void>)(path, what, more);
      if (asked === at && (name === 'appendFile' || name === 'writeFile')) await real[name](path, what.slice(0, what.length / 2));
      throw Object.assign(new Error(how), { code });
    };
  }
  syncBuiltinESMExports();
  try { await run(); } finally {
    Object.assign(files, real);
    syncBuiltinESMExports();
  }
  return asked;
}

/** Runs something and says for each text it wrote whether it waited until the disk had it. */
export async function waitedForDisk(run: () => Promise<unknown>): Promise<readonly boolean[]> {
  const real = { ...files };
  const waited: boolean[] = [];
  for (const name of ['appendFile', 'writeFile'] as const) {
    (files as Record<string, unknown>)[name] = async (path: string, text: string, more: { flush?: boolean }) => { waited.push(more.flush === true); return real[name](path, text, more); };
  }
  syncBuiltinESMExports();
  try { await run(); } finally {
    Object.assign(files, real);
    syncBuiltinESMExports();
  }
  return waited;
}

/** Runs something and gives the folders whose names it waited to have on the disk. Without that a power failure takes a new file away, although every byte of it was written. */
export async function keptNames(run: () => Promise<unknown>): Promise<readonly string[]> {
  const { open } = files;
  const kept: string[] = [];
  files.open = async (path, ...more) => {
    const file = await open(path, ...more);
    const sync = file.sync.bind(file);
    file.sync = async () => { await sync(); kept.push(String(path)); };
    return file;
  };
  syncBuiltinESMExports();
  try { await run(); } finally {
    files.open = open;
    syncBuiltinESMExports();
  }
  return kept;
}
