import { ALONE, isAddress, isAlone, isNetwork } from '../../shared/domain/spelled.ts';
import type { FileStore } from '../../shared/ports/file-store.ts';
import { namedIn, type Place } from '../../shared/domain/place.ts';
import type { Computer } from '../domain/computer.ts';
import { COMPUTER, readComputer, writeComputer } from '../forms/computer.ts';

/** What somebody types who sets this computer up. Without a word of its own the desk has the first part of the address as its name, and the rest is the `network`. One for this computer alone is called as the computer is. */
export type Wanted = { address: string; name: string; area: string; called: string | null; network: string | null };
/** `already`: the file said it before. */
export type SetUp = { is: 'set'; computer: Computer; already: boolean } | { is: 'odd'; field: string } | { is: 'there already' | 'no room' | 'could not ask' };

/** The file with the key of a computer that is set up here. */
export const KEY_FILE = namedIn('old', 'key');

/** What `computer.json` would say, or the field that cannot be so. */
function wouldSay({ address, name, area, called, network: typed }: Wanted, keyFile: string): { is: 'fits'; text: string; computer: Computer } | { is: 'odd'; field: string } {
  if (!isAddress(address)) return { is: 'odd', field: 'server.address' };
  const [first = '', ...rest] = isAlone(address) ? [name, ALONE] : new URL(address).hostname.split('.');
  const network = typed ?? rest.join('.');
  const isIn = isAlone(address) ? network === ALONE : isNetwork(network) && network.includes('.') && new URL(address).hostname.endsWith(`.${network}`);
  if (!isIn) return { is: 'odd', field: 'network' };
  const text = writeComputer({ server: { address, keyFile }, name, desk: called ?? first, area });
  const read = readComputer(text);
  return read.ok ? { is: 'fits', text, computer: read.value } : { is: 'odd', field: read.field ?? '' };
}
/** Whether `setUp` would take this. It writes nothing. */
export async function maySetUp(settings: Pick<FileStore, 'get'>, wanted: Wanted, place: Place): Promise<'free' | 'set' | 'odd' | 'there already' | 'could not ask'> {
  const says = wouldSay(wanted, namedIn(place, 'key'));
  if (says.is === 'odd') return says.is;
  const lies = await settings.get(COMPUTER);
  if (lies === 'could not ask') return lies;
  if (lies === 'nothing there') return 'free';
  /** A file that was written before the move names the key at the old place, and says the same all the same. */
  const same = (['old', 'new'] as const).map((one) => wouldSay(wanted, namedIn(one, 'key')));
  return same.some((one) => one.is === 'fits' && one.text === lies.text) ? 'set' : 'there already';
}
/** The computer as its file has it, when that says all that the line can say. What stands there besides is not compared. */
async function saysAlready(settings: Pick<FileStore, 'get'>, typed: Computer): Promise<Computer | null> {
  const lies = await settings.get(COMPUTER);
  const read = typeof lies === 'string' ? null : readComputer(lies.text);
  if (!read?.ok) return null;
  const { server, name, area, desk } = read.value;
  return server?.address === typed.server?.address && name === typed.name && area === typed.area && desk === typed.desk ? read.value : null;
}
/** Writes `computer.json` where there is none. What somebody wrote before stays, for keys and answers may hang on it. The same typed again changes nothing. */
export async function setUp(settings: Pick<FileStore, 'get' | 'put'>, wanted: Wanted, place: Place): Promise<SetUp> {
  const [says, may] = [wouldSay(wanted, namedIn(place, 'key')), await maySetUp(settings, wanted, place)];
  if (says.is === 'odd') return says;
  if (may === 'could not ask') return { is: may };
  if (may === 'there already') { const there = await saysAlready(settings, says.computer); return there ? { is: 'set', computer: there, already: true } : { is: may }; }
  if (may === 'set') return { is: 'set', computer: says.computer, already: true };
  const put = await settings.put(COMPUTER, says.text);
  return put === 'written' ? { is: 'set', computer: says.computer, already: false } : { is: put };
}
