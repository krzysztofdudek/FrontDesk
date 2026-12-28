import { because, forgetsFirst, stopping, when } from './answers.ts';

/** The shapes are those of the command; they stand here again, because sentences know nothing of the program. */
type Doubted = {
  name: string | null; compares: boolean; whole: readonly { why: string; since: string | null }[];
  pages: readonly { page: string; why: string; since: string | null; until: string | null; silent: boolean; leaves: string | null }[]; answers: readonly { mark: string; why: string; since: string }[];
};
const LIST = '~/.config/front-desk/not-theirs.jsonl';
const settles = (mark: string) => `front-desk doubts --settled ${mark} --why "..."`;
const looksAgain = (mark: string) => `front-desk show ${mark} looks again, and it is off this list when it counts by then. Else, once you know what it was: ${settles(mark)}`;
const PAGE: Readonly<Record<string, string>> = {
  'cannot-check': 'this computer could not check the page on which it was signed',
  'page-differs': 'it may have been signed while the page was not the one that this computer knows, or a file of it stayed away',
};
const ASK = 'Ask them whether they gave it.';
/** Why this one was not taken, and what to do about it. What lies at this computer has to be mended before anybody looks again. */
function its(mark: string, why: string): string {
  switch (why) {
    case 'cannot-check': case 'page-differs': return `${PAGE[why]}. ${looksAgain(mark)}`;
    case 'no-asker': return `this computer remembers no such question, so it went into no thread. See at the question who asked it, and whether ~/.config/front-desk/asked.jsonl was lost. Then: ${settles(mark)}`;
    case 'no-keys': case 'no-pages': case 'no-area': case 'no-memory': case 'no-worded': case 'damaged-list': case 'closed-list': case 'too-early': case 'unknown-form': return `${because(why)}. After that ${looksAgain(mark)}`;
    default: return `${because(why)}. ${ASK} Then: ${settles(mark)}`;
  }
}
/** These keep a letter from its thread, and whoever asks for the answer with the command gets it. */
const ONLY_STOPS = ['no-brought', 'no-room', 'not-written', 'no-service'];
const from = (since: string | null) => since === null ? 'nobody knows since when' : `since ${when(since)}`;
/** What is wrong with the page now. It is over by itself once the page is right, or this computer can look. */
const ofPage = ({ why, until, silent }: Doubted['pages'][number]) => why !== 'page-differs' ? 'this computer could not check the page. See that its service runs, that ~/.config/front-desk/computer.json names the "network", and that the page answers'
  : silent ? until === null ? 'a file of the page stays away, so this computer cannot check all of it. All that comes is right. Most often the network is poor: see that the page opens as a whole'
    : `a file of the page stayed away until ${when(until)}, so this computer could not check all of it, and for two hours after that nothing signed there counts. All that came was right`
  : until === null ? 'the page is not the one that this computer knows. Tell the owner of the page at once, in the chat. front-desk status says whether only a version was installed again'
  : `the page was not the one that this computer knows until ${when(until)}, and for two hours after that nothing signed there counts. Find out who changed it`;

/** One line for each thing that this computer does not take for the word of a person. Whoever reads it may sit elsewhere, so no word of a question or an answer stands in it. */
export const doubts = ({ name: called, compares, whole, pages, answers }: Doubted, name = called ?? 'this computer') => whole.length + pages.length + answers.length === 0
  ? `${called ?? 'This computer'} takes every answer that came here for theirs, and ${compares ? 'the page is the one that it knows' : 'nobody compares the page here'}.`
  : [
    ...whole.map(({ why, since }) => ONLY_STOPS.includes(why) ? `On ${name}, ${from(since)}, ${stopping(why)}.` : `On ${name}, ${from(since)}, no answer is taken for theirs: ${why === 'no-doubted' ? `${LIST} cannot be read, so nobody can tell which were not. Whoever set this computer up has to look at it` : because(why)}.`),
    ...pages.map((one) => `On ${name}, ${from(one.since)}, no answer is taken for theirs that is signed on ${one.page}: ${ofPage(one)}.${one.leaves === null ? '' : ` ${forgetsFirst(one.leaves, one.until)}`}`),
    ...answers.map(({ mark, why, since }) => `On ${name}, since ${when(since)}, ${mark.startsWith('W') ? `the words ${mark} are` : `answer ${mark} is`} not taken for theirs: ${its(mark, why)}`),
  ].join('\n');
export const settled = (mark: string) => `${mark} is off the list. It counts as little as before.`;
export const notThere = (mark: string) => `${mark} is not on the list: front-desk doubts`;
export const NOT_SETTLED = `It could not be written down in ${LIST}, so it stays on the list. See whether there is room on the disk, and whether this account may read and write there.`;
/** `most`: so many characters what they say may have. */
export const noSettled = (most: number) => `It takes the letter from the list and what somebody found out about it, in at most ${most} characters: front-desk doubts --settled 141/2 --why "They ended that key on Monday, and answered anew."`;
