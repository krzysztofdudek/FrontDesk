import { askAnew, forgetsFirst, fromThem, inDoubt, indented, letterOf, lines, notTheirs, ofTheCopy, when, type Doubted, type Vain } from './answers.ts';
import { lostIn } from './went-back.ts';

type Said = { means: 'agrees' | 'declines' | 'picks' | 'done' | 'words' | null; choice: string | null; pick: number | null; words: string | null; files: readonly { name: string }[] };
type Letter = { opening: string; item: string } & (
  | { kind: 'answer'; question: { kind: 'decision' | 'consent' | 'steps'; shown: { text: string } }; answer: Said & { person: string; at: string; why: string | null; doubt: Doubted | null; inDoubt: Said | null }; isFinal: boolean; replaces: string | null }
  | { kind: 'back'; of: string }
  | { kind: 'later'; until: string | null }
  | { kind: 'clear'; of: string; question: { shown: { text: string } }; answer: Said & { why: string | null; doubt: Doubted | null; inDoubt: Said | null }; isFinal: boolean }
  | { kind: 'in-vain'; reads: string; question: { shown: { text: string } } | null; vain: Vain }
  | { kind: 'closed'; why: string | null; quotes: string | null; wentBack: { at: string; copy: string } | null; cites: { item: string; answer: Said & { person: string; why: string | null; doubt: Doubted | null; wentBack: { copy: string } | null } } | null }
  | { kind: 'went-back'; at: string; copy: string; lost: Parameters<typeof lostIn>[3] }
  | { kind: 'words'; words: Said & { person: string; at: string; why: string | null; doubt: Doubted | null; inDoubt: Said | null } });

/** What the agent does next, which stands first in every letter. */
const NEXT = { act: 'Act on it.', this: 'Act on this one.', words: 'Act on the words.', look: 'Look first.', anew: 'Ask anew.', wait: 'Wait.', answer: 'Answer.' } as const;
const check = (item: string) => `To check it: front-desk show ${item}`;

const chosen = ({ means, choice, pick }: Said) => means === 'picks' ? `Chosen: ${letterOf(pick)}, ${choice}` : means === 'agrees' ? 'They agreed to the text.' : means === 'declines' ? 'They refused the text. Nothing goes out.' : means === 'done' ? 'The steps are done.' : '';
const beside = (item: string, { words, files }: Said) => lines(words !== null && `Words:\n${indented(words)}`, fromThem(item, files));

const quoted = (text: string) => text.includes('\n') ? `\n${indented(text)}\n` : ` "${text}" `;
/** Why somebody else closed the question. Words that this computer cannot hold to be signed are not repeated as those of a person. */
function closing(item: string, { why, quotes, cites }: Extract<Letter, { kind: 'closed' }>): string {
  if (cites === null) return `The coordinator closed ${item}${why === null ? '.' : `: ${why}`}${quotes === null ? '' : `\nThe words of the person, as an agent wrote them down, and not signed:\n${indented(quotes)}`}\n`;
  const { answer, item: other } = cites;
  if (answer.why !== null) return `The coordinator closed ${item} because of an answer to question ${other}.\n${notTheirs(answer.why, answer.doubt)}\n`;
  const said = [answer.choice, answer.words].filter((one) => one !== null).join('\n');
  return `The coordinator closed ${item}, because ${answer.person} ${said === '' ? `answered question ${other}: ${chosen(answer)} ` : `said to question ${other}:${quoted(said)}`}`;
}

/** What is clear now of an answer that came while nobody knew what the page was. */
function cleared({ opening, item, of, question, answer, isFinal }: Extract<Letter, { kind: 'clear' }>): string {
  const { why, doubt, means } = answer;
  if (doubt) return lines(`${opening} ${NEXT.anew} The answer ${of} to question ${item} does not count.`, answer.inDoubt && question.shown.text, inDoubt(doubt)[0], doubt.leaves !== null && forgetsFirst(doubt.leaves, doubt.until), `Ask it as a new question, and say in it why it comes again.${doubt.silent ? '' : ' With the same words it would be in doubt again.'}`);
  if (why !== null) return lines(`${opening} ${NEXT.look} The answer ${of} to question ${item} still cannot be taken for theirs.`, notTheirs(why), check(item));
  const orders = means === 'agrees' || (isFinal && means === 'picks');
  return lines(
    `${opening} ${NEXT.look} The page was the real one, so the answer ${of} to question ${item} counts.`, question.shown.text, chosen(answer), beside(item, answer),
    orders ? `You can go on, with front-desk use ${item}` : means !== 'declines' && 'You can go on.', check(item),
  );
}

