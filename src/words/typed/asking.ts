import { UNHEARD_CHANGE, type Files } from './answers.ts';
import { state } from './closing.ts';
import { belongs } from './template.ts';

/** The shapes are those of the command; they stand here again, because sentences know nothing of the program. */
type Mend =
  | { at: string; why: 'missing' | 'unknown' | 'kind' | 'short' | 'long' | 'no-file' | 'closed-file' | 'no-json' | 'no-project' | 'two-advised' | 'odd' | 'no-choice'; size?: { is: number; most: number }; path?: string; typed?: true }
  | { at: string; why: 'secret' | 'unseen'; typed?: true } | { at: string; why: 'wording'; says: string; typed?: true };
const [CHAT, AGAIN] = ['Ask in the chat.', 'Type exactly the same again: it never counts twice.'];
export const [NOT_ASKED, NOTHING] = ['Not asked.', 'Nothing was sent.'];

function wrongAt(one: Mend): string {
  const place = one.at !== '' ? `"${one.at}"` : one.typed ? 'What you handed in' : 'The question';
  switch (one.why) {
    case 'missing': return `${place} is missing.`;
    case 'unknown': return `${place} is no field of such a question. See whether it is misspelt.`;
    case 'kind': return `${place} does not fit.`;
    case 'short': return `${place} is empty.`;
    case 'long': return one.size ? `${place} has ${one.size.is} characters, and ${one.size.most} fit.` : `${place} is too long.`;
    case 'no-file': return `${place}: there is no ${one.path}.`;
    case 'closed-file': return `${place}: ${one.path} cannot be opened.`;
    case 'no-json': return `${place} is not JSON.`;
    case 'no-project': return '"project" is missing, and your thread is not one of a lead, so nobody can tell whose question it is.';
    case 'odd': return `${place} does not belong to a question of this kind.`;
    case 'no-choice': return `${place} names none of the answers, or two of them. Take the letter that front-desk show prints.`;
    case 'two-advised': return `${place}: two are recommended. Advise one.`;
    /** A secret is not said again. */
    case 'secret': return `${place} holds something that looks like a password or a key. Those go neither to the page nor into a chat, only the private way that your program has for them.`;
    case 'unseen': return `${place} holds letters that nobody can see, or that turn the direction of the writing. Type that text anew.`;
    case 'wording': return `${place} ${one.says}`;
  }
}
/** What belongs in the place, where that helps. */
const helps = ({ at, why, typed }: Mend) => typed !== true && ['missing', 'kind', 'short'].includes(why) && belongs(at) ? ` There belongs: ${belongs(at).replace(/[.]$/, '')}.` : '';
/** All that has to be mended before anything is sent. `nothing` says what did not happen. */
export function mended(all: readonly Mend[], nothing: string = NOTHING): string {
  const told = all.map((one) => wrongAt(one) + helps(one));
  return told.length === 1 ? `${nothing} ${told[0]}` : `${nothing} ${told.length} things to mend:\n${told.join('\n')}`;
}
/** The rules of the house for words are in no state to be used. Nothing waits for that. */
export const badWording = (file: Files, at: string | null) => `Warning: ${file('wording.json')} ${at === null ? 'cannot be read' : `does not fit${at === '' ? '' : ` at "${at}"`}`}, so nobody looked whether these words keep to the rules of this computer. Whoever set it up has to mend it.`;
export const noThread = 'That goes from a thread of T3 alone, and this is none, or its name could not be read.';
export const asked = (item: number, isBack: boolean) => `${item}. Go on with what does not wait for it. ${isBack ? 'The answer comes into this thread.' : `The answer cannot come to you by itself here: front-desk wait ${item}`}`;
export const askedAlready = (item: number) => `${item}. You have asked this already, and it still waits.`;
export const wouldFit = 'It fits, and the desk takes questions now. Nothing was asked.';
type Ended = { why: 'answered' | 'answered-before' | 'withdrawn' | 'settled-in-a-chat' };
const OVER: Readonly<Record<Ended['why'], string>> = { answered: 'it has been answered', withdrawn: 'it was withdrawn', 'settled-in-a-chat': 'it was settled in a chat', 'answered-before': 'the coordinator closed it, because it had been answered at another question' };
export const askedBefore = (item: number, { why }: Ended) => `${item}. You asked exactly this before, and ${OVER[why]}: front-desk show ${item}. Nothing new was asked. When it has to be asked once more, say in it what is new.`;
export const changed = (item: number) => `Question ${item} has the new wording.`;
export const sameWords = 'These are the same words. Nothing changed.';
export const withdrawn = (item: number) => `Question ${item} is withdrawn. Nobody can answer it any more.`;

