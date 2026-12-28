import { lines, when, type Files } from './answers.ts';

type Back = { at: string; copy: string };
type Lost = { kind: 'question'; item: string } | { kind: 'answer'; mark: string; used: string | null };

/** More of them than this nobody reads in one letter. */
const MOST = 100;
const lostOne = (one: Lost) => one.kind === 'question' ? `${one.item}, a question` : `${one.mark}, an answer${one.used === null ? '' : `, used here for "${one.used}"`}`;
const allOf = (lost: readonly Lost[]) => lines(...lost.slice(0, MOST).map(lostOne), lost.length > MOST && `and ${lost.length - MOST} more`);
const wentBack = ({ at, copy }: Back) => `At ${when(at)} the desk went back to its copy of ${when(copy)}. It has lost what`;
const FIRST = 'Before you do what cannot be undone, look whether it was done already, then ask anew.';

/** What a thread hears once after a return. By its first line it is found there again. */
export const lostIn = (opening: string, next: string, back: Back, lost: readonly Lost[]) => lines(
  `${opening} ${next} ${wentBack(back)} this thread had since:`, allOf(lost),
  `The answers still stand in this thread. ${FIRST} front-desk list shows what waits: take back what you need no more.`,
);
/** The same for what was asked outside every thread, below what waits. */
export const lostOutside = ({ lost, ...back }: Back & { lost: readonly Lost[] }) => lines(
  `${wentBack(back)} this computer asked, heard and used outside every thread since:`, allOf(lost), `${FIRST} This is said once.`,
);
export const oldDesk = ({ at }: Pick<Back, 'at'>) => `The desk that answers now is older than the one that went back at ${when(at)}. Nothing it says counts here. Most likely the old computer runs again: end the desk there. Whoever wants that one after all goes back to a copy of it.`;
export const closedReturn = (file: Files) => `Nobody can tell whether the desk that answers is the right one: ${file('went-back.json')} cannot be read or written, and nothing counts here before that. Whoever set this computer up has to give this account the right to read and write there, or make room.`;
