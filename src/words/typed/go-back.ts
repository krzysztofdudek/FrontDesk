import { inFours, lines, when } from './answers.ts';

type Key = { typed: string; digits: string; person: string; device: string; name: string | null; used: string | null };
type Held = { copy: string; now: string; counts: { questions: number; answers: number; files: number }; keys: readonly Key[]; newer: string | null };
type Back = { copy: string; desk: string; begins: readonly { area: string; first: number }[]; back: readonly string[]; closed: readonly string[]; unused: readonly string[]; alone: readonly string[]; ended: readonly Key[]; noKey: string | null; stays: boolean };
/** What somebody typed: the folder of all copies, that of the new desk, and the name of this computer. */
type Typed = { root: string; folder: string; name: string };

const NOTHING = 'Nothing is written.';
export const noGoBack = `It takes the folder of the copies, the one for the desk, and the name that desk.json has for the computer of the desk: front-desk go-back /srv/copies/front-desk ~/desk --name <name>. ${NOTHING}`;
export const noKeys = `--keys takes the first digits of each key that stays, as they are printed without it, with commas between them, or none. ${NOTHING}`;

const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
const deviceOf = ({ name, device }: Key) => name ?? `${device.slice(0, 1).toUpperCase()}${device.slice(1)}`;
const keyOf = (one: Key) => `  ${inFours(one.typed)}  ${one.person}, ${deviceOf(one)}, ${one.used === null ? 'not used since it came in' : `last used ${one.used.slice(0, 10)}`}`;
/** As many as show how it is typed. All of them there would only be typed after it. */
const some = (keys: readonly Key[]) => [...new Set([keys[0], keys.at(-1)])].flatMap((one) => one ? [one.typed] : []).join(',');

/** What lies there, before anything is done. */
export const asks = ({ copy, now, counts, keys, newer }: Held) => lines(
  newer !== null && `The newest copy, of ${when(newer)}, is not whole, so this is an earlier one.`,
  `The copy of ${when(copy)} is whole: ${many(counts.questions, 'question')}, ${many(counts.answers, 'answer')}, ${many(counts.files, 'file')}. Nothing is written yet.`,
  `Here it is ${when(now)}. If not, set the clock first.`,
  ...keys.length === 0 ? ['No key opened the page then. Type the same with --keys none.'] : [
    'These keys opened the page then:', ...keys.map(keyOf),
    `One that was removed since would open it again. Ask who still has which, and type the same with --keys ${some(keys)}, or --keys none. Any other ends.`,
  ],
);

type Says = readonly [one: string, more: string];
/** One sentence about these questions, or none when there are none. */
const about = (items: readonly string[], [one, more]: Says, [after, afterMore]: Says = ['', '']) =>
  items.length > 0 && `${items.length} ${items.length === 1 ? one : more}: ${items.join(', ')}.${items.length === 1 ? after : afterMore}`;
/** The desk stands, and what somebody has to do now. */
export function back({ root: _, folder, name }: Typed, { copy, desk, begins, back: taken, closed, unused, alone, ended, noKey, stays }: Back): string {
  const steps = [
    `The old ${name} never starts the desk with its disk again: end its service, or empty that disk.`,
    `Start the desk: front-desk-service ${folder}`,
    noKey !== null && `Let the first key of ${noKey} in: front-desk first-key --again`,
    stays && 'Let each key count on this computer: front-desk trust, with the 20 digits that the page shows.',
    ended.length > 0 && `On every other computer: ${ended.map(({ digits }) => `front-desk distrust ${inFours(digits)} --quotes "..."`).join('\n   and ')}`,
    'Turn on notifications on each device.',
  ].filter((one) => one !== false);
  const [first] = begins;
  return lines(
    `${folder} is the desk "${desk}" as it was ${when(copy)}, and this computer is "${name}". New questions begin at ${begins.length === 1 ? first?.first : begins.map((one) => `${one.first} in "${one.area}"`).join(', ')}.`,
    about(taken, ['answer had not reached its agent, and is taken back', 'answers had not reached their agent, and are taken back']),
    about(closed, ['open question would order an act, and is closed', 'open questions would order an act, and are closed']),
    about(unused, ['answer orders an act and was not used', 'answers order an act and were not used'], [' Nobody can use it now.', ' Nobody can use them now.']),
    about(alone, [`open question came from the old ${name}, and no thread gets its answer`, `open questions came from the old ${name}, and no thread gets their answers`], [' Whoever leads its area withdraws it, and asks anew what is needed.', ' Whoever leads their area withdraws them, and asks anew what is needed.']),
    '\nNext:', ...steps.map((one, at) => `${at + 1}. ${one}`),
  );
}

