import type { Bad, NoKey, Where } from './said.ts';
import { stopping, when, type Files } from './answers.ts';

const CHAT = 'Until then ask in the chat.';
const SPELLED = 'https, the name, the port when it is not the usual one, and nothing behind it, such as https://desk.example.com, or http://localhost and its port when the desk is on this computer and serves no other';

const WRONG: Readonly<Record<Bad['why'], (field: string) => string>> = {
  'no-json': () => 'it is not JSON',
  'no-object': (field) => field ? `"${field}" has to be an object with its fields in braces` : 'it has to be one object in braces',
  missing: (field) => `"${field}" is missing`,
  'unknown-form': () => '"form" is not 1, and this version reads no other. When a newer Front Desk wrote the file, bring this computer that version',
  'no-address': (field) => `"${field}" has to be the address of the desk: ${SPELLED}`,
  'no-path': (field) => `"${field}" has to be a whole path, from / or from ~/`,
  'no-name': (field) => `"${field}" has to be the name of this computer, on one line, in at most 60 characters`,
  'no-network-name': (field) => `"${field}" has to be the name of the private network, in small letters, such as example.com, or localhost for a desk at http://localhost`,
  'no-pages': (field) => `"${field}" has to be a list of at least one address of the page: ${SPELLED}`,
  'not-alone': (field) => `"${field}" has to be the one address in "server", for a page at http://localhost belongs to a desk that has no other`,
  'no-desk-name': (field) => `"${field}" has to be the name of the desk as front-desk status says it, on one line`,
  'no-area-name': (field) => `"${field}" has to be the name of the area as the desk knows it, on one line, in at most 60 characters`,
  'no-ending': (field) => `"${field}" has to be how the titles of the threads end that stay, those of leads, such as " • Lead"`,
  'no-title': (field) => `"${field}" has to be the whole title of the thread that coordinates the area, on one line, in at most 120 characters`,
  'no-folder': (field) => `"${field}" has to be the whole path of a folder, from / or from ~/, in letters, digits, spaces and . _ - ~ ' ( ) [ ] & + ,`,
};
export const bothPlaces = (places: { old: string; new: string }) => `${places.old} and ${places.new} both hold the settings of this computer, and nobody knows which are newer. Nothing is asked, brought or used here until somebody has moved one of them away.`;
/** Where the questions of this computer go. */
export const placeOf = (file: Files, where: Where) => {
  const FILE = file('computer.json');
  switch (where.is) {
    case 'desk': return `${where.computer.name}: questions go to ${where.computer.server.address}.`;
    case 'no-server': return `This computer has no desk: ${FILE} names no "server". Questions stay in the chat.`;
    case 'no-file': return `This computer has no desk: there is no ${FILE}. Questions stay in the chat.`;
    case 'closed-file': return `${FILE} is there and cannot be opened, so nobody knows where questions go. Whoever set this computer up has to give this account the right to read it. ${CHAT}`;
    case 'bad-file': return `${FILE} is bad: ${WRONG[where.bad.why](where.bad.field ?? '')}. Whoever set this computer up has to mend it; no question leaves before that. ${CHAT}`;
  }
};
const NO_ANSWER = 'so no answer counts on this computer: front-desk show and front-desk use say no to every one.';
const lacks = (FILE: string) => [
  `Warning: ${FILE} names no "desk", ${NO_ANSWER}`,
  `Warning: ${FILE} names no "area", ${NO_ANSWER}`,
  `Warning: ${FILE} names no "lasting", so no thread here is the lead of a project: each question has to name its project, and no lead is told when it asks in the wrong place.`,
] as const;
/** What this computer can do only with the fields that asking does without. */
export function lacking(file: Files, computer: { desk: string | null; area: string | null; lasting: string | null }): string {
  const [noDesk, noArea, noLasting] = lacks(file('computer.json'));
  return [computer.desk === null && noDesk, computer.area === null && noArea, computer.lasting === null && noLasting].filter((one) => one !== false).join('\n');
}
export const agentsShown = (open: number | null, read: string | null) => open === null ? 'The page may talk with the agents of this computer, and nobody can look into their threads now.' : `The page may talk with the agents of this computer: ${open} open ${open === 1 ? 'thread' : 'threads'}, ${read === null ? 'not read for the page yet' : `last read at ${read}`}.`;
export const agentsNotShown = (file: string) => `The page does not talk with the agents of this computer. "talks": true in ${file} lets it.`;
/** The one thread here with which the page talks. */
export const talksWith = (title: string) => `The page talks with the thread "${title}" on this computer.`;
/** Why nobody hears the desk, and who can mend that. */
export const unheard = (file: Files, address: string, why: 'no such name' | 'unknown certificate' | 'could not ask') => {
  switch (why) {
    case 'no such name': return `This computer finds nothing on the network with the name ${new URL(address).hostname}, so it cannot reach the desk. See whether "server" in ${file('computer.json')} is spelled right, and whether this computer is in the private network now. ${CHAT}`;
    case 'unknown certificate': return `Something answers at ${address}, and its certificate does not prove to this computer that it is the desk, so nothing is sent there. Most likely the web server vouches for itself, as Caddy does with "tls internal", and this computer does not have the root of its authority: put that file here, and name it in NODE_EXTRA_CA_CERTS, in this terminal and for the service. If it does, the time of the certificate is over, or it is for another name. Whoever runs the desk has to look. ${CHAT}`;
    case 'could not ask': return `The desk at ${address} does not answer. Ask in the chat until it does.`;
  }
};
export const answers = 'The desk answers.';
/** The desk names itself, or the area of this computer, otherwise than the file, so no answer of it would count here. */
export const otherDesk = (file: Files, what: 'desk' | 'area', named: string, says: string) => `${file('computer.json')} names the ${what} "${named}", and the desk there ${what === 'desk' ? 'calls itself' : 'counts this computer to the area'} "${says}". Until they are the same, no answer counts here. Whoever set this computer up has to look which of the two is right.`;
export const clocksApart = (minutes: number) => `The clock of this computer and that of the desk are ${minutes} minutes apart, and beyond 5 the desk takes nothing from here. Ask in the chat until one of them is set right.`;
/** A field that nobody knows harms nothing, and is mostly a misspelt one. */
export const passedOver = (file: Files, names: readonly string[]) => `Warning: ${file('computer.json')} holds ${names.map((name) => JSON.stringify(name)).join(', ')}, which this version does not know and passes over. See whether it is misspelt.`;

