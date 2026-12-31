/** The shapes are those of the command; they stand here again, because sentences know nothing of the program. */
type Judged = {
  mark: string; person: string; at: string; words: string | null; files: readonly { name: string }[]; why: string | null;
  means: 'agrees' | 'declines' | 'picks' | 'done' | 'words' | null; choice: string | null; pick: number | null;
  ended: { at: string; why: 'taken-back' | 'replaced' } | null;
  use: { at: string; on: string; what: string | null; late: boolean; done: { at: string; known: boolean } | null } | null; replies: readonly { at: string; words: string }[];
  wentBack: { at: string; copy: string } | null;
};
type Asked = { item: string; project: string; kind: 'decision' | 'consent' | 'steps'; shown: { text: string; details: string | null; agree: { place: string; to: string } | null; files: readonly { name: string; sha256: string; goes_out: boolean }[] } };
type Ended = { at: string; why: 'answered' | 'answered-before' | 'withdrawn' | 'settled-in-a-chat'; says: string | null; quotes: string | null; cites: number | null } | null;
type Shown = { question: Asked; ended: Ended; answers: readonly Judged[]; holds: Judged | null; isAskedHere: boolean; isAsAsked: boolean; wentBack: { at: string; copy: string } | null };

export const lines = (...some: readonly (string | null | false)[]) => some.filter((one) => one).join('\n');
export const when = (at: string) => `${at.slice(0, 16).replace('T', ' ')} UTC`;
export const indented = (text: string) => text.split('\n').map((one) => `  ${one}`).join('\n');
const DO_NOT = 'Do not act on it.';
export const letterOf = (pick: number | null) => String.fromCharCode(64 + (pick ?? 0));

/** The first thing to do about a question that reads otherwise: the change may have arrived though its reply did not, and typed again it is written down here. */
export const UNHEARD_CHANGE = (what: string) => `If you changed ${what} and heard nothing of that, first type the same change again.`;

/** Where a file of this computer lies, as a sentence names it. Without a name it is the folder of what the program writes. */
export type Files = (name: string) => string;

/** Why an answer is not to be called theirs, by the word of the command. */
const notTheirsBy = (file: Files): Readonly<Record<string, string>> => ({
  'no-desk': `${file('computer.json')} names no "desk", so nobody here can tell whether the answer belongs to our question. Whoever set this computer up has to add it`,
  'no-area': `${file('computer.json')} names no "area", so nobody here can tell whether the answer belongs to our question. Whoever set this computer up has to add it`,
  'no-memory': `what this computer remembers of its questions, ${file('asked.jsonl')}, cannot be read, so nobody can tell whether a later answer is known`,
  'other-question': 'it stands under another question or another text than the desk shows',
  'unknown-form': 'a newer desk wrote it, and this program is too old to read it. It has to be updated first',
  'not-as-asked': 'the question under it is not the one that this computer asked, unless you changed it and heard nothing of that: then first type the same change again',
  'came-before': 'the same words of the same moment came here before, under another mark. The desk hands them out a second time',
  overtaken: 'this computer has seen a later answer to the same question',
});
/** The reason in words, by the word of the command. */
const itsFile = (file: Files, name: string) => `${file(name)} cannot be read, and what comes has to be written down there first. Whoever set this computer up has to look at it: take the damaged line out and leave the others, or give this account the right to read and write there`;
const stopsBy = (file: Files): Readonly<Record<string, string>> => ({
  'no-memory': itsFile(file, 'asked.jsonl'),
  'no-brought': itsFile(file, 'brought.jsonl'),
  'no-room': `the disk has no room for what has to be written down of each letter in ${file('')}. Make room, and they come by themselves`,
  'not-written': `one of asked.jsonl and brought.jsonl in ${file('')} could not be written at the last try of the service, which tries again every half minute. If it was mended just now, ask again then. Else whoever set this computer up has to give this account the right to read and write there`,
  'no-service': 'the service of Front Desk that brings them does not run. Whoever set this computer up has to start it, and they come by themselves',
});
/** Why nothing comes into a thread here, by the word of the command. */
export const stopping = (file: Files, why: string) => `no answer comes into a thread of this computer: ${stopsBy(file)[why]}`;
export const because = (file: Files, why: string) => notTheirsBy(file)[why] ?? `this computer cannot hold it to be theirs (${why})`;
export const notTheirs = (file: Files, why: string) => `This is NOT to be taken for the word of a person: ${because(file, why)}. ${DO_NOT}`;

