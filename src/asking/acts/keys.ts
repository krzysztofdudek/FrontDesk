import type { Entry } from '../../people/offers.ts';
import type { Journal } from '../../shared/ports/journal.ts';
import { everCounted, heldAs, learned, ownKeysFrom, shownBy, type GivenKey, type KeyLine, type OwnKeys, type Told } from '../domain/keys.ts';
import { ENTRY, readLine, writeLine } from '../forms/keys.ts';

/** Why a computer cannot tell whose signature something is. A line that nobody can read may have been the end of a key. */
export type NoList = 'damaged' | 'could not ask';
async function linesOf(journal: Journal): Promise<readonly KeyLine[] | NoList> {
  const lines = await journal.lines();
  if (lines === 'could not ask') return lines;
  const read = lines === 'nothing there' ? [] : lines.map(readLine);
  const known = read.filter((one) => one !== null);
  return known.length === read.length ? known : 'damaged';
}
/** The keys that count on this computer. */
export async function ownKeys(journal: Journal, pages: readonly string[]): Promise<OwnKeys | NoList> {
  const lines = await linesOf(journal);
  return typeof lines === 'string' ? lines : ownKeysFrom(lines, pages);
}
/** Those that count or ever did, for a program that checks by itself. Null when nobody can read the list: an empty one would say that no key ever counted. */
export async function givenKeys(journal: Journal, pages: readonly string[]): Promise<readonly GivenKey[] | null> {
  const lines = await linesOf(journal);
  return typeof lines === 'string' ? null : everCounted(lines, pages);
}
/** Lets a first key in, by the digits that the person reads from their own screen. `brought` is a key from elsewhere; else it is one of those that wait here. */
export async function trust(journal: Journal, { person, digits, brought, pages, now }: { person: string; digits: string; brought: Entry | null; pages: readonly string[]; now: string }): Promise<'compared' | 'counts already' | 'has ended' | 'no such key' | 'other page' | 'not written' | NoList> {
  const keys = await ownKeys(journal, pages);
  if (typeof keys === 'string') return keys;
  const entry = shownBy(keys, person, digits, brought ? [brought] : keys.waits.filter((one) => one.person === person).map((one) => one.entry));
  if (!entry) {
    const held = heldAs(keys, digits);
    return held?.person !== person ? 'no such key' : held.isEnded ? 'has ended' : held.counts ? 'counts already' : 'no such key';
  }
  if (!entry.pages.every((page) => pages.includes(page))) return 'other page';
  return await journal.add(writeLine({ kind: 'compared', at: now, person, entry })) === 'written' ? 'compared' : 'not written';
}
export type Distrusted = { is: 'ended' | 'shown' | 'was ended'; person: string; from: string; others: number };
/**
 * Ends a key on this computer for good, the last one of a person too, by the words with which they said so. It only ever takes trust away, so nobody
 * has to sign it. Without the words it says whose key that is and ends nothing. What the desk says of the key later changes nothing here.
 */
export async function distrust(journal: Journal, { digits, words, on, pages, now }: { digits: string; words: string | null; on: string; pages: readonly string[]; now: string }): Promise<Distrusted | 'no such key' | 'not written' | NoList> {
  const keys = await ownKeys(journal, pages);
  if (typeof keys === 'string') return keys;
  const one = heldAs(keys, digits);
  if (!one) return 'no such key';
  const { key, isEnded, ...whose } = one;
  if (isEnded) return { is: 'was ended', ...whose };
  if (words === null) return { is: 'shown', ...whose };
  return await journal.add(writeLine({ kind: 'ended', at: now, key, ended: { words, at: now, on } })) === 'written' ? { is: 'ended', ...whose } : 'not written';
}
/** Whether what the desk tells of a key has the form of one. Who ended it is for the checker. */
function isTold({ entry }: { entry: Readonly<Record<string, unknown>> }): boolean {
  const { ended, ...whole } = entry;
  return ENTRY(whole) === null && (ended === undefined || (typeof ended === 'object' && ended !== null && typeof (ended as { at?: unknown }).at === 'string'));
}
/** Takes in what the desk tells of the keys: new ones, and the ends of old ones. Whoever carries letters does this before the first letter. */
export async function learn(journal: Journal, told: readonly { person: string; entry: Readonly<Record<string, unknown>> }[], { pages, now }: { pages: readonly string[]; now: string }): Promise<OwnKeys | NoList | 'not written'> {
  const keys = await ownKeys(journal, pages);
  if (typeof keys === 'string') return keys;
  const lines = learned(keys, told.filter(isTold) as unknown as readonly Told[], pages, now);
  for (const line of lines) if (await journal.add(writeLine(line)) !== 'written') return 'not written';
  return lines.length ? ownKeys(journal, pages) : keys;
}
