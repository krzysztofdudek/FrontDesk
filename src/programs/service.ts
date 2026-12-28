#!/usr/bin/env -S node --disable-warning=ExperimentalWarning
// Desk and carrier in one: the desk of this folder, and the letters and the comparison for the computer on which it runs.
//   service.ts <folder of the desk>     with desk.json in that folder
//   service.ts                          the carrier alone, on every other computer where agents work
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { carrier, letters } from '../apps/carrier.ts';
import { copier } from '../apps/copier.ts';
import { desk, isBarred, misfit, tellDesk } from '../apps/desk.ts';
import { pageFrom } from '../apps/page.ts';
import { deskAt } from '../asking/adapters/desk/https.ts';
import { t3Threads } from '../asking/adapters/threads/t3.ts';
import { COMPUTER, readComputer } from '../asking/forms/computer.ts';
import { callKeyIn } from '../calls/adapters/push/key.ts';
import { pushServices } from '../calls/adapters/push/services.ts';
import { run } from '../careful/programs.ts';
import { COPIES } from '../copies/forms/copies.ts';
import { foldersOnDisk } from '../copies/adapters/folders/disk.ts';
import { engineRoomBy } from '../computers/adapters/engine-room/command.ts';
import { openDoors, type Behind } from '../doors/http.ts';
import { written } from '../doors/letters.ts';
import { log } from '../doors/service.ts';
import { BESIDE, besideOf, type Beside } from '../people/forms/beside.ts';
import { DESK, lineIn, opensWith, readDesk, standsAlone, type DeskSettings } from '../people/forms/desk.ts';
import { pageFolders } from '../print/adapters/page-files/folders.ts';
import { askPage } from '../print/adapters/served-page/phone.ts';
import { REPLY_MOST } from '../questions/forms/wire.ts';
import { randomChance } from '../shared/adapters/chance/random.ts';
import { systemClock } from '../shared/adapters/clock/system.ts';
import { keyFile } from '../shared/adapters/computer-key/file.ts';
import { folderStore } from '../shared/adapters/file-store/folder.ts';
import { fileJournal } from '../shared/adapters/journal/file.ts';
import { common } from '../words/sentences/common.js';
import { news, trouble } from '../words/sentences/home.js';

const [FAULT, NOT_STARTED] = [70, 1];
const MINUTE_MS = 60_000;
const [TO_THE_DESK, TO_ENGINE_ROOM, TO_T3, TO_A_PHONE] = [{ limitMs: 30_000, largest: REPLY_MOST }, { limitMs: 15_000, largest: 5_000_000 }, { limitMs: 60_000, largest: 50_000_000 }, { limitMs: 10_000, largest: 100_000 }];
/** So much of one file of the page is read. How long it may take is said by whoever looks. */
const PAGE_FILE_MOST = 5_000_000;
const root = join(import.meta.dirname, '..', '..');
const home = homedir();
const own = join(home, '.config', 'front-desk');
const atHome = (path: string) => path.startsWith('~/') ? join(home, path.slice(2)) : path;
const [clock, chance] = [systemClock(), randomChance()];
const says = (text: string) => { process.stdout.write(`${clock.now()} ${text}\n`); };
const failed = (error: unknown) => { process.stderr.write(`${clock.now()} ${error instanceof Error ? error.stack : error}\n`); };
/** Says why nothing begins, and ends with a number that tells whoever started it. */
function stops(why: string): never { process.stderr.write(`${clock.now()} ${why}\n`); process.exit(NOT_STARTED); }

async function settingsIn(folder: string): Promise<{ settings: DeskSettings; text: string }> {
  const file = join(folder, DESK);
  const came = await folderStore(folder).get(DESK);
  if (came === 'nothing there') return stops(log.noDesk(file));
  if (came === 'could not ask') return stops(log.closedFile(file));
  const read = readDesk(came.text);
  return read.ok ? { settings: read.value, text: came.text } : stops(log.badDesk(file, read));
}
/** What `front-desk status` on this computer has to know of its desk. */
async function tells(beside: Beside | null, address: string | null): Promise<void> {
  const store = folderStore(own);
  const lies = await store.get(COMPUTER);
  const read = typeof lies === 'string' ? null : readComputer(lies.text);
  const came = await tellDesk(store, beside, { address, asks: read?.ok && read.value.server ? [read.value.server.address, ...read.value.pages] : null });
  if (beside !== null && came !== 'told') says(log.noBeside(join(own, BESIDE)));
}
async function opensDesk(folder: string): Promise<DeskSettings> {
  const { settings, text } = await settingsIn(folder);
  const { name, address, network, port, engineRoom } = settings;
  const store = folderStore(folder);
  const hold = await store.hold('desk');
  if (hold !== 'held') stops(hold === 'could not ask' ? log.noHold(folder) : log.otherService(folder));
  const journal = (what: string) => fileJournal(join(folder, `${what}.jsonl`));
  const journals = { people: journal('people'), questions: journal('questions'), answers: journal('answers'), talk: journal('talk') };
  const opens = opensWith(settings);
  const wrong = await misfit(journals.people, opens);
  const told = wrong && log.misfit(join(folder, DESK), lineIn(text, wrong.path), wrong);
  if (told && isBarred(wrong)) return stops(told);
  /** Nothing is written before the port is this service's own, so a start that fails leaves no desk behind. */
  const stands = Promise.withResolvers<Behind>();
  const doors = await openDoors(port, stands.promise, failed, { isAlone: standsAlone(settings) }).catch((error) => error.code === 'EADDRINUSE' ? stops(log.portTaken(port)) : Promise.reject(error));
  const isNew = (await Promise.all(Object.values(journals).map((one) => one.lines()))).every((one) => one === 'nothing there');
  const key = await callKeyIn(folderStore(join(folder, 'secrets')), { makes: isNew });
  if (key === 'none') return stops(log.isCopy(folder));
  if (key === 'could not ask') return stops(log.noCallKey(folder));
  const itself = await folderStore(own).get(COMPUTER);
  const computer = typeof itself === 'string' ? null : readComputer(itself.text);
  const running = desk({ clock, chance, ...journals, files: folderStore(join(folder, 'files')), calls: store }, {
    engineRoom: engineRoom && engineRoomBy(engineRoom, TO_ENGINE_ROOM), failed, noTalk: (why) => { says(log.noTalk(join(folder, 'talk.jsonl'), why)); }, room: (is) => { says(log.ROOM[is]); }, called: (is) => { says(log.CALLED[is]); },
    copies: { says: { ...common, ...trouble }, here: computer?.ok ? computer.value.name : null },
    calls: { push: pushServices({ key, page: address, clock, chance, limits: TO_A_PHONE }), key: key.public, says: { ...common, ...news, ...trouble } },
  }, opens);
  const page = await pageFrom(pageFolders(root), network);
  await running.start();
  stands.resolve({ desk: running, page });
  ends.push(doors.close);
  says(log.isOpen(name, address, doors.port));
  if (told) says(told);
  for (const name of settings.passedOver) says(log.passedOver(join(folder, DESK), lineIn(text, [name]), name));
  await tells(besideOf(folder, text, wrong), address);
  return settings;
}

