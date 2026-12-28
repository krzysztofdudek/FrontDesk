const [HOW, HERE] = [
  'front-desk setup --desk <address> --name <name of this computer>, with --area <name> when it is not Home, --called <name of the desk> when that is not the first part of the address, and --network <name> when it is not the rest of it',
  'front-desk setup <folder> --person <name> on the computer of the desk, with --port <port> when it is not 4600, and --computer <name>=<key>@<area> for each other computer, as that one printed it, and --no-page-for <address>... or nobody for the computers that must not see the page',
];
/** What was typed makes neither of the two files. */
export const noSetup = `It is typed in one of two ways. On each computer: ${HOW}. Then ${HERE}. Nothing was written.`;

const ODD: Readonly<Record<string, string>> = {
  'server.address': '--desk has to be the address of the page: https, the name, the port when it is not the usual one, and nothing behind it. For a desk that serves this computer alone it is http://localhost:<port>',
  name: '--name has to be the name of this computer, on one line, in at most 60 characters',
  area: '--area has to be the name of the area, on one line, in at most 60 characters',
  desk: '--called has to be the name of the desk, on one line, in at most 120 characters',
  network: 'The network has to be a name of at least two parts in which the address of the page lies, such as example.com for desk.example.com. Browsers make no key for a name of one part. Name it with --network. Only http://localhost:<port> has no other than localhost',
};
export const oddSetup = (field: string) => `${ODD[field] ?? `"${field}" cannot be so`}. Nothing was written.`;
/** `why` is the word of the form for the settings of the desk, in its own sentence. */
export const oddDesk = (field: string, why: string) => `This makes no settings of a desk: "${field}" ${why}. Nothing was written.`;

/** Somebody set this up before, and nobody knows here what else hangs on it. */
export const thereAlready = (file: string) => `${file} is there already and says something else, so it was left as it is. To begin anew, move it away and type the same again.`;
export const notThere = (file: string) => `${file} could not be read or written, so nobody knows whether anything lies there. See whether this account may write there and type the same again.`;
export const noRoom = (file: string) => `There is no room on the disk for ${file}. Make room and type the same again.`;

type Its = { /** Where `computer.json` lies. */ file: string; name: string; area: string; desk: string; address: string; key: string };
/** The line in which the desk hears of this computer, as somebody types it on the other one. */
const lineOf = ({ name, key, area }: Pick<Its, 'name' | 'key' | 'area'>) => `--computer "${name}=${key}@${area}"`;
const computerAlone = (its: Its) => `${its.file} says now: this computer is "${its.name}" in the area "${its.area}", and its questions go to ${its.address}, the desk "${its.desk}", which serves this computer alone.
That is for a computer that one person uses: whoever else has an account on it could show another page there while the desk is off.

Next, on this computer:
  front-desk setup <folder> --person <name>`;
const isAlone = ({ address }: Pick<Its, 'address'>) => new URL(address).hostname === 'localhost';
export const computerSame = (its: Its) => [
  `${its.file} says that already, and nothing was changed.`,
  ...isAlone(its) ? [] : [`For the computer of the desk: ${lineOf(its)}`],
].join('\n');
export const computerSet = (its: Its) => isAlone(its) ? computerAlone(its) : `${its.file} says now: this computer is "${its.name}" in the area "${its.area}", and its questions go to ${its.address}, the desk "${its.desk}".

Next, the same on every other computer where agents work, that of the desk too. Then, on that of the desk, with one --computer for each other one:
  front-desk setup <folder> --person <name> ${lineOf(its)}
On that of the desk itself leave its own out.`;
const stepsAlone = (folder: string, address: string) => `1. Start the desk: front-desk-service ${folder}
   Let it start with the computer and stay on. While it is off, nobody should open that address.
2. Open ${address} in a browser of this computer. No phone and no other computer reaches it.`;
export const noArea = (name: string) => `The line of "${name}" names no area. Type it whole, as front-desk setup printed it on that computer: --computer "<name>=<key>@<area>". Nothing was written.`;
export const changedLine = (is: boolean) => `Changed: ${is ? 'yes' : 'no'}`;
export const noAddress = (word: string) => `"${word}" is no address of a device. --no-page-for takes the addresses of computers in the network, or the word nobody alone. Nothing was written.`;
type Row = { name: string; first: number };
const listed = (names: readonly string[]) => names.map((one) => `"${one}"`).join(', ').replace(/, ([^,]*)$/, ' and $1');
const areasNow = (all: readonly string[], begun: readonly Row[]) => begun.length === 0 ? [] : [`This desk has ${all.length} areas now, ${listed(all)}, and the computers of one learn nothing of the other. ${begun.map(({ name, first }) => `The questions of "${name}" begin at ${first}.`).join(' ')}`];
/** No desk can be written before this computer knows which one it is. */
export const firstTheComputer = (file: string) => `The settings of the desk take its address and its name from ${file}, and that lacks one of them, or "area". First: ${HOW}.`;
export const deskSet = ({ file, folder, desk, address, port, computers, areas, person }: { file: string; folder: string; desk: string; address: string; port: number; computers: readonly string[]; areas: readonly Row[]; person: string }) => `${file} says now: the desk "${desk}" at ${address} listens on port ${port} of this computer and takes questions from ${computers.join(', ')}. ${person} runs the page.${areasNow(areas.map(({ name }) => name), areas.slice(1)).map((one) => `\n${one}`).join('')}

Next:
${new URL(address).hostname === 'localhost' ? stepsAlone(folder, address) : `1. Put a web server with a certificate for ${new URL(address).hostname} in front of port ${port}. It has to write the address of the device into X-Forwarded-For, as Caddy does by itself.
2. Start the desk: front-desk-service ${folder}
3. On each other computer: front-desk-service.
4. Let one of them keep a copy of the desk: docs/a-desk-of-your-own.md, "Copy your desk".
A computer that comes later: type this line again with its --computer, and start the desk again.`}`;