const NO_KEY: Readonly<Record<NoKey, (file: string) => string>> = {
  'nothing there': (file) => `This computer has no key: there is no ${file}. Make one with: front-desk key`,
  'open to others': (file) => `The key in ${file} can be read by other accounts, so it is not used. When nobody has read it: chmod 600 ${file}`,
  'no key': (file) => `${file} holds no key that this version can use. Move the file away and make a new one with: front-desk key. The desk then has to be told the new one.`,
  'could not ask': (file) => `${file} cannot be opened, so this computer cannot say who it is. Whoever set it up has to give this account the right to read it.`,
};
export const keyOf = (key: { public: string } | NoKey, file: string) => typeof key === 'string' ? NO_KEY[key](file) : `The key of this computer, as the desk has to know it: ${key.public}`;
export const keyMade = (file: string) => `Made a key in ${file}, for this account alone.`;
export const noRoom = (file: string) => `There is no room on the disk for ${file}, so no key was made. Make room and type the same again.`;
export const notWritten = (file: string) => `${file} could not be written, so no key was made. See whether this account may write there and type the same again.`;
/** What only whoever carries the letters here can say, by the word it wrote down. */
const NO_LETTERS: Readonly<Record<string, string>> = {
  'closed-threads': 'the service finds no program t3 on its path, or cannot read ~/.t3/userdata. Whoever set it up has to mend that',
  'not-taken': 'T3 refused a letter. The log of the service says more',
};
/** What stops only the talk with the coordinator. */
const noTalkBy = (file: Files): Readonly<Record<string, string>> => ({
  'other-lead': `the desk names another thread as the one that coordinates the area than "coordinator" in ${file('computer.json')}, or only one of the two names one. Whoever set them up has to make them the same`,
  'closed-talk': 'nobody can read in ~/.t3/userdata what is said there. T3 may be newer than this program',
});
export const noLetters = (file: Files, { trouble, since }: { trouble: string | null; since: string | null }) => trouble === null ? null
  : Object.hasOwn(noTalkBy(file), trouble) ? `${since === null ? 'No' : `Since ${when(since)} no`} word goes between the page and the thread that coordinates the area: ${noTalkBy(file)[trouble]}.`
  : !Object.hasOwn(NO_LETTERS, trouble) ? null
  : `${since === null ? 'No' : `Since ${when(since)} no`} answer comes into a thread of this computer: ${NO_LETTERS[trouble]}. What was answered: front-desk show <number>`;
