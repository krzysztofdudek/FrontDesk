import { when, type Files } from './answers.ts';

type About = { of: string; line: number | null; sha256: string | null; name: string | null; item: number | null };
type Lacks = { sha256: string; name: string | null; item: number | null; /** The hour of the last copy that has it, or null. */ copy: string | null };
type Kept = { count: number; held: string | null; tried: string | null; why: string | null; about: About | null; folder: string; desk: string | null; /** The name by which the desk knows this computer. */ computer: string | null; lacks: readonly Lacks[]; more: number; file: Files };

const fileOf = (of: string) => of === 'settings' ? 'desk.json' : `${of}.jsonl`;
/** Where one thing was wrong. A question may name the file without a name that anybody can read here. */
const whichFile = ({ name, item }: Pick<About, 'name' | 'item'>) => `the file ${name === null ? 'without a name' : `"${name}"`} ${item === null ? 'of the talk' : `of question ${item}`}`;
const AGAIN = 'This computer tries again every hour.';
const WHY: Readonly<Record<string, (one: Kept) => string>> = {
  'no-folder': ({ folder }) => `${folder} is not there. Is its disk plugged in?`,
  'closed-folder': ({ folder }) => `nobody can read or write in ${folder}. It has to belong to the account of Front Desk.`,
  'no-room': ({ folder }) => `less than 5 GB would stay free on the disk of ${folder}. Make room there, or name another folder. ${AGAIN}`,
  'no-desk': ({ tried }) => `the desk gave none when it was asked last, ${when(tried ?? '')}. This computer asks again every ten minutes.`,
  'not-yours': ({ computer }) => `the desk gives this computer none. In its desk.json "copies" has to be "${computer}", and its service has to start again after that.`,
  'other-version': () => 'the desk and this computer are of versions that do not understand each other. Bring both to the same one.',
  changes: () => `the desk wrote one of its files anew each time that it was read. ${AGAIN}`,
  'wrong-sum': ({ about, folder }) => about?.of === 'file'
    ? `${whichFile(about)} is damaged on the disk of the desk, and no copy counts until that is mended. On the computer of the desk it is what begins with ${about.sha256} in the folder "files". Put the right one there. When nobody has it any more, move the damaged one to another place, and the copies go on without it. From then on it counts as missing.`
    : `${about === null ? 'something' : fileOf(about.of)} did not come back from ${folder} as it was written. That disk may be failing. ${AGAIN}`,
  damaged: ({ about }) => `${about?.line == null ? '' : `line ${about.line} of `}${fileOf(about?.of ?? 'settings')} on the computer of the desk cannot be read. Somebody has to mend it there. ${AGAIN}`,
  misfit: () => 'the desk.json of the desk does not fit its people and their keys, so no desk would start with it. Somebody has to put back what was changed there.',
  'fewer-lines': ({ about, folder }) => `${fileOf(about?.of ?? 'questions')} on the computer of the desk has fewer lines than in the last good copy, so somebody took some out, or its disk lost them. All good copies stay until somebody has looked. When it was meant, move the older copies in ${folder} to another place, and the next one counts.`,
  'old-desk': () => `the desk that answers now is older than the one that went back to a copy. Most likely the old computer runs again: end the desk there. ${AGAIN}`,
  'not-yet': () => 'the service on this computer has not tried yet. It does so within ten minutes after it starts.',
  gone: ({ folder }) => `it does not lie in ${folder} any more. This computer fetches a new one within ten minutes.`,
  'no-service': ({ tried }) => `the service on this computer tried last ${when(tried ?? '')}. Is it running?`,
  unknown: ({ file }) => `${file('copies.json')}, which says what came of the last try, cannot be read.`,
  'own-desk': ({ file }) => `the desk runs on this computer itself, and a copy beside it would be lost with it. Take "copies" out of ${file('computer.json')} here, and let another computer keep them.`,
};
/** What stands under every good copy: Front Desk opens what it writes to one account alone, and some disks keep no such rule. */
const FOR_ALL = 'On a disk that knows no accounts, such as most sticks, everybody on this computer can read them.';
const capital = (text: string) => `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;
/** The files that are missing at the desk, each with the copy that still has it. */
function missing({ lacks, more, folder }: Pick<Kept, 'lacks' | 'more' | 'folder'>): readonly string[] {
  if (lacks.length === 0) return [];
  const each = lacks.map((one) => `${capital(whichFile(one))} is missing on the computer of the desk. ${one.copy === null
    ? 'No copy here has it.'
    : `The copy of ${when(one.copy)} still has it, until 14 newer ones lie here: copy what begins with ${one.sha256} in ${folder}/files into the folder "files" of the desk.`}`);
  return [...each, ...more > 0 ? [`And ${more} more.`] : [], 'These lines stay until a new copy finds each file at the desk again. One is made each day.'];
}
/** How it stands with the copies of the desk that this computer keeps. */
export function copies(one: Kept): string {
  const desk = `the desk${one.desk === null ? '' : ` "${one.desk}"`}`;
  if (one.why === null) return `This computer keeps ${one.count === 1 ? '1 copy' : `${one.count} copies`} of ${desk} in ${one.folder}. The last one is of ${when(one.held ?? '')} and was read back whole.\n${[...missing(one), FOR_ALL].join('\n')}`;
  const says = WHY[one.why] ?? (() => `${one.why}.`);
  return `No copy of ${desk} ${one.held === null ? 'yet' : `since ${when(one.held)}`}: ${[says(one), ...missing(one)].join('\n')}`;
}
/** The same in one line for the log of the service, once at each change. */
export const logged = (one: Pick<Kept, 'held' | 'why' | 'about' | 'tried' | 'folder' | 'desk' | 'computer' | 'file'>) => copies({ ...one, count: 1, lacks: [], more: 0 }).split('\n')[0]?.replace(/^This computer keeps 1 copy/, 'This computer keeps copies') ?? '';
