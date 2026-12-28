import { fault } from '../../shared/domain/fault.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import { writeList } from '../forms/list.ts';
import { DOCUMENT, headersOf, isCounted, type Header } from './headers.ts';

/** The files of the page as a version brings them, each by its path in the repository. */
export type Installation = { version: string; files: readonly { path: string; bytes: Uint8Array }[] };
/** What a browser gets at one address. `whole` is false when the answer was longer than anybody reads. */
export type Served = { status: number; headers: readonly Header[]; bytes: Uint8Array; whole: boolean };
export type Page = ReadonlyMap<string, Served>;

/** The folders that a browser may get, with the address where each begins. An import between them leads to the same file there and here. */
export const FOLDERS = { 'src/page/': '/', 'src/shared/both/': '/shared/both/', 'src/words/sentences/': '/words/sentences/' } as const;
/** Here the page says of which files it consists. */
export const LIST = '/list.json';
function addressOf(path: string) {
  if (path === 'src/page/index.html') return DOCUMENT;
  const folder = Object.entries(FOLDERS).find(([start]) => path.startsWith(start));
  if (!folder) throw fault(`${path} lies in no folder of the page`);
  return `${folder[1]}${path.slice(folder[0].length).split('/').map(encodeURIComponent).join('/')}`;
}

const served = (address: string, bytes: Uint8Array, network: string): Served => ({ status: 200, headers: headersOf(address, network), bytes, whole: true });
/** Everything a browser may get, and nothing else is served. Whatever lies in the folders is in it. The name of the network is the one thing that a house adds to the files of the version. */
export function pageOf({ version, files }: Installation, network: string): Page {
  const page = new Map<string, Served>();
  const put = (address: string, served: Served) => {
    if (page.has(address)) throw fault(`two files stand at ${address}`);
    page.set(address, served);
  };
  for (const { path, bytes } of files) put(addressOf(path), served(addressOf(path), bytes, network));
  put(LIST, served(LIST, new TextEncoder().encode(writeList({ version, files: [...page.keys()].sort() })), network));
  return page;
}

const inOrder = (one: string, other: string) => (one < other ? -1 : one > other ? 1 : 0);

/** What a print says beside the headers. No header can have such a name, for a colon ends it. */
const [STATUS, CUT, NO_ANSWER] = [':status', ':cut', ':no-answer'];
/** The headers that count, with the status of an answer that is no plain "here it is", and a mark on one that was not read to its end. */
function counted({ status, headers, whole }: Served): readonly Header[] {
  const all = headers.map(([name, value]) => [name.toLowerCase(), value] as const).filter(([name]) => isCounted(name));
  return [...all, ...(status === 200 ? [] : [[STATUS, `${status}`] as const]), ...(whole ? [] : [[CUT, ''] as const])].sort(([one, said], [other, says]) => inOrder(one, other) || inOrder(said, says));
}
/** One sum over every file of the page. */
export const printOf = (page: Page) =>
  `1:${sumOf(JSON.stringify([...page].sort(([one], [other]) => inOrder(one, other)).map(([address, served]) => [address, counted(served), sumOf(served.bytes)])))}`;
/** What came at an address where the known page has something else, or nothing. */
export const strangeIn = (came: Page, known: Page) => [...came].filter(([address, served]) => { const own = known.get(address); return !own || printOf(new Map([[address, served]])) !== printOf(new Map([[address, own]])); });
/** The print of a page that gave its list and then nothing at this address. */
export const silentPrintOf = (address: string) => `1:${sumOf(JSON.stringify([address, NO_ANSWER]))}`;
