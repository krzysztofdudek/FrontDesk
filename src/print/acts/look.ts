import { SECOND } from '../../shared/domain/moment.ts';
import type { Clock } from '../../shared/ports/clock.ts';
import { DOCUMENT } from '../domain/headers.ts';
import { LIST, printOf, silentPrintOf, strangeIn, type Page, type Served } from '../domain/page.ts';
import { readList } from '../forms/list.ts';
import type { ServedPage } from '../ports/served-page.ts';

/**
 * `whole` is false when a file stayed away, or the list did with nothing here to hold the rest against, and nothing that came was strange. Then the print says at which address.
 * `held`: all that came was held against our own files, and was right.
 */
export type Seen = { print: string; whole: boolean; held?: boolean };
/** With what came at each address, or null when not all of it did. Where only a part came and some of it was strange, our own files stand in the place of the rest. */
export type Looked = Seen & { served: Page | null };
/** The page as this computer has it installed, or null when the served one showed another version last. Then nothing here says what each file should be. */
export type Own = { page: Page | null; isKnown(print: string): boolean };

/** Whatever begins after this makes no page right any more. A page that is slow all through was not seen, and none of its files is to blame. */
const LOOK_MS = 60 * SECOND;
/** As many files as a browser asks for at a time. One after the other, a page of ninety files would end no look where a person waits some seconds for it. */
const AT_ONCE = 6;
/** For one answer to its end, whatever happens inside. So a file that stalls has failed by itself, however late in the look. */
const ANSWER_MS = 20 * SECOND;
/** A browser waits longer than that for a file, and then the page stands. So what stayed away is asked for once more, with so much time. */
const LAST_MS = 120 * SECOND;

/**
 * Fetches everything the page says it consists of. Without a list that can be read there is still a print, of what is there.
 * `waits` is false when another page was just found there: a desk that hangs now must not hold that back.
 * What came decides, not what stayed away: a page that keeps its list or a file back, or takes too long, is held file by file against our own.
 */
export async function look({ clock, servedPage }: { clock: Clock; servedPage: ServedPage }, page: string, readOwn: () => Promise<Own>, waits: boolean): Promise<Looked | 'could not ask'> {
  const end = clock.passed() + LOOK_MS;
  const got = new Map<string, Served>();
  const ask = (address: string, ms = ANSWER_MS) => servedPage.ask(page, address, ms);
  const comes = async (address: string, ms?: number) => { const served = await ask(address, ms); if (served !== 'could not ask') got.set(address, served); return got.has(address); };

  let list = await ask(LIST);
  const isInTime = list !== 'could not ask';
  /** So a desk that is off is asked three times in a look, and not for every file. It refuses at once, and one that only takes long gives its document to a phone all the same. */
  if (!isInTime && !await comes(DOCUMENT) && !(waits && await comes(DOCUMENT, LAST_MS))) return 'could not ask';
  let own = isInTime ? null : await readOwn();
  if (own?.page === null) {
    list = await ask(LIST, LAST_MS);
    if (list === 'could not ask') return { print: silentPrintOf(LIST), whole: false, served: null };
  }
  const said = list === 'could not ask' ? null : readList(new TextDecoder().decode(list.bytes));
  const files = said === null ? [...own?.page?.keys() ?? []].filter((address) => address !== LIST) : said.ok ? said.value.files : [DOCUMENT];
  const left = files.filter((address) => !got.has(address));

  const silent: string[] = [];
  const asksOn = async () => { while (silent.length === 0 && left.length > 0 && clock.passed() < end) { const address = left.shift() as string; if (!await comes(address)) silent.push(address); } };
  await Promise.all(Array.from({ length: AT_ONCE }, asksOn));
  const isSilent = silent.length > 0;
  /** The list that was believed is the one that counts, also when it names itself. */
  if (list !== 'could not ask') got.set(LIST, list);
  if (isInTime && !isSilent && left.length === 0) return { print: printOf(got), whole: true, served: got };

  const answers = () => Promise.all([LIST, DOCUMENT].map(async (address) => (address === DOCUMENT || list !== 'could not ask') && await ask(address) !== 'could not ask'));
  /** A network that is gone takes the list too. Only a page that still gives its list has kept this file back. */
  let [givesList, givesDocument] = !isSilent ? [] : await answers();
  if (isSilent && !givesList && !givesDocument) return 'could not ask';
  own ??= await readOwn();
  const mine = own.page;
  /** All at once, so that none hides behind others that take their time. */
  await Promise.all([...mine?.keys() ?? files].filter((address) => !got.has(address)).map((address) => comes(address, LAST_MS)));

  const missing = [...mine?.keys() ?? files].find((address) => address !== LIST && !got.has(address));
  const strange = mine ? strangeIn(got, mine) : [];
  /** By its own list the page is whole after all, or our own files stand in the place of what did not come. So late that makes nothing right, and a part does not prove that it is another version which this computer knows. */
  const served = mine ? new Map([...mine, ...strange]) : missing === undefined ? got : null;
  const print = served && printOf(served);
  if (print !== null && !own.isKnown(print)) return { print, whole: true, served };
  if (missing === undefined) return 'could not ask';
  if (!isSilent) [givesList, givesDocument] = await answers();
  if (!givesList && (mine !== null || !givesDocument)) return 'could not ask';
  return { print: silentPrintOf(missing), whole: false, served: null, held: mine !== null && strange.length === 0 };
}
