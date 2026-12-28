/** The shapes are those of the command; they stand here again, because sentences know nothing of the program. */
export type Doubted = { why: string; since: string | null; until: string | null; again: string | null; silent: boolean; leaves: string | null };
/** From when to when the pages were other ones while a question was open, and the addresses that a phone may still have. */
export type Vain = { since: string; until: string; leaves: readonly string[] };
type Judged = {
  mark: string; person: string; at: string; words: string | null; files: readonly { name: string }[]; why: string | null; doubt: Doubted | null; strength: 'finger' | 'session' | null; hour: 'before-key' | 'before-question' | null;
  means: 'agrees' | 'declines' | 'picks' | 'done' | 'words' | null; choice: string | null; pick: number | null;
  ended: { at: string; why: 'taken-back' | 'replaced' } | null; inDoubt: { words: string | null; files: readonly { name: string }[] } | null;
  use: { at: string; on: string; what: string | null; late: boolean; done: { at: string; known: boolean } | null } | null; replies: readonly { at: string; words: string }[];
  wentBack: { at: string; copy: string } | null;
};
type Asked = { item: string; project: string; kind: 'decision' | 'consent' | 'steps'; shown: { text: string; details: string | null; agree: { place: string; to: string } | null; files: readonly { name: string; sha256: string; goes_out: boolean }[] } };
type Ended = { at: string; why: 'answered' | 'answered-before' | 'withdrawn' | 'settled-in-a-chat'; says: string | null; quotes: string | null; cites: number | null } | null;
type Shown = { question: Asked; ended: Ended; answers: readonly Judged[]; holds: Judged | null; compares: boolean; isAskedHere: boolean; isAsAsked: boolean; vain: Vain | null; wentBack: { at: string; copy: string } | null };

export const lines = (...some: readonly (string | null | false)[]) => some.filter((one) => one).join('\n');
export const when = (at: string) => `${at.slice(0, 16).replace('T', ' ')} UTC`;
export const indented = (text: string) => text.split('\n').map((one) => `  ${one}`).join('\n');
const DO_NOT = 'Do not act on it.';
export const letterOf = (pick: number | null) => String.fromCharCode(64 + (pick ?? 0));

/** The first thing to do about a question that reads otherwise: the change may have arrived though its reply did not, and typed again it is written down here. */
export const UNHEARD_CHANGE = (what: string) => `If you changed ${what} and heard nothing of that, first type the same change again.`;

