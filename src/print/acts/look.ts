import { SECOND } from '../../shared/domain/moment.ts';
import type { Clock } from '../../shared/ports/clock.ts';
import { DOCUMENT } from '../domain/headers.ts';
import { LIST, printOf, silentPrintOf, type Served } from '../domain/page.ts';
import { readList } from '../forms/list.ts';
import type { ServedPage } from '../ports/served-page.ts';

/** `whole` is false when the list came and then a file did not. Then the print says at which address. */
export type Seen = { print: string; whole: boolean };

/** No file begins after this. A page that is slow all through was not seen, and none of its files is to blame. */
const LOOK_MS = 60 * SECOND;
/** For one answer to its end, whatever happens inside. So a file that stalls has failed by itself, however late in the look. */
const ANSWER_MS = 20 * SECOND;

/** Fetches everything the page says it consists of. Without a list that can be read there is still a print, of what is there. */
export async function look({ clock, servedPage }: { clock: Clock; servedPage: ServedPage }, page: string): Promise<Seen | 'could not ask'> {
  const end = clock.passed() + LOOK_MS;
  const ask = (address: string) => Promise.race([servedPage.ask(page, address), new Promise<'could not ask'>((resolve) => { clock.after(ANSWER_MS, async () => resolve('could not ask')); })]);
  const list = await ask(LIST);
  if (list === 'could not ask') return list;
  const said = readList(new TextDecoder().decode(list.bytes));
  const got = new Map<string, Served>();
  for (const address of said.ok ? said.value.files : [DOCUMENT]) {
    if (clock.passed() >= end) return 'could not ask';
    const served = await ask(address);
    if (served === 'could not ask') {
      /** A network that is gone takes the list too. Only a page that still gives its list has kept this file back. */
      return await ask(LIST) === 'could not ask' ? 'could not ask' : { print: silentPrintOf(address), whole: false };
    }
    got.set(address, served);
  }
  /** The list that was believed is the one that counts, also when it names itself. */
  return { print: printOf(got.set(LIST, list)), whole: true };
}
