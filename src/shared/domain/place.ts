/** Where the files of a computer lie. No other file names either place (architecture 9). */
const OLD = '~/.config/front-desk';
const NEW = '~/.oma/front-desk';
/** These two are what somebody set, and everything else is what the program wrote. */
export const SETTINGS: readonly string[] = ['computer.json', 'wording.json'];
const [CONFIG, DATA] = [`${NEW}/config`, `${NEW}/data/computer`];

/** The two places as a sentence names each as a whole. */
export const HOMES = { old: OLD, new: NEW };
/** Whether this is the one folder that may be missing before this computer has a key, for making the key makes it. */
export const isMadeByTheKey = (folder: string, home: string | null): boolean => [`${NEW}/data`, ...home === null ? [] : [`${home}${NEW.slice(1)}/data`]].includes(folder);

/** What lies under a name. `link` leads to a folder. Only `nothing` says that something is not there. */
export type Lies = 'nothing' | 'folder' | 'link' | 'file' | 'could not ask';
export type Place = 'old' | 'new' | 'both' | 'could not ask';

/** Which place counts. `oldSettings`: there is a `computer.json` at the old one. `moved`: what lies where the files have moved to. */
export function placeOf({ old, oldSettings, moved }: { old: Lies; oldSettings: boolean; moved: Lies }): Place {
  if (old === 'could not ask' || moved === 'could not ask' || moved === 'file') return 'could not ask';
  const isOld = old === 'folder' || old === 'link';
  if (moved === 'nothing') return isOld ? 'old' : 'new';
  return isOld && oldSettings ? 'both' : 'new';
}

/** The folder of one file, from `~/` on. While no place counts, the old one is named. */
export const folderOf = (place: Place, file: string): string => place !== 'new' ? OLD : SETTINGS.includes(file) ? CONFIG : DATA;

/** A file as a sentence names it. Without a name it is the folder of what the program writes. */
export const namedIn = (place: Place, file: string): string => file === '' ? folderOf(place, file) : `${folderOf(place, file)}/${file}`;

/**
 * A path as it was written, led to the place that counts, whichever of the two it names. Every other path stays as it is.
 * It is written from `~/` on, or whole when the home of this account is said.
 */
export function pathIn(place: Place, written: string, home: string | null = null): string {
  if (place !== 'old' && place !== 'new') return written;
  const isWhole = home !== null && written.startsWith(`${home}/`);
  const short = isWhole ? `~${written.slice(home.length)}` : written;
  const from = [OLD, CONFIG, DATA].find((folder) => short === folder || short.startsWith(`${folder}/`));
  if (from === undefined) return written;
  const rest = short.slice(from.length + 1);
  const file = rest.split('/')[0] ?? '';
  const folder = from === CONFIG && rest === '' && place === 'new' ? CONFIG : folderOf(place, file);
  const led = rest === '' ? folder : `${folder}/${rest}`;
  return isWhole ? `${home}${led.slice(1)}` : led;
}