/** Fetches the copies of the desk into the folder that `computer.json` names. */
async function fetches(way: Omit<Parameters<typeof copier>[0], 'foldersAt' | 'version'>, file: string): Promise<ReturnType<typeof copier> | null> {
  const installed = await pageFolders(root).read();
  if (installed === 'could not ask') { says(log.noVersion); return null; }
  const keeps = copier({ ...way, version: installed.version, foldersAt: (path) => foldersOnDisk(atHome(path)) });
  const begun = await keeps.start();
  if (!begun.ok) says(log.noCopier(file));
  return begun.ok ? keeps : null;
}

/** Brings the letters of the threads on this computer, and compares the page. A desk goes on without it. */
async function carries(beside: DeskSettings | null): Promise<boolean> {
  const [settings, file] = [folderStore(own), join(own, COMPUTER)];
  const came = await settings.get(COMPUTER);
  if (came === 'could not ask') { says(log.badFile(file, null)); return false; }
  const read = came === 'nothing there' ? null : readComputer(came.text);
  if (read?.ok === false) { says(log.badFile(file, read.field)); return false; }
  if (!read?.value.server) { says(log.noFile(file)); return false; }
  const { name, network, pages, copies, desk: called } = read.value;
  const way = { clock, settings, keyIn: (path: string) => keyFile(atHome(path)), deskAt: deskAt(TO_THE_DESK) };
  const brings = letters({
    ...way, chance, asked: fileJournal(join(own, 'asked.jsonl')), worded: fileJournal(join(own, 'worded.jsonl')), brought: fileJournal(join(own, 'brought.jsonl')), notTheirs: fileJournal(join(own, 'not-theirs.jsonl')), keys: fileJournal(join(own, 'keys.jsonl')), says: written,
    threads: t3Threads(join(home, '.t3', 'userdata'), (words, handed) => run('t3', words, TO_T3, handed)),
  });
  const compares = network === null || pages.length === 0 ? null : carrier(
    { clock, chance, pageFiles: pageFolders(root), servedPage: askPage(PAGE_FILE_MOST), journal: fileJournal(join(own, 'prints.jsonl')), doubts: settings },
    { network, pages, desk: beside && { computers: beside.computers.map((one) => one.name).filter((one) => one !== name) } },
  );
  await brings.start();
  await compares?.start();
  /** A copy beside the desk itself would be lost with it. */
  const keeps = beside === null && copies !== null ? await fetches(way, join(own, COPIES)) : null;
  let [last, lastCopy] = ['', ''];
  /** What stands in the way comes into the log once, when it begins and when it ends. */
  const looks = async () => {
    const page = compares?.status();
    const now = [log.letters(brings.status().trouble), ...page ? [log.compares(page.compares, page.trouble, page.pages.map(({ again }) => again).find((one) => one !== null))] : []].join(' ');
    if (now !== last) says(last = now);
    const copy = keeps?.status();
    const said = copy && copies !== null ? log.copies({ ...copy, about: copy.about ?? null, folder: copies, desk: called, computer: name }) : '';
    if (said !== lastCopy) says(lastCopy = said);
    clock.after(MINUTE_MS, looks);
  };
  clock.after(MINUTE_MS / 6, looks);
  return true;
}

const ends: (() => Promise<void>)[] = [];
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, async () => { await Promise.all(ends.map((one) => one())); says(log.ended); process.exit(0); });
try {
  const folder = process.argv[2];
  const beside = folder === undefined ? null : await opensDesk(resolve(folder));
  if (beside === null) await tells(null, null);
  if (!await carries(beside) && beside === null) process.exit(NOT_STARTED);
} catch (error) {
  failed(error);
  process.exit(FAULT);
}