type Line = { item: number; project: string; since: string; shown: { short: string }; put_off: string | null; answered_back: object | null };
/** `otherwise`: those that do not read as this computer asked them. */
export const waiting = (questions: readonly Line[], project: string | null, otherwise: ReadonlySet<number>) => questions.length === 0
  ? `No question ${project === null ? '' : `of ${project} `}waits.`
  : questions.map(({ item, project: of, shown: { short }, since, put_off, answered_back }) => `${item}  ${since.slice(0, 16).replace('T', ' ')} UTC  ${otherwise.has(item) ? 'reads otherwise at the desk than it was asked' : `${of}: ${short}`} (${state(item, put_off, answered_back !== null)})`).concat(questions.some(({ item }) => otherwise.has(item)) ? UNHEARD_CHANGE('one that reads otherwise') : []).join('\n');

export const taken = (since: string) => `Another run of front-desk has been at exactly this since ${since.slice(0, 19).replace('T', ' ')} UTC, so this one did nothing. What it says counts. When it was cut, type the same again three minutes after that.`;
export const notAsSent = (item: number) => `The desk took the question as ${item}, and what it shows under that number is not what was sent from here: another text, another print or another desk. Do not act on any answer to it, and tell the owner. ${CHAT}`;
export const noFirstWords = (item: number) => `Question ${item} was asked from here, and this computer did not keep all its words, so it cannot tell whether it is the one that you typed. Nothing new was asked. See front-desk show ${item}. If that is not your question, do not act on any answer to it, and tell the owner in the chat.`;
export const notSeen = (item: number) => `The desk took the question as ${item} and then fell silent, so this computer could not write down how it reads there. ${AGAIN}`;
export const notKept = (file: Files, item: number) => `The question stands as ${item}, but this computer could not write that down in ${file('')}, in asked.jsonl and worded.jsonl, so front-desk use would refuse the answer. Make room on the disk and type exactly the same again: it is not asked twice.`;
export const unsure = `The desk did not answer, and nobody knows whether this arrived. ${AGAIN} When it stays silent: ${CHAT.toLowerCase()}`;
export const unread = `The desk did not answer. ${CHAT}`;
export const stranger = (key: string) => `The desk does not know this computer, so it took nothing. Whoever runs the desk has to give it this key: ${key}. ${CHAT}`;
export const notRemembered = (file: Files) => `This computer could not write down that it sends something, in asked.jsonl and worded.jsonl in ${file('')}, so it sent nothing. Without that nobody could tell after a cut whether it counts twice. See whether there is room on the disk and whether this account may write there. ${CHAT}`;
export const otherVersion = `The desk and this program do not understand each other: one of them is of another version. Whether anything was taken, front-desk list may say. ${CHAT}`;

/** What the desk said no with. The code beside it is that of the command. */
export const REFUSED = {
  'bad-call': 'The desk does not take this.',
  'other-call': 'The desk took something else under the same name before, which must not happen. Tell the owner.',
  gone: 'There is no open question of that number, or no such answer: it was withdrawn or answered, or it never was. front-desk list shows what waits.',
  answered: 'They have answered it already. The answer is on its way to the thread that asked.',
  changed: 'Somebody changed the question meanwhile. See front-desk show, and type your change again when it still fits.',
  ended: 'That is over: the answer was taken back, or a later one took its place.',
  'no-consent': 'This answer orders nothing that could be used up. Do not act on it as if it did.',
  'other-text': 'They agreed to another text than this one, letter for letter. Do not send it. Ask for this text with a new question.',
  used: 'This consent was used already, and one consent orders one act. Do not act a second time.',
  stopped: 'It was used before, and since then they wanted to stop it. Do not do it.',
  begun: 'Another program on this computer brings this letter now. front-desk release lets it go once somebody has looked into the thread.',
  'not-yours': 'That is not yours to do. Only whoever asked a question may reword it or take it back: the same computer, and the thread that asked or the newest open one with the same title. Tell that thread; when it is gone for good, the coordinator closes the question. Anything else the settings of the desk have to allow for this computer.',
  'no-file': 'The desk still lacks a file that belongs to it.',
  'no-room': `The desk has no room: its disk is full, or the files of this computer are too much together. ${CHAT}`,
  full: `Too many questions of this computer wait already. Withdraw what no longer matters, or ask in the chat.`,
  closed: `The desk takes no new question now. ${CHAT}`,
  'no-disk': `The desk could not write it down, so it did not take it. ${CHAT}`,
  'went-back': 'The desk went back to a copy that held this, and nobody knows what became of it since. Look whether it was done already, then ask anew.',
} as const;

export const noNumber = 'It takes the number of a question, such as 141.';
export const noText = 'It takes the file with the question, or - when the question comes in by itself. Its fields: front-desk template decision, consent or steps.';
export const noReason = 'Say why, for whoever saw the question: front-desk withdraw 141 --why "The label was settled without it". When the owner settled it in a chat, their exact words go in too: --quotes "..."';
export const noGiven = (path: string) => `${NOTHING} There is no ${path}, or it cannot be opened.`;