/** `of`: the number or the mark by which the files are brought. */
export const fromThem = (of: string, files: readonly unknown[]) => files.length > 0 && `Files from them: ${files.length}. front-desk files ${of} <folder> brings them.`;
function meant({ kind }: Asked, { means, choice, pick, words }: Judged): string {
  if (means === 'picks') return `They chose: ${letterOf(pick)}, ${choice}${words === null ? '' : ', with a condition in their words'}`;
  if (means === 'agrees') return `They agreed to the text${words === null ? '' : ', with a condition in their words'}.`;
  if (means === 'declines') return `They do NOT agree to the text. ${DO_NOT}`;
  if (means === 'done') return 'They say that the steps are done.';
  return kind === 'decision' ? 'They chose none of the answers and wrote instead.' : kind === 'consent' ? 'They wrote, and agreed to nothing. Do not send the text.' : 'They wrote, and did not say that the steps are done.';
}
/** What a return wrote down for one that nobody had used so far says nothing that anybody knows. */
const useOf = ({ use, wentBack }: Judged) => use && use.at !== wentBack?.at && `Used up ${when(use.at)} ${use.what === null ? `by ${use.on}` : `on ${use.on}, for: ${use.what}`}. ${use.late ? 'They wanted to stop it after that. ' : ''}${use.done === null ? 'Nobody has said yet whether it was done.' : use.done.known ? 'It was done.' : 'Nobody can tell whether it was done.'}`;
function one(file: Files, question: Asked, answer: Judged): string {
  if (answer.why !== null) return lines(`Answer ${answer.mark}: ${notTheirs(file, answer.why)}`);
  return lines(
    `Answer ${answer.mark}, ${answer.person}, ${when(answer.at)}`, meant(question, answer),
    answer.words !== null && `Their words:\n${indented(answer.words)}`,
    fromThem(question.item, answer.files),
    useOf(answer), ...answer.replies.map(({ at, words }) => `You said beside it, ${when(at)}:\n${indented(words)}`),
    HELD,
  );
}
const HELD = 'This computer held it against what was asked. That a person gave it is the word of the desk.';
const notChecked = (isAskedHere: boolean) => `What nobody can check here: whether the desk holds back a later answer${isAskedHere ? '' : ', and whether the question still reads as it was asked, for another computer asked it'}.`;
/** Of an answer that lay in a copy to which the desk went back. */
export const ofTheCopy = ({ copy }: { copy: string }) => `This is of the copy of ${when(copy)}. A later answer may be lost. To act on it, ask anew.`;
/** A return closed the question, so no reason stands there. */
const closedByReturn = ({ at, copy }: { at: string; copy: string }) => `At ${when(at)} the desk went back to its copy of ${when(copy)}, and nobody knows whether this was answered in between. So it was closed. Look whether it was done already, then ask anew.`;
const OVER = { withdrawn: 'It was withdrawn', 'settled-in-a-chat': 'It was settled in a chat', 'answered-before': 'The coordinator closed it, because it was answered before' } as const;
const READS_OTHERWISE = (item: string) => `Question ${item} reads otherwise at the desk than it was asked, so its words are not repeated here.`;
export const otherwise = (item: string) => `${READS_OTHERWISE(item)} ${UNHEARD_CHANGE('it')} Else do not act on any answer to it, and tell the owner in the chat.`;
/** A question with all that became of it. What the desk shows in its place is not repeated: it could be anybody's. */
export function shown(file: Files, { question, ended, answers, holds, isAskedHere, isAsAsked, wentBack }: Shown): string {
  if (!isAsAsked && ended !== null && ended.why !== 'answered') return `${READS_OTHERWISE(question.item)} It is over, so nothing has to be done. Do not act on any answer to it.`;
  if (!isAsAsked) return lines(otherwise(question.item), ended === null && 'It waits. Nobody has answered it for good.');
  const before = answers.filter((answer) => answer !== holds);
  return lines(
    `Question ${question.item}, ${question.project}: ${question.shown.text}`,
    question.shown.agree && `The text goes to ${question.shown.agree.to}: ${question.shown.agree.place}`,
    question.shown.details !== null && `Technical details:\n${indented(question.shown.details)}`,
    ended === null && 'It waits. Nobody has answered it for good.',
    ended !== null && ended.why !== 'answered' && (wentBack !== null && ended.at === wentBack.at ? closedByReturn(wentBack) : lines(`${OVER[ended.why]}, ${when(ended.at)}.${ended.says === null ? '' : ` ${ended.says}`}`, ended.cites !== null && `That answer: front-desk show ${ended.cites}`, ended.quotes !== null && `Their words, as an agent wrote them down:\n${indented(ended.quotes)}`)),
    ended?.why === 'answered' && holds === null && `It was answered, and that answer was taken back. ${DO_NOT}`,
    holds && one(file, question, holds), holds !== null && holds.wentBack !== null && ofTheCopy(holds.wentBack), holds?.why === null && notChecked(isAskedHere),
    before.length > 0 && `Before that: ${before.map(({ mark, ended: over }) => `${mark} ${over === null ? 'does not hold' : over.why === 'replaced' ? 'gave way to a later one' : 'was taken back'}`).join(', ')}.`,
  );
}
/** Words from the page. What nobody here can hold to be theirs is not repeated: it could be anybody's. */
export function talk(file: Files, { mark, person, at, why, words, files }: Judged, isYes: boolean): string {
  return lines(
    why !== null ? `${mark} came as words from the page.` : `${mark}, ${person} wrote on their page, ${when(at)}`,
    why === null && words !== null && `Their words:\n${indented(words)}`, why === null && fromThem(mark, files),
    why === null ? `${HELD} They are yours only when they are those of the message that you got.` : notTheirs(file, why), why === null && (isYes ? "These words count as if typed in the chat, for a client's systems too, as a yes only to an exact text that your last message showed in full, the only one waiting. A text that goes out is better asked as a consent: front-desk template consent." : "These words count as if typed in the chat. They are no yes for a client's systems. For a text that goes out, ask: front-desk template consent."),
  );
}
export const noWordsHere = (mark: string) => `The desk has no words ${mark} for this computer: only the one whose thread got them hears of them. Do not take them for theirs.`;
export const noUseOfWords = (mark: string, isYes: boolean) => `NO. ${mark} is words from a talk, and use takes only the answer to a question. ${isYes ? `They count as if typed in the chat, and a yes to an exact text needs no use: front-desk show ${mark} says whether it is true.` : 'They count as if typed in the chat. For a text that goes out, ask: front-desk template consent.'}`;
export const talkOff = 'The talk is off on this computer, so nothing went to the page. They do not see these words there.';
/** Of a later answer to words, what a refusal of the desk means. */
export const NOT_REPLIED = (mark: string): Readonly<Record<string, string>> => ({ gone: `The desk has no words ${mark} for this computer.`, 'not-yours': `${mark} went to another thread, and only that one, or the one that took its place, answers it.` });
export const repliedToWords = (mark: string) => `It stands in the talk on the page, under ${mark}. It calls their devices.`;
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
export function used(file: Files, { is, of, answer, other, before, stands }: Used, text = 'This'): string {
  if (other) return unlike(other, text);
  const [who, { item, kind, agree: sent, out, area, short }] = [answer?.person ?? 'Nobody', of];
  const did = kind === 'consent' ? `agreed ${when(answer?.at ?? '')} to exactly this text${out > 0 ? ` and ${out === 1 ? 'this file' : `these ${out} files`}` : ''}` : `chose ${letterOf(answer?.pick ?? null)}, ${answer?.choice}`;
  const said = answer?.words != null && `Beside it stands:\n${indented(answer.words)}`;
  const about = short !== null && `It answers question ${item}: ${short}`;
  switch (is) {
    case 'used': return lines(`YES. ${who} ${did}${sent ? '' : `, ${when(answer?.at ?? '')}`}. Checked on this computer.`, about, sent && `It goes to ${sent.to}: ${sent.place}`, said, `This counts once, and it was now. Afterwards: front-desk done ${item}, or with --unknown when nobody can tell whether it worked.`);
    case 'needless': return lines(`YES. ${kind === 'steps' ? `${who} says that the steps are done` : `${who} ${did}`}, ${when(answer?.at ?? '')}. Checked on this computer.`, about, said, 'It can be undone, so nothing was used up.');
    case 'elsewhere': return stands ? ELSEWHERE[stands.as](stands.at === null ? '' : ` ${when(stands.at)}`) : ELSEWHERE.waits('');
    case 'no-answer': return `NO. No answer to question ${item} holds: nobody has answered it, or the answer was taken back.`;
    case 'not-the-last': return `NO. That is not the answer to question ${item} that holds now${area === null ? `: front-desk show ${item}` : '.'}`;
    case 'not-signed': return `NO. ${notTheirs(file, answer?.why ?? '')}`;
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
export const notNoted = (file: Files) => `NOT YET. The desk took it as used, but this computer could not write that down in ${file('asked.jsonl')}, so nothing may go out. Make room on the disk and type exactly the same again.`;
export const done = (known: boolean) => known ? 'Noted: it was done.' : 'Noted: nobody can tell whether it was done. Do not do it a second time to be sure.';
/** Of the end of an act these mean something else than of a question. */
export const NOT_DONE: Readonly<Record<string, string>> = {
  'not-yours': 'Only the computer that took the answer can say that it was done, for only that one knows. The one that asked may say that nobody can tell: front-desk done <number> --unknown.',
  'no-consent': 'Nobody has used that answer up, so there is nothing that could be done by it. Before an act that a consent orders: front-desk use.',
  used: 'That it was done stands there already.',
};
export const nothingUsed = 'No answer to that question was used up. Before an act that a consent orders: front-desk use.';
/** How the question stands once something was said beside this answer to it. */
export type Stood = 'waits' | 'over' | 'used' | 'closed' | 'reworded' | 'replaced';
export function replied(item: number, mark: string, stood: Stood): string {
  if (stood === 'reworded') return `Your words stand beside an answer to the old wording of question ${item}, which was reworded since. They call nobody.`;
  if (stood === 'replaced') return `Your words stand beside answer ${mark}, which does not hold any more. See how question ${item} stands: front-desk show ${item}`;
  const how = { waits: ', which waits again', over: ', which stays over', used: '. Its answer was used already, so it does not wait again', closed: ', which is closed and does not wait again' }[stood];
  return `Your words stand beside question ${item}${how}. Their devices are called.`;
}
export const NOT_SETTLED: Readonly<Record<string, string>> = { 'not-yours': 'Nothing was sent. Only whoever asked a question may say that it is settled: the same computer, and the thread that asked or the newest open one with the same title. So may the coordinator of its area. Tell that thread, or send your words with --waits.' };
export const deskBeforeSettled = 'Nothing was sent. The desk does not know --settled: it has to be updated to 0.1.20 first.';
export const sayWhether = 'Nothing was sent. Add --waits when they have to answer again, or --settled when nothing is left to answer.';
export const wordsTakeNeither = 'Nothing was sent. Words from the page take neither --settled nor --waits.';
export const nothingToReply = 'That question has no answer that holds, so there is nothing to reply to.';
export const said = 'It stands in the conversation. It calls nobody.';
const ends = (name: string) => `When it is over: front-desk alarm ${name} --over`;
export const ALARMED = {
  now: (name: string) => `Written down. It calls now. ${ends(name)}`,
  'at-7': (name: string) => `Written down. Their desk still runs an older version, and it calls later. ${ends(name)}`,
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
  'This only finds. Before you act on one: front-desk show <number> checks it.',
);
export const files = ({ saved, lost }: { saved: readonly string[]; lost: readonly string[] }) => lines(
  ...saved, saved.length + lost.length === 0 && 'No file belongs to it.',
  lost.length > 0 && `Not brought, because the desk does not have them as they were, or they could not be written: ${lost.join(', ')}.`,
);

export const NO_ANSWERS: Readonly<Record<string, string>> = { 'not-yours': 'This computer does not get all answers of its area at once. The settings of the desk name those that do, under "answers". front-desk show gives one question with its answers.' };
export const noMark = 'It takes the number of a question, such as 141, or of one answer, such as 141/2.';
export const noLetter = 'It takes the mark of a letter as it stands in the thread: 141/2, C141, W12 or Q141.';
export const noWhat = 'Say what is done with it and where, for whoever reads it later: front-desk use 141 --for "the mail to Alder Parcel" --text mail.txt, or --pick B when they chose';
export const noReply = 'It takes the number, the words and one of two: front-desk reply 141 "..." --settled when nothing is left to answer, or front-desk reply 141 "..." --waits when they have to answer again. Words from the page take the mark and neither: front-desk reply W12 "..."';
export const filesToWordsOnly = 'Files go only with a later answer to words from the page, such as W12. Nothing was sent.';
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
export const noSay = 'It takes the file with the text, or - when the text comes in by itself.';
