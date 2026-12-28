
export { logged as copies } from './copies.ts';
export { bothPlaces } from './computer.ts';

type BadDesk = { why: string; field: string | null; line: number | null };

const SPELLED = 'https, the name, the port when it is not the usual one, and nothing behind it, such as https://desk.example.com:8443, or http://localhost and its port when the page is for this computer alone';
const WRONG: Readonly<Record<string, string>> = {
  'no-json': 'it is no JSON',
  'unknown-form': 'has to be 1, for this version reads no other form',
  'unknown-field': 'is a field that this version does not know. See whether it is misspelt',
  missing: 'is missing',
  'no-object': 'has to be an object with its fields in braces',
  'no-list': 'has to be a list in square brackets',
  'no-name': 'has to be a name on one line, in at most 60 characters',
  'no-address': `has to be the address of the page: ${SPELLED}`,
  'no-device-address': 'has to be the address of a device in the network, as the web server writes it: no name, no port, no range, and not the computer of the desk in itself',
  'only-one': 'is one computer too many: a page at http://localhost is for the one computer on which it stands',
  'no-port': 'has to be a port of this computer, from 1 to 65535',
  'other-port': 'has to be the port in "address": at http://localhost the browser comes to the desk itself',
  'no-number': 'has to be the number of the first question of this area, a whole one from 1 on',
  'no-computer-key': 'has to be the key of that computer as "front-desk status" prints it there',
  'no-program': 'has to be the name of a program of this computer, or the whole path to it',
  'no-yes-or-no': 'has to be true or false',
  twice: 'stands there twice',
  'unknown-computer': 'names a computer that is not in "computers"',
  'unknown-area': 'names an area that is not in "areas"',
  'other-area': 'names a computer of another area. An area is coordinated from one of its own',
  'not-one-runs-the-page': 'has to name one person, and no more, with "runs_the_page": true',
};
export const wrongWith = (why: string) => WRONG[why] ?? why;
const STOPPED = 'Nothing was started.';
export const badDesk = (file: string, { why, field, line }: BadDesk) => `${file}${line === null ? '' : `, line ${line}`}: ${field === null ? '' : `"${field}" `}${WRONG[why] ?? why}. ${STOPPED}`;
/** A row of numbers that somebody wrote too low. */
export const numberTaken = (file: string, line: number, area: string) => `${file}, line ${line}: the next number of "${area}" was given out in another area, so the desk takes no question there. Write a higher "first" there, above every number given out, and start the desk again. All else goes on.`;
/** A field that an earlier version asked for. */
export const passedOver = (file: string, line: number, name: string) => `${file}, line ${line}: "${name}" is of an earlier version, and this one passes over it. It can go.`;
export const portTaken = (port: number) => `Port ${port} of this computer is taken by another program. ${STOPPED}`;
export const noDesk = (file: string) => `There is no ${file}, so nobody knows which computers may ask here. ${STOPPED}`;
export const closedFile = (file: string) => `${file} is there and cannot be read. ${STOPPED}`;
export const otherService = (folder: string) => `Another service has ${folder} open. ${STOPPED}`;
export const noHold = (folder: string) => `Nobody can tell whether another service has ${folder} open. ${STOPPED}`;
/** Everything but `secrets/` is copied, so this is what a copy looks like. */
export const isCopy = (folder: string) => `${folder} holds questions or people and no key for the calls, so it is a copy, or somebody took secrets/calls.json away. A key that was ended after the copy would count again. ${STOPPED}`;
export const noCallKey = (folder: string) => `${folder}/secrets/calls.json cannot be read or written. ${STOPPED}`;
export const noBeside = (file: string) => `${file} could not be written, or it belongs to another desk, the one to which this computer brings its questions. So front-desk status here says nothing of this desk's copy.`;
export const isOpen = (name: string, address: string, port: number) => `The desk "${name}" is open at ${address}, on port ${port} of this computer.`;
export const noFile = (file: string) => `There is no ${file} with a "server", so this service brings no letters.`;
/** Without a version no copy can say which program has read it back. */
export const noVersion = 'The files of this version cannot be read, so this service fetches no copy of the desk.';
export const noCopier = (file: string) => `Another service fetches the copies of the desk already, or nobody can tell: ${file} is held.`;
export const badFile = (file: string, field: string | null) => `${file} is bad${field === null ? '' : ` at "${field}"`}: no letters are brought. front-desk status says more.`;

