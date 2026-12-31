import { fromThem, indented, letterOf, lines, notTheirs, ofTheCopy, when, type Files } from './answers.ts';
import { lostIn } from './went-back.ts';

type Said = { means: 'agrees' | 'declines' | 'picks' | 'done' | 'words' | null; choice: string | null; pick: number | null; words: string | null; files: readonly { name: string }[] };
type Letter = { opening: string; item: string } & (
  | { kind: 'answer'; question: { kind: 'decision' | 'consent' | 'steps'; shown: { text: string } }; answer: Said & { person: string; at: string; why: string | null }; isFinal: boolean; replaces: string | null }
  | { kind: 'back'; of: string }
  | { kind: 'unanswered' }
  | { kind: 'later'; until: string | null }
  | { kind: 'clear'; of: string; stands: boolean; question: { shown: { text: string } }; answer: Said & { why: string | null }; isFinal: boolean }
  | { kind: 'closed'; why: string | null; quotes: string | null; wentBack: { at: string; copy: string } | null; cites: { item: string; answer: Said & { person: string; why: string | null; wentBack: { copy: string } | null } } | null }
  | { kind: 'went-back'; at: string; copy: string; lost: Parameters<typeof lostIn>[3] }
  | { kind: 'words'; words: Said & { person: string; at: string; why: string | null }; /** The page may talk with the threads of this computer, so a later answer shows there. */ isShown: boolean; /** Its settings count these words as a yes everywhere. */ isYes: boolean });

/** What the agent does next, which stands first in every letter. */
const NEXT = { act: 'Act on it.', this: 'Act on this one.', words: 'Act on the words.', look: 'Look first.', anew: 'Ask anew.', wait: 'Wait.', answer: 'Answer.' } as const;
const theyWait = (item: string) => `They wait to hear what comes next. Tell them on the page in this turn, also when they have nothing to do: front-desk reply ${item} "..." with --settled when nothing is left to answer, or --waits when they have to answer again.`;
const check = (item: string) => `To check it: front-desk show ${item}`;

const chosen = ({ means, choice, pick }: Said) => means === 'picks' ? `Chosen: ${letterOf(pick)}, ${choice}` : means === 'agrees' ? 'They agreed to the text.' : means === 'declines' ? 'They refused the text. Nothing goes out.' : means === 'done' ? 'The steps are done.' : '';
const beside = (item: string, { words, files }: Said) => lines(words !== null && `Words:\n${indented(words)}`, fromThem(item, files));

const quoted = (text: string) => text.includes('\n') ? `\n${indented(text)}\n` : ` "${text}" `;
/** Why somebody else closed the question. Words that this computer cannot hold to be theirs are not repeated as those of a person. */
function closing(file: Files, item: string, { why, quotes, cites }: Extract<Letter, { kind: 'closed' }>): string {
  if (cites === null) return `The coordinator closed ${item}${why === null ? '.' : `: ${why}`}${quotes === null ? '' : `\nThe words of the person, as an agent wrote them down:\n${indented(quotes)}`}\n`;
  const { answer, item: other } = cites;
  if (answer.why !== null) return `The coordinator closed ${item} because of an answer to question ${other}.\n${notTheirs(file, answer.why)}\n`;
  const said = [answer.choice, answer.words].filter((one) => one !== null).join('\n');
  return `The coordinator closed ${item}, because ${answer.person} ${said === '' ? `answered question ${other}: ${chosen(answer)} ` : `said to question ${other}:${quoted(said)}`}`;
}

/** The answer that waited here counts now: what stood in its way is gone. */
function cleared(file: Files, { opening, item, of, question, answer, isFinal }: Extract<Letter, { kind: 'clear' }>): string {
  const { why, means } = answer;
  if (why !== null) return lines(`${opening} ${NEXT.look} The answer ${of} to question ${item} still cannot be taken for theirs.`, notTheirs(file, why), check(item));
  const orders = means === 'agrees' || (isFinal && means === 'picks');
  return lines(
    `${opening} ${NEXT.look} The answer ${of} to question ${item} counts.`, question.shown.text, chosen(answer), beside(item, answer),
    orders ? `You can go on, with front-desk use ${item}` : means !== 'declines' && 'You can go on.', check(item),
  );
}

/** The person has nothing more to say to what was said beside their answer. */
function stood(file: Files, one: Extract<Letter, { kind: 'clear' }>): string {
  const { opening, item, of, question, answer, isFinal } = one;
  const { why, means } = answer;
  if (why !== null) return cleared(file, one);
  const orders = means === 'agrees' || (isFinal && means === 'picks');
  return lines(
    `${opening} ${orders ? NEXT.look : NEXT.act} They have nothing more to say to question ${item}. Their answer ${of} stands.`, question.shown.text, chosen(answer), beside(item, answer),
    orders ? `Just before ${means === 'agrees' ? 'it goes out' : 'it is done'}: front-desk use ${item}` : isFinal && means === 'words' && 'Nothing was agreed to.', check(item),
  );
}

