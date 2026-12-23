import { pageOf, type Installation, type Served } from '../../src/print/domain/page.ts';

/** The computer that serves the page. What it serves can be changed behind its back, address by address, in `page`. */
export type Desk = {
  installation: Installation;
  network: string;
  silent: boolean;
  /** Here alone nobody answers. */
  silentAt: Set<string>;
  /** How long an answer takes. */
  slow(address: string): number;
  page: Map<string, Served>;
  /** How often it was asked. */
  asked: string[];
  /** Reads its files, as a start does. */
  start(): void;
  /** Something happens just before the answer with this number, counted from now. */
  before(answer: number, what: () => void): void;
  answer(address: string): Served | null;
};

export function makeDesk(installation: Installation, network: string): Desk {
  const awaited = new Map<number, () => void>();
  const desk: Desk = {
    installation,
    network,
    silent: false,
    silentAt: new Set(),
    slow: () => 0,
    page: new Map(),
    asked: [],
    start() { desk.page = new Map(pageOf(desk.installation, desk.network)); },
    before(answer, what) { awaited.set(desk.asked.length + answer, what); },
    answer(address) {
      desk.asked.push(address);
      awaited.get(desk.asked.length)?.();
      if (desk.silent || desk.silentAt.has(address)) return null;
      return desk.page.get(address) ?? { status: 404, headers: [['content-type', 'text/plain; charset=utf-8']], bytes: new TextEncoder().encode('nothing here'), whole: true };
    },
  };
  desk.start();
  return desk;
}
