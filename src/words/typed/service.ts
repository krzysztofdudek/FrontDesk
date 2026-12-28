import { installedAgain } from './computer.ts';

export { logged as copies } from './copies.ts';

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
  'no-network': 'has to be the private network in which the address of the page lies, such as example.com for desk.example.com, and localhost for http://localhost',
  'one-word': 'has to be a name with a dot in it, such as example.com, for browsers make no key for a name of one word',
  'only-one': 'is one computer too many: a page at http://localhost is for the one computer on which it stands',
  'no-port': 'has to be a port of this computer, from 1 to 65535',
  'other-port': 'has to be the port in "address": at http://localhost the browser comes to the desk itself',
  'no-number': 'has to be the number of the first question of this area, a whole one from 1 on',
  'no-computer-key': 'has to be the key of that computer as "front-desk status" prints it there',
  'no-key': 'has to be the public half of a key with which a person signs here, with its id',
  'other-site': 'names another site than "network". A key opens only the page for whose name it was made',
  'no-hour': 'has to be a moment such as 2026-12-01T08:00:00Z',
  'no-program': 'has to be the name of a program of this computer, or the whole path to it',
  'no-device': 'has to be "phone", "tablet", "computer" or "usb"',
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
type Misfit = { why: 'no-key' | 'no-key-yet' | 'new-key' | 'left-out' | 'other-key' | 'other-person' | 'other-address' | 'replaced'; person: string; key: string; before: string };
const MISFIT: Readonly<Record<Misfit['why'], (one: Misfit) => string>> = {
  'no-key': ({ person }) => `${person} runs the page and has no key that opens it at this address, so nobody could come in. Keys come in at the first start alone: put one under "keys", or name this computer in "first_keys" and type front-desk first-key`,
  'no-key-yet': ({ person }) => `${person} runs the page and has no key that opens it, so nobody can come in yet. front-desk first-key, typed on a computer that "first_keys" names, lets one in`,
  'new-key': ({ person, key }) => `the key "${key}" of ${person} was not there at the first start of this desk, and none comes in later, so it opens nothing. Take it out again, and add the device on the page: More, Your keys, Add a device`,
  'left-out': ({ person, key }) => `the key "${key}" of ${person} is missing, and would open the page all the same. Put it back, and remove it on the page: More, Your keys`,
  'other-key': ({ person, key }) => `the key "${key}" of ${person} has another public half than at the first start of this desk. Put the first one back`,
  'other-person': ({ person, key, before }) => `the key "${key}" stands under ${person} and belongs to ${before} since the first start of this desk. Write ${before} again`,
  'other-address': ({ person, before }) => `the keys of ${person} came in for ${before} and open no other page. Write that address again. To move the page for good, start it there once more and type front-desk first-key --again on a computer that "first_keys" names, which ends all keys of whoever runs the page. Then write the new address, start it, and type front-desk first-key`,
  replaced: ({ person, before }) => `${before} is no longer named, and ${person} is new. If that is the same person, write ${before} again. If it is somebody else, name both and start the desk once, and then take ${before} out`,
};
/** With the first two the desk begins. The next two are mended in the settings, and never by a new folder. */
const [GOES_ON, MENDED] = [['no-key-yet', 'new-key'], ['no-key', 'replaced']];
const ANEW = 'A desk that holds no questions yet can begin anew in an empty folder.';
/** `line`: where it stands in the file. */
export const misfit = (file: string, line: number, one: Misfit) => `${file}, line ${line}: ${MISFIT[one.why](one)}. ${GOES_ON.includes(one.why) ? '' : MENDED.includes(one.why) ? STOPPED : `${ANEW} ${STOPPED}`}`.trim();
/** A key in the settings of the desk that it passed over at its last start. */
export const keyAdded = (folder: string | null, { person, key, line }: { person: string; key: string; line: number }) => `${misfit(`${folder}/desk.json`, line, { why: 'new-key', person, key, before: '' })} This stands here until the service of the desk starts again.`;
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
export const noFile = (file: string) => `There is no ${file} with a "server", so this service brings no letters and compares no page.`;
/** Without a version no copy can say which program has read it back. */
export const noVersion = 'The files of this version cannot be read, so this service fetches no copy of the desk.';
export const noCopier = (file: string) => `Another service fetches the copies of the desk already, or nobody can tell: ${file} is held.`;
export const badFile = (file: string, field: string | null) => `${file} is bad${field === null ? '' : ` at "${field}"`}: no letters are brought and no page is compared. front-desk status says more.`;

const TROUBLE: Readonly<Record<string, string>> = {
  'no-desk': 'this computer cannot say who it is, or knows no desk. front-desk status says more',
  'no-lock': 'nobody can tell whether another carrier runs here',
  'another-writer': 'another carrier runs here already',
  'no-answer': 'the desk does not answer',
  'closed-list': 'keys.jsonl cannot be read or written',
  'damaged-list': 'keys.jsonl holds a line that nobody can read',
  'no-memory': 'asked.jsonl, worded.jsonl, brought.jsonl or not-theirs.jsonl cannot be read or written',
  'closed-threads': 'T3 cannot be reached. This service finds no program t3 on its path, or cannot read ~/.t3/userdata',
  'not-taken': 'T3 refused a letter',
  'other-lead': 'the desk names another thread as the one that coordinates the area than "coordinator" in ~/.config/front-desk/computer.json, or only one of the two names one, so the talk with it rests',
  'closed-talk': 'nobody can read in ~/.t3/userdata what is said in the thread that coordinates the area, so the talk with it rests. T3 may be newer than this program',
  'no-asker': 'a letter came for a question that this computer never asked',
  'no-doubts': 'doubts.json cannot be read or written, so no consent counts here',
  'no-room': 'the disk of this computer is full',
};
const said = (trouble: string) => TROUBLE[trouble] ?? trouble;
export const letters = (trouble: string | null) => trouble === null ? 'Letters come to the threads of this computer.' : `No letters, or not all: ${said(trouble)}.`;
export const compares = (does: boolean, trouble: string | null, again: Parameters<typeof installedAgain>[0] | null = null) => trouble !== null ? `The page is not compared: ${said(trouble)}.` : again !== null ? installedAgain(again) : does ? 'The page is compared with the one that this computer knows.' : 'Nobody compares the page, for no other computer is here.';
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