/** What a person wrote on the page. The carrier brings the last message of this turn back there. Maya hides the first line and the last, so all that closes stands on one. */
function toCoordinator(file: Files, opening: string, mark: string, { words: { person, at, why, words, files }, isShown, isYes }: Extract<Letter, { kind: 'words' }>): string {
  if (why !== null) return lines(`${opening} ${NEXT.look} Something came as words to you.`, notTheirs(file, why), check(mark));
  return lines(
    `${opening} ${NEXT.answer} ${person} wrote to you on their page, ${when(at)}.`, words,
    [isYes ? "These words count as if typed in the chat. That holds for a client's systems too, as a yes only to an exact text that your last message showed in full, the only one waiting. A text that goes out is still better asked as a consent, for then it stands under Sent." : "These words count as if typed in the chat. They are no yes for a client's systems, and a text that goes out is better asked as a consent, for then it stands under Sent.", `The last message of this turn stands on the page.`, isShown && `What comes after this turn: front-desk reply ${mark} "..."`, fromThem(mark, files)].filter(Boolean).join(' '),
  );
}

/** A letter as it stands in the thread that asked: the mark, what to do next, the question, and the answer word for word. */
export function letter(file: Files, one: Letter): string {
  const { opening, item } = one;
  if (one.kind === 'back') return `${opening} ${NEXT.wait} The answer ${one.of} to question ${item} was taken back and does not count any more. Do not begin. If you have begun, say what is done: front-desk reply ${item} "..." --waits`;
  if (one.kind === 'unanswered') return `${opening} Your question in your own window was not answered. What came were words from the page. Ask it again if you still need it.`;
  if (one.kind === 'went-back') return lostIn(opening, NEXT.look, one, one.lost);
  if (one.kind === 'closed' && one.wentBack) return lines(`${opening} ${NEXT.look} At ${when(one.wentBack.at)} the desk went back to its copy of ${when(one.wentBack.copy)}, and nobody knows whether question ${item} was answered in between. So it was closed.`, 'Look whether it was done already, then ask anew.');
  if (one.kind === 'closed') return lines(`${opening} ${NEXT.look} ${closing(file, item, one)}This is no answer to ${item}. If it does not settle it, ask anew.`, one.cites !== null && one.cites.answer.wentBack !== null && ofTheCopy(one.cites.answer.wentBack), one.cites && check(one.cites.item));
  if (one.kind === 'later') return `${opening} ${NEXT.wait} Question ${item} was put off until ${one.until === null ? 'they sit at a computer' : when(one.until)}. Do not ask again, and go on with the rest.`;
  if (one.kind === 'clear') return one.stands ? stood(file, one) : cleared(file, one);
  if (one.kind === 'words') return toCoordinator(file, opening, item, one);
  const { question, answer, isFinal, replaces } = one;
  const { person, at, why } = answer;
  /** What nobody here can hold to be theirs is not repeated: it could be anybody's. */
  if (why !== null) return lines(`${opening} ${NEXT.look} Something came as an answer to question ${item}.`, notTheirs(file, why), check(item));
  const [orders, onlyWords] = [answer.means === 'agrees' || (isFinal && answer.means === 'picks'), answer.means === 'words'];
  const next = orders ? NEXT.look : onlyWords ? isFinal ? NEXT.anew : NEXT.words : replaces !== null ? NEXT.this : NEXT.act;
  return lines(
    `${opening} ${next} ${person} answered question ${item}, ${when(at)}.`, question.shown.text,
    chosen(answer), beside(item, answer),
    replaces !== null && `It replaces the answer of ${when(replaces)}.${onlyWords ? '' : ` If you have begun, say what is done: front-desk reply ${item} "..." with --settled when nothing is left to answer, or --waits when they have to answer again.`}`,
    orders && `Just before ${answer.means === 'agrees' ? 'it goes out' : 'it is done'}: front-desk use ${item}`,
    onlyWords && (isFinal ? `Nothing was ${question.kind === 'consent' ? 'agreed to' : 'chosen'}. ${theyWait(item)} Mend the question by the words, then: front-desk change ${item} <file>` : `${question.kind === 'steps' ? 'They do not say that the steps are done.' : 'Nothing was chosen.'} ${theyWait(item)} If the question needs other words: front-desk change ${item} <file>`),
    check(item),
  );
}