/** Nothing in the file names a thread of T3, so a T3 that nobody finds is no fault here. */
export const fetches = (file: Files) => `No answer comes into a thread of this computer, for ${file('computer.json')} names none of T3 Code. Whoever asks waits for the answer: front-desk wait <number>. If T3 Code is used here, ${NO_LETTERS['closed-threads']}.`;
/** What the command sees by itself of why the letters stay lying. */
export const stopped = (file: Files, { why, since }: { why: string; since: string | null }) => `${since === null ? '' : `Since ${when(since)} `}${stopping(file, why)}. What was answered: front-desk show <number>`.replace(/^n/, 'N');
type Copy = { is: 'none' } | { is: 'unknown'; why: 'closed' | 'damaged' | 'ahead' } | { is: 'failed' | 'old' | 'holds'; tried: string; copied: string | null; where: string };
const UNKNOWN = { closed: 'cannot be read', damaged: 'holds something that this version cannot read', ahead: 'names a moment that has not come yet' } as const;
const GOES_ON = 'Questions go out all the same.';
/** How it stands with the daily copy, on the computer of the desk alone. `folder`: that of the desk, or null when this computer cannot read where it is. `keeper`: the computer that its settings name for the copy. */
export const copy = (file: Files, folder: string | null, one: Copy, keeper: string | null) => {
  const looks = keeper === null ? 'Whoever makes it has to look.' : `front-desk status on ${keeper} says why.`;
  if (one.is === 'none' && keeper !== null) return `Nobody has told this desk of a copy, though ${folder}/desk.json names "${keeper}" for it. ${looks} ${GOES_ON}`;
  if (one.is === 'none') return `Nobody has told this desk of a copy, so everything it keeps lies in one folder, ${folder}, and goes with it. How another computer keeps one: docs/a-desk-of-your-own.md, "Copy your desk".`;
  if (one.is === 'unknown') return `Nobody knows whether the copy of this desk holds: ${folder === null ? `${file('beside.json')}, which says where the desk is,` : `${folder}/copied.json`} ${UNKNOWN[one.why]}. ${folder === null ? 'The service of the desk writes it anew when it starts again.' : keeper === null ? 'Whoever makes the copy has to look.' : looks} ${GOES_ON}`;
  const last = one.copied === null ? 'None has held yet.' : `The last one that held was begun ${when(one.copied)}`;
  if (one.is === 'holds') return `The desk has a copy: ${last.replace(/^T/, 't')} and lies at "${one.where}".`;
  const lies = one.copied === null ? `${last} It should lie at "${one.where}".` : `${last}${one.is === 'old' ? ', more than two days ago' : ''}, and should lie at "${one.where}".`;
  return `${one.is === 'old' ? 'The copy of this desk is too old.' : `The copy of this desk failed ${when(one.tried)}.`} ${lies} ${looks} ${GOES_ON}`;
};