/** Why an answer is not to be called theirs, by the word of the checker or of the command. */
const NOT_THEIRS: Readonly<Record<string, string>> = {
  'no-keys': 'no key of a person counts on this computer yet, so nobody here can tell whose signature it is. A person reads the 20 digits of their key aloud, and somebody types: front-desk trust',
  'no-pages': '~/.config/front-desk/computer.json names no "pages", so nobody here can tell on which page a key may sign. Whoever set this computer up has to add them',
  'no-desk': '~/.config/front-desk/computer.json names no "desk", so nobody here can tell whether the answer belongs to our question. Whoever set this computer up has to add it',
  'no-area': '~/.config/front-desk/computer.json names no "area", so nobody here can tell whether the answer belongs to our question. Whoever set this computer up has to add it',
  'no-memory': 'what this computer remembers of its questions, ~/.config/front-desk/asked.jsonl, cannot be read, so nobody can tell whether a later answer is known',
  'no-worded': 'since when this computer asks which words, ~/.config/front-desk/worded.jsonl, cannot be read, so nobody can tell whether a changed page could have had them signed ahead',
  'damaged-list': 'the list of keys of this computer, ~/.config/front-desk/keys.jsonl, holds a line that nobody can read. It may be the end of a key, so no signature counts until it is mended',
  'closed-list': 'the list of keys of this computer, ~/.config/front-desk/keys.jsonl, cannot be read',
  'unknown-key': 'the key that signed it does not count on this computer: it has ended, or nobody has let it in here',
  'other-question': 'the signature stands under another question or another text than the desk shows',
  'finger-needed': 'it needs a finger, and was given without one',
  'too-early': 'it is signed for an hour that is still to come',
  'unknown-form': 'a newer page signed it, and this program is too old to read it. It has to be updated first',
  'wrong-page': 'it was signed on a page that does not belong to the key or to this computer',
  'not-as-asked': 'the question under it is not the one that this computer asked, unless you changed it and heard nothing of that: then first type the same change again',
  'came-before': 'the same words of the same moment came here before, under another mark. The desk hands them out a second time',
  overtaken: 'this computer has seen a later answer to the same question',
};
/** The reason in words, by the word of the checker or of the command. */
const itsFile = (name: string) => `~/.config/front-desk/${name} cannot be read, and what comes has to be written down there first. Whoever set this computer up has to look at it: take the damaged line out and leave the others, or give this account the right to read and write there`;
const STOPS: Readonly<Record<string, string>> = {
  'no-memory': itsFile('asked.jsonl'),
  'no-worded': itsFile('worded.jsonl'),
  'no-brought': itsFile('brought.jsonl'),
  'no-doubted': itsFile('not-theirs.jsonl'),
  'no-room': 'the disk has no room for what has to be written down of each letter in ~/.config/front-desk. Make room, and they come by themselves',
  'not-written': 'one of asked.jsonl, brought.jsonl and not-theirs.jsonl in ~/.config/front-desk could not be written at the last try of the service, which tries again every half minute. If it was mended just now, ask again then. Else whoever set this computer up has to give this account the right to read and write there',
  'no-service': 'the service of Front Desk that brings them does not run. Whoever set this computer up has to start it, and they come by themselves',
};
/** Why nothing comes into a thread here, by the word of the command. */
export const stopping = (why: string) => `no answer comes into a thread of this computer: ${STOPS[why]}`;
export const because = (why: string) => NOT_THEIRS[why] ?? `the signature does not hold (${why})`;
/** The answer is theirs, and only its hour is wrong. */
const wrongHour = ({ hour }: Judged) => hour && `That hour cannot be right: ${hour === 'before-key' ? 'the key that signed it was made later' : 'the question was asked later'}. The clock of their device was wrong, or the desk's. The answer counts all the same.`;
/** What a doubt about the page means now, and what to do about it: nobody knows yet, or it is clear that it was another one. */
export const inDoubt = ({ why, since, until, again, silent }: Doubted) => why !== 'page-differs' ? [since === null ? 'This computer has not checked the page yet.' : `From ${when(since)} this computer could not check the page.`, 'Wait for a second letter.'] as const
  : until === null || again === null ? [`Since ${when(since ?? '')} ${silent ? 'a file of the page stays away, so this computer cannot check all of it' : 'the page is not the one this computer knows'}.`, 'Wait for a second letter.'] as const
  : [`From ${when(since ?? '')} to ${when(until)} ${silent ? 'a file of the page stayed away, so this computer could not check all of it' : 'the page was not the real one'}. Nobody can tell what was signed then from what was signed later, so this does not count, even if it was given on the right page.`, `Ask anew from ${when(again)} on${silent ? '.' : ', and say in it why it comes again: with the same words it stays in doubt.'}`] as const;
/** What a changed page left in a phone is found by no comparison, so the person has to be told before they sign there again. Not on the page: that may be the very one. Every agent whose question was in doubt says it, and to do it once since the page is right is enough. `until`: null in the letter about a question that nobody has answered, for version 0.1.4 finds that one again by its whole text and would bring it twice after a step back. */
export const forgetsFirst = (page: string, until: string | null) => `First tell them in the chat, not on the page: close Front Desk on every device and have the browser forget what it keeps of ${page}. Their passkey stays. ${until === null ? '' : `Once after ${when(until)} is enough, also when another agent told them. `}Then ask.`;
/** What to do about a question that waits though no answer to it can count any more. */
export const askAnew = (item: string, { since, until, leaves }: Vain) => lines(
  `These words were asked here before the page was right again: from ${when(since)} to ${when(until)} it was not the one that this computer knows, and nobody can tell what was signed then from what is signed later.`,
  leaves.length > 0 && forgetsFirst(leaves.join(' and '), null), `Say in it why it comes again, and put that in its place: front-desk change ${item} <file>. The same words stay in doubt until they change, also under another number.`,
);
const doubtful = (doubt: Doubted) => inDoubt(doubt).join(' ');
export const notTheirs = (why: string, doubt: Doubted | null = null) => doubt ? `This is not signed for this computer. ${doubtful(doubt)} ${DO_NOT}` : `This is NOT to be taken for the word of a person: ${because(why)}. ${DO_NOT}`;

