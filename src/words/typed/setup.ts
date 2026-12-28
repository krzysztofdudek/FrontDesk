const [COMPUTER, HOW, HERE] = [
  '~/.config/front-desk/computer.json',
  'front-desk setup --desk <address> --name <name of this computer>, with --area <name> when it is not Home, --called <name of the desk> when that is not the first part of the address, and --network <name> when it is not the rest of it',
  'front-desk setup <folder> --person <name> on the computer of the desk, with --port <port> when it is not 4600, and --computer <name>=<key>@<area> for each other computer, as that one printed it',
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

type Its = { name: string; area: string; desk: string; address: string; network: string; key: string };
/** The line in which the desk hears of this computer, as somebody types it on the other one. */
const lineOf = ({ name, key, area }: Pick<Its, 'name' | 'key' | 'area'>) => `--computer "${name}=${key}@${area}"`;
const computerAlone = (its: Its) => `${COMPUTER} says now: this computer is "${its.name}" in the area "${its.area}", and its questions go to ${its.address}, the desk "${its.desk}", which serves this computer alone.
That is for a computer that one person uses: whoever else has an account on it could show another page there while the desk is off.

Next, on this computer:
  front-desk setup <folder> --person <name>`;
export const computerSet = (its: Its) => its.network === 'localhost' ? computerAlone(its) : `${COMPUTER} says now: this computer is "${its.name}" in the area "${its.area}", and its questions go to ${its.address}, the desk "${its.desk}".
Every key of a person belongs to the name ${its.network}, so that one has to stay for good.

Next, the same on every other computer where agents work, that of the desk too. Then, on that of the desk, with one --computer for each other one:
  front-desk setup <folder> --person <name> ${lineOf(its)}
On that of the desk itself leave its own out.`;
const stepsAlone = (folder: string, address: string, person: string) => `1. Start the desk: front-desk-service ${folder}
   Let it start with the computer and stay on. While it is off, nobody should use their key at that address.
2. Let the first key of ${person} in: front-desk first-key
3. Open ${address} in a browser of this computer. No phone and no other computer reaches it.`;
/** A new desk has one area, and what is kept apart is never put into it without a word. */
export const otherArea = ({ name, area, own }: { name: string; area: string | null; own: string }) => `${area === null
  ? `The line of "${name}" names no area. Type it whole, as front-desk setup printed it on that computer: --computer "<name>=<key>@<area>".`
  : `"${name}" counts itself to the area "${area}", and a new desk has the one area "${own}", that of this computer. Set the desk up without "${name}", and then write "${area}" into "areas" of desk.json and that computer into "computers" by hand. When it belongs to "${own}" after all, move computer.json there away and set that computer up again with --area "${own}".`} Nothing was written.`;
/** No desk can be written before this computer knows which one it is. */
export const firstTheComputer = `The settings of the desk take its address and its name from ${COMPUTER}, and that lacks one of them, or "network", or "area". First: ${HOW}.`;
export const deskSet = ({ file, folder, desk, address, port, computers, person }: { file: string; folder: string; desk: string; address: string; port: number; computers: readonly string[]; person: string }) => `${file} says now: the desk "${desk}" at ${address} listens on port ${port} of this computer and takes questions from ${computers.join(', ')}. ${person} runs the page.

Next:
${new URL(address).hostname === 'localhost' ? stepsAlone(folder, address, person) : `1. Put a web server with a certificate for ${new URL(address).hostname} in front of port ${port}. It must add nothing to the page.
2. Start the desk: front-desk-service ${folder}
3. Let the first key of ${person} in: front-desk first-key
4. On each other computer: front-desk-service, and then front-desk trust with the 20 digits that the page shows.
5. Let one of them keep a copy of the desk: docs/a-desk-of-your-own.md, "Copy your desk".
A computer that comes later goes into "computers" of that file, and the desk is started again.`}`;
