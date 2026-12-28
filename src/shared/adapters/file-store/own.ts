import { join } from 'node:path';
import { alone, bytesOf, dropFile, folderOf as makeAbove, liesAt, renameFolder, replaceFile } from '../../../careful/files.ts';
import { folderOf, HOMES, namedIn, pathIn, placeOf, SETTINGS, type Place } from '../../domain/place.ts';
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

/** The folders of both places, for the sentences about the move. */
export const bothPlaces = () => ({ old: HOMES.old, whole: HOMES.new, config: folderOf('new', 'computer.json'), data: folderOf('new', '') });

/** `no note`: the files have moved, and only the file under the old name is not written yet. `folder again`: a program of an older version made the old folder anew, and nobody reads it. */
export type Moved = 'moved' | 'no note' | 'nothing to move' | 'held by another' | 'folder again' | 'could not ask';
/** Moves the files of this computer to the new place, all with one new name for their folder. `hold`: what a service holds as long as it runs. `note`: what whoever opens the old name reads. */
export async function moveHome(home: string, { hold, note, rest }: { hold: string; note: string; rest?: () => Promise<void> }): Promise<Moved> {
  const [old, config, data] = [folderOf('old', ''), folderOf('new', 'computer.json'), folderOf('new', '')].map((path) => atHome(home, path)) as [string, string, string];
  const left = join(data, 'computer.json');
  let came: Moved = 'nothing to move';
  try {
    if (await placeNow(home) === 'old') {
      if (await liesAt(old) !== 'folder') return 'could not ask';
      const done = await alone(join(old, hold), async () => {
        for (const name of SETTINGS) {
          const what = await bytesOf(join(old, name));
          if (what !== null && await replaceFile(join(config, name), what) !== 'written') return 'could not ask' as const;
        }
        await makeAbove(data);
        return renameFolder(old, data);
      }, rest);
      if (done !== 'renamed') return done === 'could not ask' ? done : 'held by another';
      came = 'moved';
    }
    if (await liesAt(left) === 'file') {
      /** Written over whatever file is there, for an earlier start may have left half of it. */
      if (await liesAt(old) !== 'folder' && await replaceFile(old, note) !== 'written') return 'no note';
      await dropFile(join(data, 'wording.json'));
      await dropFile(left);
    }
    return await placeNow(home) === 'new' && await liesAt(old) === 'folder' ? 'folder again' : came;
  } catch {
    if (await placeNow(home) !== 'new') return 'could not ask';
    return await liesAt(old) === 'nothing' ? 'no note' : came;
  }
}