const TROUBLE: Readonly<Record<string, string>> = {
  'no-desk': 'this computer cannot say who it is, or knows no desk. front-desk status says more',
  'no-lock': 'nobody can tell whether another carrier runs here',
  'another-writer': 'another carrier runs here already',
  'no-answer': 'the desk does not answer',
  'no-memory': 'asked.jsonl or brought.jsonl cannot be read or written',
  'closed-threads': 'T3 cannot be reached. This service finds no program t3 on its path, or cannot read ~/.t3/userdata',
  'not-taken': 'T3 refused a letter',
  'closed-talk': 'nobody can read in ~/.t3/userdata what is said in the thread that coordinates the area, so the talk with it rests. T3 may be newer than this program',
  'no-asker': 'a letter came for a question that this computer never asked',
  'no-room': 'the disk of this computer is full',
};
const said = (trouble: string) => TROUBLE[trouble] ?? trouble;
const otherLead = (file: string) => `the desk names another thread as the one that coordinates the area than "coordinator" in ${file}, or only one of the two names one, so the talk with it rests`;
/** `file`: where `computer.json` lies. */
export const letters = (file: string, trouble: string | null) => trouble === null ? 'Letters come to the threads of this computer.' : `No letters, or not all: ${trouble === 'other-lead' ? otherLead(file) : said(trouble)}.`;
/** `why`: the word for the damage, with the number of the line where there is one. */
export const noTalk = (file: string, why: string) => `${file} ${why === 'cannot-read' ? 'cannot be read' : `holds something that nobody can read, in line ${why.split(':')[1] ?? '?'}`}. The desk runs without the talk and without its alarms, and writes nothing into this file. The questions and the answers go on. Mend the file and start the service again.`;
/** How it stands with the disk of the desk, once at each change. */
export const ROOM = {
  full: 'The disk of this computer is full. The desk takes no new question and no new answer until 200 MB are free, and the page says so.',
  short: 'Less than 5 GB are free on this computer. The desk takes no new file until there are more, and the page says so. Questions and answers without one still go.',
  closed: 'The folder of the desk cannot be written. The desk takes no new question and no new answer until it can, and the page says so.',
  enough: 'The disk takes everything again.',
} as const;
/** What came of calling a device, one line for each call. It names no device, no address and nothing of what the call was about. */
export const CALLED = {
  sent: 'Called a device: its service took the call.',
  open: 'Did not call a device: the page was open there.',
  refused: 'Did not reach a device: its service refused the call. It is called no more until notifications are turned on there again.',
  gone: 'Did not reach a device: its service knows it no more. It is off the list until notifications are turned on there again.',
  silent: 'Did not reach a device: its service gives no answer. It is tried again until it does.',
} as const;
export const ended = 'Ended.';

type Places = { old: string; whole: string; config: string; data: string };
const stay = ({ old }: Places) => `The files of this computer stay in ${old}, and all works as before:`;
/** What the service says when it starts of the move of the files of this computer. */
export const MOVE = {
  moved: ({ config, data }: Places) => `The files of this computer lie in ${config} and ${data} now.`,
  'no note': ({ old, config, data }: Places) => `The files of this computer lie in ${config} and ${data} now. Only the note under ${old} is missing, for it could not be written. The next start lays it.`,
  'held by another': (places: Places) => `${stay(places)} another service of this computer runs. End it and start this one again, and they move to ${places.whole}.`,
  'could not ask': (places: Places) => `${stay(places)} that is a link, or the folder could not get its new name. They need not move.`,
  'folder again': ({ old }: Places) => `${old} is a folder again: a program of an older version wrote there. Nothing in it is read. End that program, and move the folder away.`,
} as const;
/** What lies under the old name after the move. */
export const movedNote = ({ config, data }: Places) => `The files of Front Desk on this computer lie in ${config} and ${data} now. Nothing is written here. Version 0.1.9 finds them there too.\n`;

/** Why the page opens for nobody, or did not for a call. The command says the same as the log of the service. */
export const PAGE = {
  'no-list': (file: string, areas: number | null) => `The page opens for nobody: this desk has ${areas ?? 'several'} areas, and ${file} does not say which computers must not see it. Write "no_page_for" with their addresses in the network, or [] when all may. Then start the desk again.`,
  'no-address': () => 'The page did not open: the last call came without the address of its device, so nobody knows whether "no_page_for" names it. The web server in front of the desk has to write that address into X-Forwarded-For.',
} as const;
export const opensToo = ({ computer, area, from }: { computer: string; area: string; from: string }) => `The page opens on "${computer}" (area "${area}") too: it calls from ${from}, and "no_page_for" does not name that address. Add it, unless ${computer} may see the page.`;
/** A call that the desk was long at, by the name of its door and of what it asked for, and by no text and no address. `does` is null for a name that is none. */
export const slow = (door: string, does: string | null | undefined, ms: number) => `A call took ${(ms / 1000).toFixed(1)} s: ${door}${does === undefined ? '' : ` ${does ?? 'unknown'}`}.`;
