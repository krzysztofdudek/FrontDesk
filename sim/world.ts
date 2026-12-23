import { carrier, type Settings } from '../src/apps/carrier.ts';
import type { Compared } from '../src/print/domain/doubt.ts';
import type { Installation } from '../src/print/domain/page.ts';
import type { Clock } from '../src/shared/ports/clock.ts';
import { invented as pageFiles } from './ports/print/page-files.ts';
import { invented as servedPage } from './ports/print/served-page.ts';
import { invented as chance } from './ports/shared/chance.ts';
import { invented as clock, type HeldClock } from './ports/shared/clock.ts';
import { invented as fileStore } from './ports/shared/file-store.ts';
import { invented as journal } from './ports/shared/journal.ts';
import { makeDesk, type Desk } from './things/desk.ts';
import { makeDisk, type Disk } from './things/disk.ts';
import { installationOf } from './things/installation.ts';

export type Description = {
  name: string;
  /** The whole address of the page, and the private network it lies in. */
  page: string;
  network: string;
  version: string;
  /** The computer that serves the page, and the others where a lead works. */
  desk: string;
  others: readonly string[];
};

export type Computer = {
  name: string;
  clock: HeldClock;
  disk: Disk;
  settings: Settings;
  installation: Installation | null;
  app: ReturnType<typeof carrier>;
  /** Starts the program here, also after a stop or a cut. Says what it answered, or that it was cut meanwhile. */
  start(): Promise<Awaited<ReturnType<ReturnType<typeof carrier>['start']>> | 'cut'>;
  /** The same computer after it was off. */
  reboot(): ReturnType<Computer['start']>;
  /** Somebody starts the program a second time beside the one that runs, with this folder of its own. Says what it answered. */
  another(folder?: string): ReturnType<Computer['app']['start']>;
  /** Somebody brings a version here; the program starts with it. */
  install(installation: Installation): Promise<unknown>;
  /** The file for Minions as it lies there, or nothing. */
  doubts(): readonly Compared[] | null;
};

export type World = {
  description: Description;
  desk: Desk;
  /** What answers at each address. */
  pages: Map<string, Desk>;
  computers: Readonly<Record<string, Computer>>;
  pass(ms: number): Promise<void>;
};

export const DOUBTS = 'minions/doubts.json';
const OWN = 'front-desk';
export const PRINTS = `${OWN}/prints.jsonl`;

/** What must hold after every move: the file for Minions is there as a whole or not at all, and says only what it may. */
function whole(computer: Computer) {
  for (const { checked, differed } of computer.doubts() ?? []) {
    for (const moment of [checked, ...differed.flatMap(({ since, until }) => [since, until])]) if (moment !== null && new Date(moment).toISOString() !== moment) throw new Error(`${computer.name} wrote the moment ${moment}`);
    for (const { since, until } of differed) if (until !== null && until < since) throw new Error(`${computer.name} wrote a doubt that ends before it begins`);
  }
}

export async function openWorld(description: Description, { seed = 1, start = '2031-03-10T09:00:00.000Z' } = {}): Promise<World> {
  const { page, network, version } = description;
  const desk = makeDesk(installationOf(version), network);
  const pages = new Map([[page, desk]]);
  const made = [description.desk, ...description.others].map((name, index): Computer => {
    const [disk, own] = [makeDisk(), clock(start)];
    /** What was running when the computer was cut never ends, so nobody waits for it. */
    const orCut = <T>(work: Promise<T>) => Promise.race([work, disk.cut()]);
    const running: Clock = { now: own.now, passed: own.passed, after: (ms, what) => own.after(ms, async () => { await orCut(what()); }) };
    const make = (folder = OWN) => carrier({
      clock: running, chance: chance(seed + index), pageFiles: pageFiles(() => computer.installation), servedPage: servedPage(pages, { takes: own.held }),
      journal: journal(disk, `${folder}/prints.jsonl`), doubts: fileStore(disk, 'minions'),
    }, computer.settings);
    const computer: Computer = {
      name, disk, clock: own,
      settings: { network, pages: [page], desk: name === description.desk ? { computers: description.others } : null },
      installation: desk.installation,
      app: undefined as unknown as Computer['app'],
      start() { own.forget(); disk.held.clear(); if (disk.isCut()) disk.mend(); computer.app = make(); return orCut(computer.app.start()); },
      reboot() { own.reboot(); return computer.start(); },
      another: (folder) => make(folder).start(),
      install(installation) { computer.installation = installation; return computer.start(); },
      doubts() { const text = disk.files.get(DOUBTS); return text === undefined ? null : JSON.parse(text).pages; },
    };
    return computer;
  });
  for (const computer of made) await computer.start();
  return {
    description, desk, pages, computers: Object.fromEntries(made.map((one) => [one.name, one])),
    async pass(ms) { for (const computer of made) { await computer.clock.pass(ms); whole(computer); } },
  };
}
