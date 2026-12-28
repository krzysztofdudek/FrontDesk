import { ALONE, isAddress, isAlone, isNetwork } from '../../shared/domain/spelled.ts';
import type { FileStore } from '../../shared/ports/file-store.ts';
import type { Computer } from '../domain/computer.ts';
import { COMPUTER, readComputer, writeComputer } from '../forms/computer.ts';

/** What somebody types who sets this computer up. Without a word of its own the desk has the first part of the address as its name, and the rest is the `network`. One for this computer alone is called as the computer is. */
export type Wanted = { address: string; name: string; area: string; called: string | null; network: string | null };
export type SetUp = { is: 'set'; computer: Computer } | { is: 'odd'; field: string } | { is: 'there already' | 'no room' | 'could not ask' };

const KEY_FILE = '~/.config/front-desk/key';

/** Writes `computer.json` where there is none. What somebody wrote before stays, for keys and answers may hang on it. The same typed again changes nothing. */
export async function setUp(settings: Pick<FileStore, 'get' | 'put'>, { address, name, area, called, network: typed }: Wanted): Promise<SetUp> {
  if (!isAddress(address)) return { is: 'odd', field: 'server.address' };
  const [first = '', ...rest] = isAlone(address) ? [name, ALONE] : new URL(address).hostname.split('.');
  const network = typed ?? rest.join('.');
  const isIn = isAlone(address) ? network === ALONE : isNetwork(network) && network.includes('.') && new URL(address).hostname.endsWith(`.${network}`);
  if (!isIn) return { is: 'odd', field: 'network' };
  const text = writeComputer({ server: { address, keyFile: KEY_FILE }, name, network, pages: [address], desk: called ?? first, area });
  const read = readComputer(text);
  if (!read.ok) return { is: 'odd', field: read.field ?? '' };
  const lies = await settings.get(COMPUTER);
  if (lies === 'could not ask') return { is: lies };
  if (lies !== 'nothing there') return lies.text === text ? { is: 'set', computer: read.value } : { is: 'there already' };
  const put = await settings.put(COMPUTER, text);
  return put === 'written' ? { is: 'set', computer: read.value } : { is: put };
}