/** `of`: the number or the mark by which the files are brought. */
export const fromThem = (of: string, files: readonly unknown[]) => files.length > 0 && `Files from them: ${files.length}. front-desk files ${of} <folder> brings them.`;
const signature = (person: string, strength: 'finger' | 'session' | null) => `The signature is that of ${person}, with ${strength === 'finger' ? 'a finger' : 'a key that a finger had opened for a while'}, checked on this computer.`;

function meant({ kind }: Asked, { means, choice, pick, words }: Judged): string {
  if (means === 'picks') return `They chose: ${letterOf(pick)}, ${choice}${words === null ? '' : ', with a condition in their words'}`;
  if (means === 'agrees') return `They agreed to the text${words === null ? '' : ', with a condition in their words'}.`;
  if (means === 'declines') return `They do NOT agree to the text. ${DO_NOT}`;
  if (means === 'done') return 'They say that the steps are done.';
  return kind === 'decision' ? 'They chose none of the answers and wrote instead.' : kind === 'consent' ? 'They wrote, and agreed to nothing. Do not send the text.' : 'They wrote, and did not say that the steps are done.';
}
/** What a return wrote down for one that nobody had used so far says nothing that anybody knows. */
const useOf = ({ use, wentBack }: Judged) => use && use.at !== wentBack?.at && `Used up ${when(use.at)} ${use.what === null ? `by ${use.on}` : `on ${use.on}, for: ${use.what}`}. ${use.late ? 'They wanted to stop it after that. ' : ''}${use.done === null ? 'Nobody has said yet whether it was done.' : use.done.known ? 'It was done.' : 'Nobody can tell whether it was done.'}`;
function one(question: Asked, answer: Judged): string {
  if (answer.why !== null) return lines(`Answer ${answer.mark}: ${notTheirs(answer.why, answer.doubt)}`);
  return lines(
    `Answer ${answer.mark}, ${answer.person}, ${when(answer.at)}`, wrongHour(answer), meant(question, answer),
    answer.words !== null && `Their words:\n${indented(answer.words)}`,
    fromThem(question.item, answer.files),
    useOf(answer), ...answer.replies.map(({ at, words }) => `You said beside it, ${when(at)}:\n${indented(words)}`),
    signature(answer.person, answer.strength),
  );
}
const notChecked = (compares: boolean, isAskedHere: boolean) => `What nobody can check here: whether the desk holds back a later answer${compares ? '' : ', and whether the page was changed, for this computer does not compare it'}${isAskedHere ? '' : ', and whether the question still reads as it was asked, for another computer asked it'}.`;
/** Of an answer that lay in a copy to which the desk went back. */
export const ofTheCopy = ({ copy }: { copy: string }) => `This is of the copy of ${when(copy)}. A later answer may be lost. To act on it, ask anew.`;
/** A return closed the question, so no reason stands there. */
const closedByReturn = ({ at, copy }: { at: string; copy: string }) => `At ${when(at)} the desk went back to its copy of ${when(copy)}, and nobody knows whether this was answered in between. So it was closed. Look whether it was done already, then ask anew.`;
const OVER = { withdrawn: 'It was withdrawn', 'settled-in-a-chat': 'It was settled in a chat', 'answered-before': 'The coordinator closed it, because it was answered before' } as const;
const READS_OTHERWISE = (item: string) => `Question ${item} reads otherwise at the desk than it was asked, so its words are not repeated here.`;
export const otherwise = (item: string) => `${READS_OTHERWISE(item)} ${UNHEARD_CHANGE('it')} Else do not act on any answer to it, and tell the owner in the chat.`;
/** A question with all that became of it. What the desk shows in its place is not repeated: it could be anybody's. */
export function shown({ question, ended, answers, holds, compares, isAskedHere, isAsAsked, vain, wentBack }: Shown): string {
  if (!isAsAsked && ended !== null && ended.why !== 'answered') return `${READS_OTHERWISE(question.item)} It is over, so nothing has to be done. Do not act on any answer to it.`;
  if (!isAsAsked) return lines(otherwise(question.item), ended === null && 'It waits. Nobody has answered it for good.', vain && `No answer to it counts any more. ${askAnew(question.item, vain)}`);
  const before = answers.filter((answer) => answer !== holds);
  return lines(
    `Question ${question.item}, ${question.project}: ${question.shown.text}`,
    question.shown.agree && `The text goes to ${question.shown.agree.to}: ${question.shown.agree.place}`,
    question.shown.details !== null && `Technical details:\n${indented(question.shown.details)}`,
    ended === null && 'It waits. Nobody has answered it for good.', vain && `No answer to it counts any more. ${askAnew(question.item, vain)}`,
    ended !== null && ended.why !== 'answered' && (wentBack !== null && ended.at === wentBack.at ? closedByReturn(wentBack) : lines(`${OVER[ended.why]}, ${when(ended.at)}.${ended.says === null ? '' : ` ${ended.says}`}`, ended.cites !== null && `That answer, with its signature: front-desk show ${ended.cites}`, ended.quotes !== null && `Their words, as an agent wrote them down, and not signed:\n${indented(ended.quotes)}`)),
    ended?.why === 'answered' && holds === null && `It was answered, and that answer was taken back. ${DO_NOT}`,
    holds && one(question, holds), holds !== null && holds.wentBack !== null && ofTheCopy(holds.wentBack), holds?.why === null && notChecked(compares, isAskedHere),
    before.length > 0 && `Before that: ${before.map(({ mark, ended: over }) => `${mark} ${over === null ? 'does not hold' : over.why === 'replaced' ? 'gave way to a later one' : 'was taken back'}`).join(', ')}.`,
  );
}
const WORDS_ONLY = 'These are words, and never a consent. When you need one, ask: front-desk template consent.';
/** Words to the coordinator. What nobody here can hold to be signed by a person is not repeated: it could be anybody's. */
export function talk(judged: Judged): string {
  const { mark, person, at, why, doubt, inDoubt: read, words, files, strength } = judged;
  const said = why === null ? { words, files } : read;
  return lines(
    said === null ? `${mark} came as words to the coordinator.` : `${mark}, ${person} wrote to the coordinator, ${when(at)}`, why === null && wrongHour(judged),
    said && said.words !== null && `Their words:\n${indented(said.words)}`, said && fromThem(mark, said.files),
    why === null ? signature(person, strength) : notTheirs(why, doubt), WORDS_ONLY,
  );
}
export const noWordsHere = (mark: string) => `The desk has no words ${mark}, or this is not the computer where the coordinator works, and only that one hears them. ${WORDS_ONLY}`;
export const news = (mark: string) => `${mark} only tells that a question was asked: front-desk show ${mark.slice(1)}.`;
export const elsewhere = (item: number, mark: string) => `Question ${item} has no answer ${mark}, or not among its last ten.`;

