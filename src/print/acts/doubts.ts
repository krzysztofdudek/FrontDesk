import type { FileStore } from '../../shared/ports/file-store.ts';
import { againAt, awayAround, doubtAbout, doubtOf, isFresh, type Times } from '../domain/doubt.ts';
import { DOUBTS, readDoubts } from '../forms/doubts.ts';

/** What the comparison of the page says on this computer. `compares`: false only where the carrier of a lone desk has said within the hour that nobody compares; without any word, or without one that can be read, nobody vouches for the page. `about`: why nobody vouches for what was signed on this page at these times, since when, until when, and from when on an answer counts again, whether only a file stayed away, and the address of a changed page that may live on in a phone; or null. `stands`: what it thinks of the page itself, with null in `since` when it never saw the page right. */
export type Doubts = { compares: boolean; about(page: string, times: Times): { why: string; since: string | null; until: string | null; again: string | null; silent: boolean; leaves: string | null } | null; stands(page: string): { why: string; since: string | null; until: string | null; silent: boolean; leaves: string | null } | null; /** Whether a page that differs does so because the version was installed again under its number. */ again(page: string): ReturnType<typeof againAt> };
export async function doubtsAt(store: Pick<FileStore, 'get'>, now: string): Promise<Doubts> {
  const lies = await store.get(DOUBTS);
  const read = typeof lies === 'string' ? null : readDoubts(lies.text);
  const { alone, again, pages } = read?.ok ? read.value : { alone: null, again: null, pages: [] };
  if (isFresh(alone, now)) return { compares: false, about: () => null, stands: () => null, again: () => null };
  const its = (page: string) => pages.find((one) => one.page === page) ?? { page, checked: null, differed: [] };
  return {
    compares: true,
    again: (page) => againAt(its(page), again),
    about(page, times) {
      const doubt = doubtAbout(its(page), times, now);
      return doubt && { until: null, again: null, silent: false, leaves: null, ...doubt, ...awayAround(its(page), times) };
    },
    stands(page) {
      const [compared, doubt] = [its(page), doubtOf(its(page), now)];
      const [until, away] = [compared.differed.map((one) => one.until), awayAround(compared, { moments: [now], asked: null, isBetween: false })];
      return doubt && { why: doubt.why, since: doubt.since, until: doubt.why === 'page-differs' && !until.includes(null) ? until.at(-1) ?? null : null, silent: away?.silent ?? false, leaves: away?.leaves ?? null };
    },
  };
}
