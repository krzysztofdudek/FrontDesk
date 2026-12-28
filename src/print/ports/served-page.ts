import type { Served } from '../domain/page.ts';

/** The page as a phone gets it. `page` is its whole address, `address` begins with a slash. An answer that is not there to its end after `ms` is none, whatever came of it. */
export type ServedPage = { ask(page: string, address: string, ms: number): Promise<Served | 'could not ask'> };