const goesOut = ({ shown: { files } }: Asked) => files.filter(({ goes_out }) => goes_out).length;
export const some = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
type Other = { is: 'other-place' | 'other-to'; agreed: string } | { is: 'other-text'; line: number } | { is: 'other-file'; path: string } | { is: 'file-missing'; name: string };
type Stands = 'refused' | 'words' | 'begun' | 'taken-back' | 'over' | 'waits';
type Used = {
  is: 'used' | 'needless' | 'no-answer' | 'not-the-last' | 'not-signed' | 'declined' | 'only-words' | 'words-beside' | 'other-pick' | 'not-asked-here' | 'not-as-asked' | 'used-before' | 'went-back' | 'stopped' | 'cut' | 'elsewhere' | Other['is'];
  of: { item: string; kind: Asked['kind']; agree: { place: string; to: string } | null; out: number; isAfar: boolean; area: string | null; short: string | null };
  answer: Judged | null; other: Other | null; before: { at: string; on: string | null; what: string | null } | null; stands: { as: Stands; at: string | null } | null;
};
function unlike(other: Other, text: string): string {
  switch (other.is) {
    case 'other-text': return `NO. ${text} is not the text that was agreed to. The first difference is in line ${other.line}.`;
    case 'other-place': return `NO. It was agreed to for another place: ${other.agreed}`;
    case 'other-to': return `NO. It was agreed to for somebody else: ${other.agreed}`;
    case 'other-file': return `NO. ${other.path} is none of the files that were agreed to.`;
    default: return `NO. ${other.name} was to go out with the text, and you do not name it: --file <path>`;
  }
}
const ONCE = 'One consent is one order.';
/** Why nobody can carry out a consent of another area now. Only whoever knows all that goes out with it hears that, and never a word of the person. */
const ELSEWHERE: Readonly<Record<Stands, (at: string) => string>> = {
  refused: () => 'NO. It was refused.',
  words: () => 'NO. They wrote something, and agreed to nothing.',
  begun: (at) => `NO. Another computer took it${at}. ${ONCE}`,
  'taken-back': (at) => `NO. It was taken back${at}.`,
  over: (at) => `NO. Its question was taken back or closed${at}.`,
  waits: () => 'NO. Nobody has agreed to it yet.',
};
/** Of a number of which this computer may hear nothing it says the same as of one that never was. */
export const notHere = (item: number) => `NO. Question ${item} is not here. A consent of another area is only found by whoever names all that goes out exactly as it was asked: --text <file>, --place "...", --to "...", and --file <path> for each file.`;
/** No second letter comes to a computer that did not ask. */
const inDoubtAfar = (doubt: Doubted) => `${inDoubt(doubt)[0]} ${doubt.again === null ? 'No letter comes here when that is clear, so type the same again later.' : `It has to be asked anew from ${when(doubt.again)} on, where it was asked.`}`;
const names = (files: readonly { name: string }[]) => files.map(({ name }) => name).join(', ');
/** What stands beside a yes, to be read before anybody acts by it. The files of another area stay there, so only its thread can say what they hold. */
function beside({ words, files, person }: Judged, { item, area }: Used['of']): string {
  const lies = files.length === 0 ? null : area === null ? `${person} put ${some(files.length, 'file')} beside it: front-desk files ${item} <folder>` : `${names(files)} ${files.length === 1 ? 'is' : 'are'} with it. Ask ${area}'s thread what ${files.length === 1 ? 'it says' : 'they say'}.`;
  return lines(
    words !== null && `NOT YET. ${person} wrote beside it:\n${indented(words)}`, lies && `${words === null ? 'NOT YET. ' : ''}${lies}`,
    area === null ? 'Read it, then type the same with --words-read. Ask anew only when it speaks against what was agreed or changes it, never just because something stands there.'
      : `Read it, then type the same with --words-read. Only when it speaks against what was agreed or changes it, leave it and tell ${area}'s thread.`,
  );
}
/** Whether somebody may act now. Only what begins with YES is a yes. `text`: the name of the file with what is about to go out. */
export function used({ is, of, answer, other, before, stands }: Used, text = 'This'): string {
  if (other) return unlike(other, text);
  const [who, { item, kind, agree: sent, out, area, short }] = [answer?.person ?? 'Nobody', of];
  const did = kind === 'consent' ? `agreed ${when(answer?.at ?? '')} to exactly this text${out > 0 ? ` and ${out === 1 ? 'this file' : `these ${out} files`}` : ''}` : `chose ${letterOf(answer?.pick ?? null)}, ${answer?.choice}`;
  const said = answer?.words != null && `Beside it stands:\n${indented(answer.words)}`;
  const about = short !== null && `It answers question ${item}: ${short}`;
  switch (is) {
    case 'used': return lines(`YES. ${who} ${did}${sent ? '' : `, ${when(answer?.at ?? '')}`}. Checked on this computer.`, about, answer && wrongHour(answer), sent && `It goes to ${sent.to}: ${sent.place}`, said, `This counts once, and it was now. Afterwards: front-desk done ${item}, or with --unknown when nobody can tell whether it worked.`);
    case 'needless': return lines(`YES. ${kind === 'steps' ? `${who} says that the steps are done` : `${who} ${did}`}, ${when(answer?.at ?? '')}. Checked on this computer.`, about, answer && wrongHour(answer), said, 'It can be undone, so nothing was used up.');
    case 'elsewhere': return stands ? ELSEWHERE[stands.as](stands.at === null ? '' : ` ${when(stands.at)}`) : ELSEWHERE.waits('');
    case 'no-answer': return `NO. No answer to question ${item} holds: nobody has answered it, or the answer was taken back.`;
    case 'not-the-last': return `NO. That is not the answer to question ${item} that holds now${area === null ? `: front-desk show ${item}` : '.'}`;
    case 'not-signed': return answer?.doubt ? `${answer.doubt.again === null ? 'NOT YET' : 'NO'}. ${of.isAfar ? inDoubtAfar(answer.doubt) : doubtful(answer.doubt)}` : `NO. ${notTheirs(answer?.why ?? '')}`;
    case 'declined': return `NO. ${who} does not agree to the text. Nothing goes out.`;
    case 'only-words': return `NO. ${who} wrote, and ${kind === 'consent' ? 'agreed to' : 'chose'} nothing. Mend the question by the words: front-desk show ${item}`;
    case 'words-beside': return answer ? beside(answer, of) : '';
    case 'other-pick': return `NO. ${who} ${did}.`;
    case 'not-asked-here': return `NO. Question ${item} was not asked from this computer, so nobody here can tell whether it still reads as it was asked. Its answer is used on the computer that asked.`;
    case 'not-as-asked': return `NO. ${otherwise(item)}`;
    case 'used-before': return before?.what === null ? `NO. ${before.on} took it ${when(before.at)}. ${ONCE}` : `NO. It was used${before ? ` ${when(before.at)}${before.on === null ? '' : ` on ${before.on}`}, for "${before.what}"` : ' already'}. One ${kind === 'consent' ? 'consent' : 'answer'} is one order.`;
    case 'went-back': return 'NO. The desk went back to a copy, and nobody knows whether this was used or taken back. Look whether it was done already, then ask anew.';
    case 'stopped': return `NO. It was used before, and since then ${who} wanted to stop it. Do not do it.`;
    default: return `Nobody knows. A run of this program used it${before ? ` ${when(before.at)}, for "${before.what}"` : ''} and was cut, perhaps after its YES. It never says a second one. Look at the place itself whether it was done, and then: front-desk done ${item}, or with --unknown when nobody can tell. When it was surely not done, ask anew.`;
  }
}
/** The call may have reached the desk. The next one goes under the same name, so it gets what the first one would have got. */
export const unheard = 'NOT YET. This computer has heard no answer of the desk, so nothing may be done. It is not a no either. Type exactly the same again: that gets the YES of this call, or a NO when it was stopped meanwhile.';
export const notNoted = 'NOT YET. The desk took it as used, but this computer could not write that down in ~/.config/front-desk/asked.jsonl, so nothing may go out. Make room on the disk and type exactly the same again.';
export const done = (known: boolean) => known ? 'Noted: it was done.' : 'Noted: nobody can tell whether it was done. Do not do it a second time to be sure.';
/** Of the end of an act these mean something else than of a question. */
export const NOT_DONE: Readonly<Record<string, string>> = {
  'not-yours': 'Only the computer that took the answer can say that it was done, for only that one knows. The one that asked may say that nobody can tell: front-desk done <number> --unknown.',
  'no-consent': 'Nobody has used that answer up, so there is nothing that could be done by it. Before an act that a consent orders: front-desk use.',
  used: 'That it was done stands there already.',
};
export const nothingUsed = 'No answer to that question was used up. Before an act that a consent orders: front-desk use.';
export const replied = (item: number) => `Your words stand beside question ${item}. They call nobody.`;
export const nothingToReply = 'That question has no answer that holds, so there is nothing to reply to.';
export const said = 'It stands in the conversation. It calls nobody.';
const ends = (name: string) => `When it is over: front-desk alarm ${name} --over`;
export const ALARMED = {
  now: (name: string) => `Written down. It calls now. ${ends(name)}`,
  'at-7': (name: string) => `Written down. It calls at 7:00, for it is night there. When it may not wait until then, type the same with --night. ${ends(name)}`,
  nobody: (name: string) => `Written down. It stands on their page and calls nobody, for no device of theirs can be called. ${ends(name)}`,
  stood: (name: string) => `Written down. It stood there already, and one alarm calls once. ${ends(name)}`,
} as const;
/** Of an alarm these mean something else than of a question. */
export const NOT_ALARMED: Readonly<Record<string, string>> = {
  'not-yours': 'The desk takes no alarm from this computer. Whoever runs the desk names in its settings which ones may send one. Tell the person in the chat.',
  full: 'Too much is wrong on this computer already, so the desk did not take it. End what is over: front-desk alarm <name> --over. The same thing keeps the same name each time.',
};
export const over = (was: boolean) => was ? 'Written down.' : 'Nothing was wrong under this name here, so nothing had to end.';
export const released = (mark: string) => `${mark} goes out once more.`;

