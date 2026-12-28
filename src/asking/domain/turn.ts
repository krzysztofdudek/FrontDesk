import { MINUTE } from '../../shared/domain/moment.ts';
import { sumOf } from '../../shared/domain/sum.ts';

/**
 * Something that was written into a thread. `person`: somebody typed it there. `command`: it was handed in from outside with no word on who did, as the carrier hands in its letters; of two with the same words in the threads of one title only the first is told so.
 * `program`: an agent in another thread, a schedule or a finished job sent it, or it says once more what was handed in before.
 */
export type Said = { by: 'person' | 'command' | 'program'; text: string };
/** The turn that a thread is in. */
export type Turn = {
  title: string;
  /** Nobody else started this thread: no other thread, and no board. */
  isOwn: boolean;
  /** What the turn was started with and what came into it, also before a restart or a used-up limit cut it in two. */
  said: readonly Said[];
  /** What was written around it: in this thread shortly before, and in the turns that sent out the work whose results came into this one. */
  around: readonly Said[];
  /** What stood in the earlier turns that gave work away whose results came into this one. */
  gaveAway: readonly Said[];
  /** The last thing the agent wrote in it, empty when it wrote nothing. */
  last: string;
};

/** So long after the last thing they wrote in a thread a person is still in the talk there. */
export const TALK = 30 * MINUTE;
/** What the carrier writes into a thread begins with its mark. A `W` stands before words that a person wrote on the page, and `back` in the place of a mark tells of a return of the desk. */
export const opening = (mark: string) => `[front-desk ${mark}]`;
const LETTER = /^\[front-desk (?:back\]|[CWQ]?\d)/;
const FROM_THE_PAGE = /^\[front-desk W\d/;
const FROM_THEM = /^\[front-desk (W\d|\d+\/\d)/;
/** A letter with words or with an answer of the person: one that this computer has `brought`, by the sum of all that stands in it. Any agent can begin a message like one, or send a whole one on: that one has a sender, or it is the second of its kind. That a question was closed, or asked, is no word of theirs. */
export const isFromThePage = ({ by, text }: Said, brought: ReadonlySet<string>) => by !== 'program' && FROM_THEM.test(text) && brought.has(sumOf(text));

/** The words from the page among these messages, each by its mark and with the letter that brought it. */
export const wordsIn = (said: readonly Said[], brought: ReadonlySet<string>): { mark: string; letter: string }[] => said.flatMap((one) => {
  const mark = isFromThePage(one, brought) ? /^\[front-desk (W\d{1,9})\]/.exec(one.text)?.[1] : undefined;
  return mark === undefined ? [] : [{ mark, letter: one.text }];
});

/** What stands in code, in a quotation, in a heading or in a table asks nobody, and an address may hold a question mark. */
const ASKS_NOBODY = [/```[\s\S]*?(```|$)/g, /`[^`\n]*`/g, /https?:\/\/\S+/g, /„[^”"]{0,600}[”"]/g, /"[^"\n]{0,400}"/g, /“[^”]{0,600}”/g, /^\s*[>#|].*$/gm];
const MARK = /[\p{L}\d)%*_]\s?\?(?=[\s*_)]|$)/u;
const PHRASE = /\b(let me know|please (confirm|choose|decide)|tell me (if|whether|which)|waiting for your|your (decision|approval|call)\b)/i;
/** Whether the end of a text asks its reader for something. `more`: how that sounds on this computer, in another language. */
export function asksSomething(text: string, more: readonly RegExp[] = []): boolean {
  const bare = ASKS_NOBODY.reduce((left, one) => left.replace(one, ' '), text).trimEnd();
  return MARK.test(bare.slice(-900)) || [PHRASE, ...more].some((one) => one.test(bare.slice(-400)));
}

export const isTyped = ({ by, text }: Said) => by === 'person' && !LETTER.test(text);
/** The last line of words that Maya brought begins so. Any program can write it, so it counts only when T3 names no sender. */
export const isFromMaya = ({ by, text }: Said) => by !== 'program' && (text.split('\n').at(-1) ?? '').startsWith('[maya] ');
const isTheirs = (one: Said) => isTyped(one) || isFromMaya(one);
/** What this title says before the ending of those that stay for good, or null when it has none. */
export const projectOf = (title: string, lasting: string | null): string | null => lasting !== null && title.length > lasting.length && title.endsWith(lasting) ? title.slice(0, -lasting.length) : null;
/**
 * Whether what this turn asks belongs on the page: a lead asks, and neither did the owner start the talk here, nor write to it on
 * the page, where they read how the turn ends.
 */
export const isForThePage = ({ title, isOwn, said, around }: Turn, lasting: string | null) =>
  projectOf(title, lasting) !== null && isOwn && !said.some((one) => isTheirs(one) || FROM_THE_PAGE.test(one.text)) && !around.some(isTheirs);
