import { letters } from '../src/apps/carrier.ts';
import { command } from '../src/apps/command.ts';
import { tellDesk } from '../src/apps/desk.ts';
import { typed, type Reply } from '../src/doors/command.ts';
import { written } from '../src/doors/letters.ts';
import { invented as deskLine } from './ports/asking/desk.ts';
import { invented as threadsOf, type InventedTurn } from './ports/asking/threads.ts';
import { invented as chance } from './ports/shared/chance.ts';
import { invented as clock } from './ports/shared/clock.ts';
import { invented as computerKey } from './ports/shared/computer-key.ts';
import { invented as fileStore } from './ports/shared/file-store.ts';
import { invented as journal } from './ports/shared/journal.ts';
import type { Clock } from '../src/shared/ports/clock.ts';
import type { HeldClock } from './ports/shared/clock.ts';
import { makeDeskOfQuestions, type InventedDesk } from './things/desk-of-questions.ts';
import { makeDisk } from './things/disk.ts';
import { makeThreads } from './things/threads.ts';

export { chance };
type DropFirst<All extends readonly unknown[]> = All extends readonly [unknown, ...infer Rest] ? Rest : never;
/** What a version runs on a computer where agents work. */
export type Program = { command: typeof command; typed: typeof typed; letters: typeof letters; written: typeof written };
export const THIS: Program = { command, typed, letters, written };
const FOLDER = '~/.config/front-desk';
const DOUBTS = `${FOLDER}/doubts.json`;
/** More often than what it wrote stops counting. */
const LOOKS_MS = 10 * 60_000;
/** What whoever sets a computer up writes there. */
export const SET_UP = {
  form: 1, server: { address: 'https://desk.example.com', key_file: `${FOLDER}/key` },
  name: 'Studio', network: 'hanna.example', pages: ['https://desk.example.com', 'https://desk.example.com:8443'], desk: 'attic', area: 'Home', lasting: ' • Lead',
};

/** The turn of a lead that a finished job started, and that ends with a question. */
export const A_TURN: InventedTurn = { title: 'Returns portal • Lead', isOwn: true, said: [{ by: 'program', text: 'The tests are green.' }], around: [], earlier: [], last: 'All is in. Shall I send it out?' };

/** A computer where agents work, with nothing real on it: its disk, its key, and the command as it ships. */
export function agentsComputer({ called = 'Studio', settings = SET_UP as unknown, hasKey = true, thread = '11111111-1111-4111-8111-111111111111' as string | null, turn = {} as Partial<InventedTurn> | null, desk: behind = undefined as { ask: InventedDesk['takes']; clock: HeldClock } | undefined }: { /** Its name, by which its key is found. */ called?: string; /** `null` leaves the file out, and a text is written as it stands. */ settings?: unknown; hasKey?: boolean; /** The name that T3 gives the thread, or null outside T3. */ thread?: string | null; /** What is different in its turn, or null when nobody can read the threads. */ turn?: Partial<InventedTurn> | null; /** The house whose desk this computer asks. Then both have one clock. */ desk?: { ask: InventedDesk['takes']; clock: HeldClock } | undefined } = {}) {
  const [disk, own, theirs] = [makeDisk(), behind?.clock ?? clock(), behind?.clock ?? clock()];
  const desk = makeDeskOfQuestions(theirs.now, behind?.ask);
  /** The desk of an invented house stands where this computer looks for it. */
  const place = behind ? (settings as { server?: { address?: string } } | null)?.server?.address ?? SET_UP.server.address : SET_UP.server.address;
  const open = new Set<string>();
  const keyIn = (file: string) => computerKey(disk, file, { word: called, open });
  const writes = (said: unknown) => { disk.files.set(`${FOLDER}/computer.json`, typeof said === 'string' ? said : JSON.stringify(said)); };
  if (settings !== null) writes(settings);
  if (hasKey) disk.files.set(SET_UP.server.key_file, `the computer ${called}`);
  /** Its carrier compares the page and finds it right, until a test writes something else there, or takes the file away. Without a network in its settings no carrier can. */
  let seen: string | undefined;
  const looks = () => {
    own.after(LOOKS_MS, async () => { looks(); });
    const { network, pages = [] } = ((): { network?: string; pages?: string[] } => { try { return JSON.parse(disk.files.get(`${FOLDER}/computer.json`) ?? '{}') ?? {}; } catch { return {}; } })();
    if (disk.files.get(DOUBTS) !== seen || disk.isCut() || !network || !Array.isArray(pages)) return;
    seen = JSON.stringify({ form: 1, pages: pages.map((page) => ({ page, checked: own.now(), differed: [] })) });
    disk.files.set(DOUBTS, seen);
  };
  looks();
  const running = makeThreads();
  if (turn !== null && thread !== null) running.opens({ id: thread, title: turn.title ?? A_TURN.title });
  const threads = threadsOf(turn === null ? null : new Map([[thread ?? '', { ...A_TURN, ...turn }]]), running);
  let event = '';
  let starts = 0;
  /** Where somebody stands who types. */
  const work = fileStore(disk, '~/work');
  const ports = {
    chance: chance(3), asked: journal(disk, `${FOLDER}/asked.jsonl`), worded: journal(disk, `${FOLDER}/worded.jsonl`), brought: journal(disk, `${FOLDER}/brought.jsonl`), notTheirs: journal(disk, `${FOLDER}/not-theirs.jsonl`), keys: journal(disk, `${FOLDER}/keys.jsonl`),
    clock: own, settings: fileStore(disk, FOLDER), folderAt: (path: string) => fileStore(disk, path), keyIn, deskAt: deskLine(new Map([[place, desk]])), threads,
  };
  let program = THIS;
  const types = (words: readonly string[]) => program.typed(program.command({ ...ports, given: work }, { thread }), { heard: async () => event, async file(path) { const came = await work.get(path); return typeof came === 'string' ? null : came.text; } })(words);
  return {
    disk, open, writes, keyIn, desk,
    /** The program that runs the agents here. */
    threads: running,
    /** From now on this program is typed here, and from its next start on it carries the letters. */
    runs(other = THIS) { program = other; },
    /** One service of this computer begins, with a desk or without one, and says so to whoever types here. */
    begins: (...[beside, where]: DropFirst<Parameters<typeof tellDesk>>) => tellDesk(fileStore(disk, FOLDER, {}), beside, where),
    /** Starts the carrier, also after it was cut. What an earlier one had waiting is gone with it. */
    async carries() {
      const mine = starts += 1;
      if (disk.isCut()) disk.mend();
      const time: Clock = { ...own, after: (ms, what) => own.after(ms, async () => { if (mine === starts) await disk.orCut(what()); }) };
      const one = program.letters({ ...ports, clock: time, says: program.written });
      return { ...one, begun: await one.start() };
    },
    /** The clock of this computer, and that of its desk. */
    clock: own, deskClock: theirs,
    /** Somebody types this line, each word by itself. */
    types: (...words: string[]): Promise<Reply> => types(words),
    /** Somebody writes this file where they stand, and hands it in, or hands the text in by itself with "-". */
    lays(path: string, what: unknown) { event = typeof what === 'string' ? what : JSON.stringify(what); disk.files.set(`~/work/${path}`, event); },
    /** Somebody types this line and hands the text in by itself. */
    says(text: string, ...words: string[]): Promise<Reply> { event = text; return types(words); },
    /** The plugin asks at this moment, with what the program that runs the agent hands it. */
    hook(moment: string, host: string, said: unknown = '') { event = typeof said === 'string' ? said : JSON.stringify(said); return types(['hook', moment, host]); },
  };
}