type Found = { item: number; project: string; short: string; since: string; answered: { mark: string; person: string; choice: string | null; words: string | null; went_back?: { copy: string } | undefined } | null };
const shortened = (text: string) => { const flat = text.replace(/\s+/g, ' '); return flat.length > 160 ? `${flat.slice(0, 160)}…` : flat; };
export const found = (all: readonly Found[], more: boolean) => all.length === 0 ? 'Nothing with these words.' : lines(
  ...all.map(({ item, project, short, since, answered }) => `${item}  ${since.slice(0, 10)}  ${project}: ${short}${answered ? `\n     ${[answered.mark, [answered.choice, answered.words].filter((one) => one !== null).map(shortened).join(' | '), answered.went_back && `(of the copy of ${when(answered.went_back.copy)})`].filter(Boolean).join('  ')}` : '  (no answer)'}`),
  more && `There are older ones: --before ${all.at(-1)?.item}`,
  'This only finds. Before you act on one: front-desk show <number> checks its signature.',
);
export const files = ({ saved, lost }: { saved: readonly string[]; lost: readonly string[] }) => lines(
  ...saved, saved.length + lost.length === 0 && 'No file belongs to it.',
  lost.length > 0 && `Not brought, because the desk does not have them as they were, or they could not be written: ${lost.join(', ')}.`,
);

