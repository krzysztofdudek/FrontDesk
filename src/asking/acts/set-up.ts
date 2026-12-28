import { ALONE, isAddress, isAlone, isNetwork } from '../../shared/domain/spelled.ts';
import type { FileStore } from '../../shared/ports/file-store.ts';
import type { Computer } from '../domain/computer.ts';
import { COMPUTER, readComputer, writeComputer } from '../forms/computer.ts';

/** What somebody types who sets this computer up. Without a word of its own the desk has the first part of the address as its name, and the rest is the `network`. One for this computer alone is called as the computer is. */
export type Wanted = { address: string; name: string; area: string; called: string | null; network: string | null };
export type SetUp = { is: 'set'; computer: Computer } | { is: 'odd'; field: string } | { is: 'there already' | 'no room' | 'could not ask' };

/** The file with the key of a computer that is set up here. */
export const KEY_FILE = '~/.config/front-desk/key';

/** What `computer.json` would say, or the field that cannot be so. */
function wouldSay({ address, name, area, called, network: typed }: Wanted): { is: 'fits'; text: string; computer: Computer } | { is: 'odd'; field: string } {
  if (!isAddress(address)) return { is: 'odd', field: 'server.address' };
  const [first = '', ...rest] = isAlone(address) ? [name, ALONE] : new URL(address).hostname.split('.');
  const network = typed ?? rest.join('.');
  const isIn = isAlone(address) ? network === ALONE : isNetwork(network) && network.includes('.') && new URL(address).hostname.endsWith(`.${network}`);
  if (!isIn) return { is: 'odd', field: 'network' };
  const text = writeComputer({ server: { address, keyFile: KEY_FILE }, name, network, pages: [address], desk: called ?? first, area });
  const read = readComputer(text);
  return read.ok ? { is: 'fits', text, computer: read.value } : { is: 'odd', field: read.field ?? '' };
}
/** Whether `setUp` would take this. It writes nothing. */
export async function maySetUp(settings: Pick<FileStore, 'get'>, wanted: Wanted): Promise<'free' | 'set' | 'odd' | 'there already' | 'could not ask'> {
  const says = wouldSay(wanted);
  if (says.is === 'odd') return says.is;
  const lies = await settings.get(COMPUTER);
  return lies === 'could not ask' ? lies : lies === 'nothing there' ? 'free' : lies.text === says.text ? 'set' : 'there already';
}
/** Writes `computer.json` where there is none. What somebody wrote before stays, for keys and answers may hang on it. The same typed again changes nothing. */
export async function setUp(settings: Pick<FileStore, 'get' | 'put'>, wanted: Wanted): Promise<SetUp> {
  const [says, may] = [wouldSay(wanted), await maySetUp(settings, wanted)];
  if (says.is === 'odd') return says;
  if (may === 'could not ask' || may === 'there already') return { is: may };
  if (may === 'set') return { is: 'set', computer: says.computer };
  const put = await settings.put(COMPUTER, says.text);
  return put === 'written' ? { is: 'set', computer: says.computer } : { is: put };
}
