import type { Served } from '../domain/page.ts';

/** The page as a phone gets it. `page` is its whole address, `address` begins with a slash. */
export type ServedPage = { ask(page: string, address: string): Promise<Served | 'could not ask'> };