export const TRUST = {
  compared: (person: string) => `This key of ${person} counts on this computer from now on.`,
  'counts already': (person: string) => `This key of ${person} counts on this computer already.`,
  'has ended': (person: string) => `This key of ${person} has ended on this computer and never counts here again. Only the digits of a new key let one in.`,
  'no such key': (person: string) => `No key that waits here for ${person} shows these digits, so none was let in. A new key takes a moment to come here: wait a minute and type the same again. When it is still not here, see whether the name and the digits are typed exactly as they stand on the screen, and with front-desk status whether the desk answers. A key that the desk does not tell of is handed in: --key <file>.`,
  'other page': (person: string) => `The digits are right, but this key of ${person} may also sign on a page that is none of this computer, so it does not count: "pages" in ~/.config/front-desk/computer.json.`,
  'not written': () => 'This computer could not write it down in ~/.config/front-desk/keys.jsonl, so the key does not count.',
  damaged: () => notTheirs('damaged-list'), 'could not ask': () => notTheirs('closed-list'),
} as const;

type Held = { person: string; from: string; others: number };
const othersOf = ({ person, others }: Held) => others === 0 ? `No other key of ${person} counts here, so no answer of theirs is called signed on this computer until the digits of a new one are typed: front-desk trust.` : `${others === 1 ? 'Another key' : `${others} other keys`} of ${person} still ${others === 1 ? 'counts' : 'count'} here.`;
export const DISTRUST = {
  shown: ({ person, from }: Held, digits: string) => `This is the key of ${person} from ${when(from)}. It has not ended. Only their own words end it here, and for good: front-desk distrust ${digits} --quotes "..."`,
  ended: (held: Held) => `The key of ${held.person} from ${when(held.from)} has ended on this computer and never counts here again, whatever the desk says of it. ${othersOf(held)}`,
  'was ended': (held: Held) => `The key of ${held.person} from ${when(held.from)} had ended on this computer before. ${othersOf(held)}`,
} as const;
export const NOT_ENDED = {
  'no such key': 'No key that this computer knows has these digits, so none has ended. See whether they are typed exactly as they stand there.',
  'not written': 'This computer could not write it down in ~/.config/front-desk/keys.jsonl, so the key counts as before.',
  damaged: 'Nothing has ended: ~/.config/front-desk/keys.jsonl holds a line that nobody can read. Until it is mended no signature counts on this computer.',
  'could not ask': 'Nothing has ended: ~/.config/front-desk/keys.jsonl cannot be read.',
} as const;

