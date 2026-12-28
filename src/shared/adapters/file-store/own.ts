import { join } from 'node:path';
import { liesAt } from '../../../careful/files.ts';
import { folderOf, namedIn, pathIn, placeOf, type Place } from '../../domain/place.ts';
import type { FileStore } from '../../ports/file-store.ts';
import { folderStore } from './folder.ts';

const atHome = (home: string, path: string) => path.startsWith('~/') ? join(home, path.slice(2)) : path;

/** Which place counts now. The old name is looked at first: a move between the two looks then shows as the new place. */
export async function placeNow(home: string): Promise<Place> {
  const before = atHome(home, folderOf('old', ''));
  const old = await liesAt(before);
  const moved = await liesAt(atHome(home, folderOf('new', '')));
  const isOld = old === 'folder' || old === 'link';
  return placeOf({ old, moved, oldSettings: isOld && await liesAt(join(before, 'computer.json')) !== 'nothing' });
}
/** A written path where it leads now, whole. */
export const led = async (home: string, written: string): Promise<string> => atHome(home, pathIn(await placeNow(home), written, home));
/** How a sentence names the files of this computer now. */
export async function sentenceFiles(home: string): Promise<(name: string) => string> {
  const place = await placeNow(home);
  return (name) => namedIn(place, name);
}
/** A file of this computer as a log names it, whole. */
export const ownPath = async (home: string, file: string): Promise<string> => atHome(home, namedIn(await placeNow(home), file));

/**
 * Does something with the files of this computer at the place that counts. The move may come between the look and the
 * doing, so whoever hears "nothing there" or a failure looks for the place once more.
 */
export async function atPlace<T>(home: string, failed: T, isDoubtful: (came: T) => boolean, does: (folder: (file: string) => string, place: Place) => Promise<T>): Promise<T> {
  const counts = (place: Place) => place === 'old' || place === 'new';
  const tries = (place: Place) => does((file) => atHome(home, folderOf(place, file)), place);
  const place = await placeNow(home);
  if (!counts(place)) return failed;
  const came = await tries(place);
  if (!isDoubtful(came)) return came;
  const now = await placeNow(home);
  return now === place ? came : counts(now) ? tries(now) : failed;
}

/**
 * The files of this computer, wherever they lie now. It makes `config/` for a setting, and no other folder: whether the
 * folder of the rest is there says which place counts.
 */
export function ownStore(home: string): FileStore {
  /** Kept, for a store remembers what it holds. Only the folder of the settings is ever made. */
  const stores = new Map<string, FileStore>();
  const storeIn = (folder: (file: string) => string, file: string) => stores.get(folder(file)) ?? stores.set(folder(file), folderStore(folder(file), folder(file) === folder('') ? 'left' : 'made')).get(folder(file))!;
  const isLost = (came: unknown) => came === 'could not ask' || came === 'nothing there' || came === false;
  function at<T>(file: string, does: (store: FileStore) => Promise<T>, isDoubtful: (came: unknown) => boolean = isLost): Promise<T | 'could not ask'> {
    return atPlace<T | 'could not ask'>(home, 'could not ask', isDoubtful, (folder) => does(storeIn(folder, file)));
  }
  return {
    hold: (name) => at(name, (store) => store.hold(name)),
    isHeld: (name) => at(name, (store) => store.isHeld(name)),
    put: (name, what) => at(name, (store) => store.put(name, what)),
    get: (name) => at(name, (store) => store.get(name)),
    bytes: (name) => at(name, (store) => store.bytes(name)),
    /** Taking away what is not there is done too, so only the place can say whether it was the right one. */
    drop: (name) => at(name, (store) => store.drop(name), () => true),
    room: () => at('', (store) => store.room()),
    names: () => atPlace<readonly string[] | 'could not ask'>(home, 'could not ask', (came) => came === 'could not ask' || came.length === 0, async (folder) => {
      /** Both names are in one folder while the files lie at the old place. */
      const all = await Promise.all([...new Map(['', 'computer.json'].map((file) => [folder(file), file])).values()].map((file) => storeIn(folder, file).names()));
      const read = all.filter((one) => one !== 'could not ask');
      return read.length < all.length ? 'could not ask' : read.flat();
    }),
  };
}