export const deskSame = (file: string) => `${file} says that already, and nothing was changed.`;
type Change = { is: 'added'; name: string; area: string } | { is: 'key'; name: string } | { is: 'gone'; name: string } | { is: 'port'; port: number } | { is: 'shut'; list: readonly string[] };
const addresses = (list: readonly string[]) => list.length === 0 ? '[]' : list.join(', ');
const DONE = (one: Change) => one.is === 'added' ? `"${one.name}" is in it now, in the area "${one.area}".` : one.is === 'key' ? `"${one.name}" has a new key there.` : one.is === 'gone' ? `"${one.name}" is taken out.` : one.is === 'port' ? `The desk listens on port ${one.port} now.` : `"no_page_for" is ${addresses(one.list)} now.`;
export function deskChanged({ file, changes, areas, all, unlisted }: { file: string; changes: readonly Change[]; areas: readonly Row[]; all: readonly string[]; unlisted: readonly string[] }) {
  const [first] = changes;
  const what = changes.length === 1 && first?.is === 'added' ? [`${file} has "${first.name}" now, in the area "${first.area}". Nothing else in it was changed.`] : [`${file} was changed:`, ...changes.map((one) => `- ${DONE(one)}`), 'Nothing else in it was changed.'];
  return [...what, ...areasNow(all, areas), ...unlisted.length === 0 ? [] : [`The page opens for nobody until "no_page_for" stands there: the addresses of ${listed(unlisted)} in the network, or [] when ${unlisted.length === 1 ? 'it' : 'they'} may see the page.`], 'Start the desk again, for it reads this file only then.'].join('\n');
}
type Differs = { is: 'key'; name: string } | { is: 'area'; name: string; there: string; typed: string } | { is: 'port'; there: number; typed: number } | { is: 'person'; there: string; typed: string } | { is: 'held'; name: string; at: string } | { is: 'shut'; there: readonly string[] };
const BY_HAND = 'Only somebody\'s hand changes that.';
function differs(one: Differs): string {
  switch (one.is) {
    case 'key': return `"${one.name}" has another key there.`;
    case 'port': return `It has port ${one.there}, and the line says ${one.typed}.`;
    case 'area': return `"${one.name}" is in the area "${one.there}" there, and the line says "${one.typed}". ${BY_HAND}`;
    case 'person': return `${one.there} runs the page there, and the line names ${one.typed}. ${BY_HAND}`;
    case 'held': return `"${one.name}" stands under "${one.at}" there, so --exactly does not take it out. Take it out of there by hand first.`;
    case 'shut': return `"no_page_for" names ${addresses(one.there)} there, and the line says nobody.`;
  }
}
const WOULD = (one: Change) => one.is === 'key' ? `"${one.name}" gets this key` : one.is === 'gone' ? `"${one.name}" goes, for the line does not name it` : one.is === 'port' ? `the port becomes ${one.port}` : one.is === 'shut' ? `"no_page_for" becomes ${addresses(one.list)}` : `"${one.name}" comes in`;
export const deskDiffers = ({ file, list, would }: { file: string; list: readonly Differs[]; would: readonly Change[] | null }) => [
  `${file} says something else, and nothing was changed:`, ...list.map((one) => `- ${differs(one)}`),
  ...would === null ? [] : [`With --exactly the file says what this line says: ${would.map(WOULD).join(', and ')}.`],
].join('\n');
export const needsCopies = ({ keeper, area: { name, first } }: { keeper: string; area: Row }) => `"${keeper}" keeps the copies of this desk and would read "${name}" too. When it may, write { "name": ${JSON.stringify(name)}, "first": ${first} } into "areas" and type the same again.`;
export const needsPerson = ({ person, area }: { person: string; area: string }) => `${person} would not see the questions of "${area}". Write it into "areas" of ${person} and type the same again.`;
export const liesElsewhere = ({ folder, other }: { folder: string; other: string }) => `The desk of this computer lies in ${other} already, so no second one was written. To bring it here, end its service, type mv ${other} ${folder}, name ${folder} in the start of the service, and start it.`;
