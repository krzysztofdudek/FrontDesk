import { agentsComputer } from '../command.ts';
import type { OpenHouse } from '../house.ts';
import { answers, GONE_OUT, SOON, studioIn } from '../studio.ts';
import type { Disk } from '../things/disk.ts';
import { HOUR, LOOKS, ROOT } from './copied.ts';
import { COORDINATOR, twoAreas } from './two-areas.ts';

export { ROOT };
/** Where the new desk goes. */
export const DESK = '~/desk';
const DAY = 24 * HOUR;

/**
 * Attic dies, and a new computer takes its place, with the copies that `disk` holds in `root`. Nothing of Front Desk was ever set up on it. `called`: the word in its key, another one for each such computer.
 * `title`: that of the thread in which somebody types there, or null outside every thread. `types` is what somebody types there, `starts` lets the desk that lies there run at the address of the page, and `oldRuns` the one of the dead computer, as its disk was when it died.
 */
export function newAttic(at: OpenHouse, { disk, root, title = null }: { disk: Disk; root: string; title?: string | null }, called = 'the new Attic') {
  at.own.silent = true;
  const one = agentsComputer({ called, settings: null, hasKey: false, ...title === null ? { thread: null } : { turn: { title } }, folders: ['~', root], desk: { ask: at.own.ask, clock: at.clock, page: at.own.page, isOff: () => at.own.silent } });
  for (const [path, text] of disk.files) if (path.startsWith(`${root}/`)) one.disk.files.set(path, text);
  const runs = async (other?: { disk: Disk; folder: string }) => { at.own.standsOn(other); at.own.silent = false; await at.own.start(); };
  return {
    ...one,
    goesBack: (...more: string[]) => one.types('go-back', root, DESK, '--name', 'Attic', ...more),
    /** What lies in the folder of the new desk, or in the one that is still on its way. */
    lies: (folder = DESK) => [...one.disk.files.keys()].filter((path) => path.startsWith(`${folder}/`)).toSorted(),
    linesOf: (what: string) => (one.disk.files.get(`${DESK}/${what}.jsonl`) ?? '').split('\n').slice(0, -1).map((line) => JSON.parse(line) as Record<string, any>),
    starts: () => runs({ disk: one.disk, folder: DESK }),
    oldRuns: () => runs(),
  };
}

/**
 * The desk of two areas with its real computers. Studio, of the area Home, keeps the copies, Attic is of the same area and runs the desk, and Mill, of Halden, may carry out the consents of Home. `first`: the computers that may print the digits for a first key.
 */
export async function copiedHouse({ first = ['Attic'] }: { first?: readonly string[] } = {}) {
  const { at } = await twoAreas({ copies: ['Studio'], answers: ['Studio'], 'first-keys': first }, undefined, undefined, [{ computer: 'Mill', area: 'Home' }]);
  await at.own.writeSettings('Studio');
  const [studio, attic] = [await studioIn(at, { wants: { copies: ROOT }, folders: [ROOT] }), await studioIn(at, { called: 'Attic', wants: { coordinator: COORDINATOR.title } })];
  const mill = await studioIn(at, { called: 'Mill', area: 'Halden' });
  const page = await at.browser('Hanna Wilk');
  return {
    at, studio, attic, mill, page, disk: studio.studio.disk,
    /** Hanna answers, and the ten seconds go by. */
    async answers(item: string, button: string, words: string | null = null) { await answers(at, page, item, button, words); await at.pass(GONE_OUT); },
    /** Studio makes the copy of the next day. */
    async copies() {
      at.clock.set(new Date(Date.parse(at.clock.now()) + DAY).toISOString());
      await at.pass(LOOKS);
      const notes = JSON.parse(studio.studio.disk.files.get('~/.config/front-desk/copies.json') ?? '{}') as { why: string | null; held: string };
      if (notes.why !== null) throw new Error(`there is no copy: ${notes.why}`);
      return notes.held;
    },
    dies: (called?: string, title?: string) => newAttic(at, { disk: studio.studio.disk, root: ROOT, ...title === undefined ? {} : { title } }, called),
    /** Every carrier has come, and has written what it had to. */
    soon: () => at.pass(3 * SOON),
  };
}
export type CopiedHouse = Awaited<ReturnType<typeof copiedHouse>>;
