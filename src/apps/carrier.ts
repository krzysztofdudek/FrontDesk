import { begin, compare, comparedIn, doubtOf, DOUBTS, readAgain, type Book, type Doubt, type PageFiles, type ReadAgain, type ServedPage } from '../print/offers.ts';
import { SECOND } from '../shared/domain/moment.ts';
import { done, refuse, type Result } from '../shared/domain/result.ts';
import type { Chance } from '../shared/ports/chance.ts';
import type { Clock } from '../shared/ports/clock.ts';
import type { FileStore } from '../shared/ports/file-store.ts';
import type { Journal } from '../shared/ports/journal.ts';

export type Ports = { clock: Clock; chance: Chance; pageFiles: PageFiles; servedPage: ServedPage; journal: Journal; doubts: FileStore };
export type Settings = {
  /** The name of the private network, which stands in the page. */
  network: string;
  /** The whole addresses of the pages, as a browser writes an origin. */
  pages: readonly string[];
  /** The desk in the same service, with the other computers that its settings name; null when there is none. */
  desk: { computers: readonly string[] } | null;
  /** Said by whoever wants it to compare whatever else holds. */
  compares?: boolean;
};
export type Status = { compares: boolean; trouble: string | null; pages: readonly { page: string; doubt: Doubt | null }[] };

/** So long a page that fits nothing and then says nothing is asked again and again, for a desk that starts anew needs a moment. */
const PATIENCE = 40 * SECOND;
/** About once a minute, at a moment that the server cannot foresee. */
const [SOONEST, SPREAD, ONCE_MORE] = [45 * SECOND, 30 * SECOND, 2 * SECOND];

const isOrigin = (text: string) => URL.canParse(text) && new URL(text).protocol === 'https:' && new URL(text).origin === text;
const isNetwork = (text: string) => /^[a-z\d-]+(\.[a-z\d-]+)*$/.test(text);

export function carrier(ports: Ports, { pages, network, desk, compares: wanted = false }: Settings) {
  /** Null before the start. */
  let compares: boolean | null = null;
  let book: Book | null = null;
  /** Why it did not start, until it does. */
  let refused: string | null = null;
  /** Everything that writes goes one after the other. */
  let last: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(work: () => Promise<T>): Promise<T> => { const mine = last.then(work); last = mine; return mine; };

  async function round(asked: readonly string[], until = ports.clock.passed() + PATIENCE) {
    if (!book) return;
    const came = await compare(ports, book, asked, pages, ports.clock.passed() < until);
    book = came.book;
    if (came.soon.length) ports.clock.after(ONCE_MORE, () => inTurn(() => round(came.soon, until)));
    else next();
  }
  const next = () => ports.clock.after(SOONEST + ports.chance.below(SPREAD + 1), () => inTurn(() => round(pages)));
  /** Only a desk that names no other computer is alone. Then nobody would compare but the one that serves. One that compared before goes on, or its last word would stand for ever. */
  const isWanted = async () => wanted || desk?.computers.length !== 0 || await ports.journal.lines() !== 'nothing there' || await ports.doubts.get(DOUBTS) !== 'nothing there';

  async function begins(): Promise<Result<null>> {
    compares = await isWanted();
    if (!compares) return done(null);
    const page = pages.find((one) => !isOrigin(one));
    if (page !== undefined) return refuse(`bad-page:${page}`);
    if (!isNetwork(network)) return refuse(`bad-network:${network}`);
    /** Before anything of the journal is believed, for another program may be writing it. */
    const hold = await ports.doubts.hold(DOUBTS);
    if (hold !== 'held') return refuse(hold === 'could not ask' ? 'no-lock' : 'another-writer');
    const begun = await begin(ports, pages, network);
    if (!begun.ok) return begun;
    book = begun.value;
    ports.clock.after(0, () => inTurn(() => round(pages)));
    return done(null);
  }

  return {
    start: (): Promise<Result<null>> => inTurn(async () => { const came = await begins(); refused = came.ok ? null : came.refused; return came; }),
    /** Whoever installs a version asks for this as the last thing. Null where nobody compares. */
    readAgain: (): Promise<Result<ReadAgain | null>> => inTurn(async () => {
      if (compares === false) return done(null);
      if (!book) return refuse('not-started');
      const read = await readAgain(ports, book, { pages, network });
      /** Nobody knows what of it stands in the journal, so that is written as a whole the next time. */
      book = read.ok ? read.value.book : { ...book, behind: true };
      return read.ok ? done(read.value.said) : read;
    }),
    status(): Status {
      const now = ports.clock.now();
      return { compares: compares === true, trouble: refused ?? book?.trouble ?? null, pages: book ? comparedIn(book.memory, pages).map((one) => ({ page: one.page, doubt: doubtOf(one, now) })) : [] };
    },
  };
}
