import { pageFrom } from '../src/apps/page.ts';
import type { Desk } from '../src/apps/desk.ts';
import { openDoors } from '../src/doors/http.ts';
import type { OpenHouse } from './house.ts';
import { invented as pageFiles } from './ports/print/page-files.ts';

export type Installed = NonNullable<ReturnType<Parameters<typeof pageFiles>[0]>>;
type Opens = {
  /** The files of the page, as they lie in this repository. */
  installed: Installed;
  /** The network whose pages may talk to each other. */
  network: string;
  /** Without a number the computer chooses one. */
  port?: number;
  /** The browser comes to the doors itself, at `localhost`. */
  isAlone?: boolean;
  make(port: number): Promise<OpenHouse>;
  failed(error: unknown): void;
};

/** Hanna's house behind the real doors of this computer, for a real browser. */
export async function openForBrowser({ installed, network, port = 0, isAlone = false, make, failed }: Opens) {
  const page = await pageFrom(pageFiles(() => installed), network);
  let house: OpenHouse | null = null;
  /** A desk that was started anew is another one, and the doors stay. */
  const desk = new Proxy({} as Desk, { get: (_none, name) => (...asked: unknown[]) => (house!.own.desk[name as keyof Desk] as (...all: unknown[]) => unknown)(...asked) });
  const doors = await openDoors(port, { page, desk }, failed, { isAlone });
  house = await make(doors.port);
  return { house, port: doors.port, close: () => doors.close() };
}
