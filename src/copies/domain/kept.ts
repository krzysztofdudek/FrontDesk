import { dayOf } from '../../shared/both/hours.js';
import { between, HOUR, isMoment } from '../../shared/domain/moment.ts';
import type { Copies } from '../forms/copies.ts';
import type { CopyJson } from '../forms/copy.ts';

/** So many copies stay. */
export const KEEPS = 14;
/** The folder of all files beside the copies, each file once. */
export const FILES = 'files';
/** What ends so is no copy: one that is on its way, that was cut, or that goes. */
export const COMING = '.coming';
/** A copy lies under the hour at which the desk began to read. No system lets a colon stand in the name of a folder everywhere. */
export const folderOf = (at: string) => at.replaceAll(':', '-');
/** The hour that the name of a folder says, or null for a folder that is no copy. */
export function hourOf(name: string): string | null {
  const at = name.replace(/T(\d\d)-(\d\d)-/, 'T$1:$2:');
  return isMoment(at) && folderOf(at) === name ? at : null;
}
/** The hours of the copies among these folders, the newest first. */
export const copiesIn = (folders: readonly string[]): readonly string[] => folders.map(hourOf).filter((one) => one !== null).toSorted().toReversed();

type Lines = Pick<CopyJson, 'desk' | 'at' | 'went_back' | 'parts'>;
const isSameReturn = (one: Lines, other: Lines) => one.went_back?.at === other.went_back?.at && one.went_back?.copy === other.went_back?.copy;
/** The good copy against which a new one is held: the last one of the same desk since the same return, and for the first after a return the one to which that desk went back. `before`: the newest first. Null when there is none. */
export function heldAgainst(now: Lines, before: readonly Lines[]): Lines | null {
  const theirs = before.filter(({ desk }) => desk === now.desk);
  return theirs.find((one) => isSameReturn(one, now)) ?? theirs.find(({ at }) => at === now.went_back?.copy) ?? null;
}
/** The first journal that has fewer lines than it had. None of them ever loses one by itself. */
export const shorter = (now: Lines, before: Lines) => now.parts.find(({ of, lines }) => (lines ?? 0) < (before.parts.find((one) => one.of === of)?.lines ?? 0))?.of ?? null;

/**
 * Whether it is time for a copy. `lies`: whether the last good one is still in its folder, or whether nobody can tell. The day is that of this computer, by the hour at which the last try ended, so a wrong clock on either side brings no more than one a day.
 * While only the desk does not answer it is asked with each look, for that costs nothing.
 */
export function isDue(last: Pick<Copies, 'tried' | 'why'> | null, { now, zone, lies }: { now: string; zone: string; lies: boolean }): boolean {
  if (last?.why === null) return !lies || dayOf(last.tried, zone) !== dayOf(now, zone);
  const since = last === null ? HOUR : between(last.tried, now);
  return last?.why === 'no-desk' || since < 0 || since >= HOUR;
}