/** What a person wrote to the coordinator on the page. The carrier brings the last message of this turn back there. */
function toCoordinator(opening: string, mark: string, { person, at, why, doubt, inDoubt: read, words, files }: Extract<Letter, { kind: 'words' }>['words']): string {
  const said = why === null ? { words, files } : read;
  if (said === null) return lines(`${opening} ${NEXT.look} Something came as words to you.`, notTheirs(why ?? '', doubt), check(mark));
  return lines(
    `${opening} ${NEXT.answer} ${person} wrote to you on their page, ${when(at)}.`, said.words, fromThem(mark, said.files),
    doubt && `Not signed. ${inDoubt(doubt)[0]}`, 'These are words, and never a consent. The last message of this turn stands on the page.',
  );
}

/** A letter as it stands in the thread that asked: the mark, what to do next, the question, and the answer word for word. */
export function letter(one: Letter): string {
  const { opening, item } = one;
  if (one.kind === 'back') return `${opening} ${NEXT.wait} The answer ${one.of} to question ${item} was taken back and does not count any more. Do not begin. If you have begun, say what is done: front-desk reply ${item} "..."`;
  if (one.kind === 'went-back') return lostIn(opening, NEXT.look, one, one.lost);
  if (one.kind === 'closed' && one.wentBack) return lines(`${opening} ${NEXT.look} At ${when(one.wentBack.at)} the desk went back to its copy of ${when(one.wentBack.copy)}, and nobody knows whether question ${item} was answered in between. So it was closed.`, 'Look whether it was done already, then ask anew.');
  if (one.kind === 'closed') return lines(`${opening} ${NEXT.look} ${closing(item, one)}This is no answer to ${item}. If it does not settle it, ask anew.`, one.cites !== null && one.cites.answer.wentBack !== null && ofTheCopy(one.cites.answer.wentBack), one.cites && check(one.cites.item));
  if (one.kind === 'later') return `${opening} ${NEXT.wait} Question ${item} was put off until ${one.until === null ? 'they sit at a computer' : when(one.until)}. Do not ask again, and go on with the rest.`;
  if (one.kind === 'in-vain') return lines(`${opening} ${NEXT.anew} No answer to question ${item}, as it reads since ${when(one.reads)}, counts any more.`, one.question && one.question.shown.text, askAnew(item, one.vain));
  if (one.kind === 'clear') return cleared(one);
  if (one.kind === 'words') return toCoordinator(opening, item, one.words);
  const { question, answer, isFinal, replaces } = one;
  const { person, at, why, doubt } = answer;
  const said = why === null ? answer : answer.inDoubt;
  /** What nobody here can hold to be signed by a person is not repeated: it could be anybody's. */
  if (said === null) return lines(`${opening} ${NEXT.look} Something came as an answer to question ${item}.`, notTheirs(why ?? '', doubt), check(item));
  const [orders, onlyWords] = [said.means === 'agrees' || (isFinal && said.means === 'picks'), said.means === 'words'];
  const next = why !== null || orders ? NEXT.look : onlyWords ? isFinal ? NEXT.anew : NEXT.words : replaces !== null ? NEXT.this : NEXT.act;
  const [lacks, then] = doubt ? inDoubt(doubt) : [];
  return lines(
    `${opening} ${next} ${person} answered question ${item}, ${when(at)}.`, question.shown.text,
    chosen(said), beside(item, said),
    replaces !== null && `It replaces the answer of ${when(replaces)}. If you have begun, say what is done: front-desk reply ${item} "..."`,
    doubt && lines(`Not signed. ${lacks}`, orders && `Nothing may be done yet. ${then}`),
    why === null && orders && `Just before ${said.means === 'agrees' ? 'it goes out' : 'it is done'}: front-desk use ${item}`,
    why === null && onlyWords && (isFinal ? `Nothing was ${question.kind === 'consent' ? 'agreed to' : 'chosen'}. Mend the question by the words, then: front-desk change ${item} <file>` : `${question.kind === 'steps' ? 'They do not say that the steps are done.' : 'Nothing was chosen.'} If the words ask you something: front-desk reply ${item} "..." If the question needs other words: front-desk change ${item} <file>`),
    check(item),
  );
}