const NO_COPY: Readonly<Record<string, (root: string) => string>> = {
  'no-folder': (root) => `${root} is not there. Is its disk plugged in?`,
  'closed-folder': (root) => `Nobody can read ${root} with this account.`,
  none: (root) => `No copy of a desk lies in ${root}.`,
};
const notWhole = (root: string) => `No copy in ${root} can be read back whole, so no desk is made out of any of them.`;
/** Why nothing was done. */
export const NOT_BACK = {
  'no-copy': ({ root }: Typed, { why }: { why: string }) => `${(NO_COPY[why] ?? notWhole)(root)} ${NOTHING}`,
  'newer-version': (_: Typed, { version }: { version: string }) => `The newest copy that is whole was made by Front Desk ${version}, and this one is older. Install that version here first. ${NOTHING}`,
  'no-computer': ({ name }: Typed, { desk, known }: { desk: string; known: readonly string[] }) => `The desk "${desk}" knows no computer "${name}". It knows ${known.join(', ')}. --name takes the one on which the desk ran. ${NOTHING}`,
  clock: (_: Typed, { copy, now }: { copy: string; now: string }) => `The copy is of ${when(copy)}, and here it is ${when(now)}. Set the clock of this computer first. ${NOTHING}`,
  'too-old': (_: Typed, { copy }: { copy: string }) => `The copy is of ${when(copy)}. If that is right, it is too old: the letters to its questions would get numbers that no thread knows. Else set the clock of this computer first. ${NOTHING}`,
  'no-place': ({ folder }: Typed) => `${folder} cannot be made: the folder above it is not there. ${NOTHING}`,
  filled: ({ folder }: Typed) => `Something lies in ${folder} already, and it stays. Name a folder that is empty or not there. ${NOTHING}`,
  closed: ({ folder }: Typed) => `Nobody can read or write ${folder} with this account. ${NOTHING}`,
  'other-desk': () => `This computer has ~/.config/front-desk/computer.json already, so it belongs to another desk, or to this one from before. When that is over, move the file and ~/.config/front-desk/key away and type the same again. ${NOTHING}`,
  'closed-settings': () => `~/.config/front-desk/computer.json cannot be read, so nobody knows whether this computer belongs to another desk. ${NOTHING}`,
  'desk-answers': (_: Typed, { address }: { address: string }) => `A desk answers at ${address} now. Two of them would take two answers to one question. End that one first, and see that it never starts again. ${NOTHING}`,
  'key-of-another': (_: Typed, { other }: { other: string }) => `~/.config/front-desk/key is the key of "${other}" for this desk, and no two computers may have one. Move it away and type the same again: this computer gets a new one. ${NOTHING}`,
  'too-high': (_: Typed, { area, first }: { area: string; first: number }) => `The questions in "${area}" begin at ${first} in desk.json of the copy. After the return they would begin above 1000000000, and no desk starts with that, so none is made out of this copy. ${NOTHING}`,
  'no-such-key': (_: Typed, { typed }: { typed: string }) => `Not one key of the copy alone begins with ${typed}. Type the same without --keys to see them. ${NOTHING}`,
  'nobody-in': (_: Typed, { person }: { person: string }) => `Nobody could open the page of ${person} then: none of their keys stays, and desk.json of the copy names no computer under "first_keys" that lets a new one in. Name a key of theirs. ${NOTHING}`,
} as const;
/** It was cut while it wrote. */
export const cut = ({ folder }: Typed, { not, what }: { not: string; what: string }) => `${
  not === 'no room' ? `There is no room on the disk for ${what}. Make room` : not === 'taken' ? `Something came to lie in ${folder} meanwhile. Take it away` : not === 'no-key' ? `${what} is no key that this account alone can read. Move it away` : `${what} could not be read or written. See whether this account may write there`
} and type the same again: it goes on from here. ${folder} is no desk yet.`;