export const inFours = (digits: string) => digits.replace(/.{4}(?!$)/g, '$& ');
type FirstKey = { digits: string; page: string; until: string | null; runs: { since: string; keys: number } | null; taken: readonly { at: string; answers: number; digits: string }[] };
const answeredBy = (answers: number) => answers === 0 ? 'It had answered nothing.' : answers === 1 ? 'It had given one answer.' : `It had given ${answers} answers.`;
export const firstKey = ({ digits, page, until, runs, taken }: FirstKey) => until === null
  ? `Somebody has run this page since ${runs?.since}, with ${runs?.keys === 1 ? '1 key' : `${runs?.keys} keys`}. Nothing was changed.\nTo take away all keys and begin again: front-desk first-key --again`
  : lines(
    ...taken.map(({ at, answers }) => `The key made at ${at} is taken away. ${answeredBy(answers)}`),
    `${page}  ${inFours(digits)}  ${until}`,
    taken.length > 0 && `\nOn each computer that acts by their answers ${taken.length === 1 ? 'that key counts' : 'those keys count'} until it is ended there, with their own words:\n${taken.map(({ digits: its }) => `front-desk distrust ${inFours(its)} --quotes "..."`).join('\n')}`,
  );
export const NO_FIRST_KEY: Readonly<Record<string, string>> = { 'not-yours': 'This computer does not print the digits for a first key. The settings of the desk name the one that does, under "first_keys": the computer on which the desk runs.' };

