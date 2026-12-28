#!/usr/bin/env -S node --disable-warning=ExperimentalWarning
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { text } from 'node:stream/consumers';
import { command } from '../apps/command.ts';
import { goesBack, type Wish } from '../apps/copier.ts';
import { deskAt } from '../asking/adapters/desk/https.ts';
import { t3Threads } from '../asking/adapters/threads/t3.ts';
import { callKeyIn } from '../calls/adapters/push/key.ts';
import { foldersOnDisk } from '../copies/adapters/folders/disk.ts';
import { run } from '../careful/programs.ts';
import { typed } from '../doors/command.ts';
import { pageFolders } from '../print/adapters/page-files/folders.ts';
import { REPLY_MOST } from '../questions/forms/wire.ts';
import { randomChance } from '../shared/adapters/chance/random.ts';
import { systemClock } from '../shared/adapters/clock/system.ts';
import { keyFile } from '../shared/adapters/computer-key/file.ts';
import { folderStore } from '../shared/adapters/file-store/folder.ts';
import { fileJournal } from '../shared/adapters/journal/file.ts';

const FAULT = 70;
/** So long one call may take, with a piece of a file in it. */
const DESK = { limitMs: 30_000, largest: REPLY_MOST };
/** So long T3 may take with one message. The carrier waits longer before it writes the same one again. */
const T3 = { limitMs: 60_000, largest: 50_000_000 };
const home = homedir();
const atHome = (path: string) => path.startsWith('~/') ? join(home, path.slice(2)) : path;

const own = join(home, '.config', 'front-desk');
/** A path as somebody types it: from the folder where they stand, or from their home. */
const anywhere = folderStore('');
const whole = (path: string) => resolve(atHome(path));
const root = join(import.meta.dirname, '..', '..');

/** What this computer has of its own beside its journals. */
const way = { clock: systemClock(), settings: folderStore(own), keyIn: (file: string) => keyFile(atHome(file)), deskAt: deskAt(DESK) };
async function goBack(wish: Wish) {
  const installed = await pageFolders(root).read();
  if (installed === 'could not ask') throw new Error(`nobody can read which version lies in ${root}`);
  return goesBack({ ...way, version: installed.version, foldersAt: (path) => foldersOnDisk(whole(path)), makesCallKey: async (secrets) => typeof await callKeyIn(secrets, { makes: true }) !== 'string' })(wish);
}

try {
  const here = command({
    ...way, chance: randomChance(), asked: fileJournal(join(own, 'asked.jsonl')), worded: fileJournal(join(own, 'worded.jsonl')), brought: fileJournal(join(own, 'brought.jsonl')), notTheirs: fileJournal(join(own, 'not-theirs.jsonl')), keys: fileJournal(join(own, 'keys.jsonl')),
    given: { bytes: (path) => anywhere.bytes(whole(path)), put: (path, what) => anywhere.put(whole(path), what) },
    folderAt: folderStore, foldersAt: (path) => foldersOnDisk(atHome(path)), threads: t3Threads(join(home, '.t3', 'userdata'), (words, handed) => run('t3', words, T3, handed)),
  }, { thread: process.env['T3CODE_THREAD_ID'] ?? null });
  const beside = { heard: () => text(process.stdin), goesBack: goBack, async file(path: string) { const came = await anywhere.get(whole(path)); return typeof came === 'string' ? null : came.text; } };
  const { code, says } = await typed(here, beside)(process.argv.slice(2));
  if (says) (code > 1 ? process.stderr : process.stdout).write(`${says}\n`);
  process.exitCode = code;
} catch (error) {
  process.stderr.write(`front-desk: ${(error as Error).stack}\nThis is a fault of the program. Nobody knows how far it came.\n`);
  process.exitCode = FAULT;
}
