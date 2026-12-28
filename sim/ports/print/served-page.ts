import type { Served } from '../../../src/print/domain/page.ts';
import type { ServedPage } from '../../../src/print/ports/served-page.ts';

/** `slow` says how long an answer takes at this address, Infinity when none ever comes. */
export type Answering = { answer(address: string): Served | null; slow?(address: string): number };
type Network = { largest?: number; takes?: (ms: number) => Promise<void> };

/** The network between the invented computers: each page by its whole address, and what answers there. */
export const invented = (pages: ReadonlyMap<string, Answering>, { largest = Infinity, takes }: Network = {}): ServedPage => ({
  async ask(page, address, limitMs) {
    const ms = pages.get(page)?.slow?.(address) ?? 0;
    if (ms) await takes?.(Math.min(ms, limitMs));
    if (ms > limitMs) return 'could not ask';
    const served = pages.get(page)?.answer(address) ?? null;
    if (served === null || (served.status === 502 && served.bytes.length === 0)) return 'could not ask';
    return served.bytes.length > largest ? { ...served, bytes: served.bytes.slice(0, largest), whole: false } : served;
  },
});