export const NO_ANSWERS: Readonly<Record<string, string>> = { 'not-yours': 'This computer does not get all answers of its area at once. The settings of the desk name those that do, under "answers". front-desk show gives one question with its answers.' };
export const noMark = 'It takes the number of a question, such as 141, or of one answer, such as 141/2.';
export const noLetter = 'It takes the mark of a letter as it stands in the thread: 141/2, C141, W12 or Q141.';
export const noWhat = 'Say what is done with it and where, for whoever reads it later: front-desk use 141 --for "the mail to Alder Parcel" --text mail.txt, or --pick B when they chose';
export const noReply = 'It takes the number and the words: front-desk reply 141 "..."';
export const noSince = 'Say since when: --since 8:52 for the last time it was so late here, or with the day and the zone: --since 2031-03-10T09:00Z';
export const noAnswers = 'It is for a script, and takes the moment with its zone: front-desk answers --since 2031-03-10T09:00Z --json';
export const noAlarm = `The text comes in by itself. Its first line is what they read when it calls:
front-desk alarm nightly-copy --since 8:52 <<'END'
The nightly copy stopped
The disk for the copies is full. The copy of yesterday is whole.
END`;
export const noAlarmName = 'It takes a short name for what is wrong, always the same for the same thing: letters, digits, dots and hyphens, such as front-desk alarm nightly-copy. The same name calls once until it is over.';
export const overAlone = 'To end it takes the name alone: front-desk alarm nightly-copy --over';
export const noWords = 'It takes the words to look for: front-desk find days return';
export const noFolder = 'It takes the number and the folder: front-desk files 141 <folder>, or front-desk files W12 <folder> for words to the coordinator';
export const noDigits = 'It takes the 20 digits as the person reads them from their own screen, and their name: front-desk trust 1234 5678 9012 3456 7890 --person "..." Never look the digits up yourself.';
export const noKeyToEnd = 'It takes the 20 digits of the key, and says whose it is. With the words of that person it ends the key on this computer: front-desk distrust 1234 5678 9012 3456 7890 --quotes "..."';
export const noSay = 'It takes the file with the text, or - when the text comes in by itself.';
