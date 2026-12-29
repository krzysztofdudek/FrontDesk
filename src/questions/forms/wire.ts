import { also, address, closed, either, list, moment, only, orNull, pageAddress, spelled, sum, text, whole, yesOrNo, type Form, type Of } from '../../shared/domain/closed.ts';
import { FOLDER } from '../../shared/domain/spelled.ts';
import { WENT_BACK } from '../../shared/domain/went-back.ts';
import { COPIED, WHOLE_COPY } from '../../shared/domain/whole-copy.ts';

/**
 * All that goes between the desk and a computer that asks, carries letters or acts by an answer.
 *
 * A computer sends a call to `POST /computer`, signed like the request of a device: the headers `front-desk-device` (the public half of
 * its key), `front-desk-at` and `front-desk-signature`, over `readingText` of `shared/both/text.js` with the door `computer`. The desk
 * answers with a `Reply` of the same `do`, or with a `Refused`. Whoever the desk does not know gets the bytes of a page that is not there.
 *
 * Every field is there, and `null` stands where there is nothing. A field more is refused, and `at` names the place that does not fit.
 * Only a desk that went back to a copy says `went_back`, with when and to which: beside what it answers from then on, and in each answer that the copy held, which orders nothing any more.
 *
 * A call that changes something has an `id` that the computer makes up. When its answer was lost, the computer sends the same call with the
 * same `id`, and gets the answer of the first one. A question is never asked twice that way. A call that was refused has changed nothing, so
 * the same `id` may come again after it was mended.
 */
export const FORM = 1;

/** In bytes: no call is larger, no answer to one, and no piece of a file. Files go beside a call. */
export const CALL_MOST = 1_000_000;
export const REPLY_MOST = 10_000_000;
export const PIECE_MOST = 8_000_000;
/** So much of what somebody said in the thread of the coordinator goes in one call: letters of a text, files with it, letters of a name, and things said. What is longer is cut there. */
export const THERE_MOST = { text: 100_000, files: 24, name: 200, said: 50 } as const;
export const KINDS = ['decision', 'consent', 'steps'] as const;

const id = spelled(/^[\w-]{16,64}$/);
const number = whole(1);
/** The name of a letter, which also stands in the thread: `141/2`, `C141` when somebody else closed the question, `W12` for words to the coordinator, `Q141` for the news of a question. */
const mark = spelled(/^(\d{1,9}\/\d{1,6}|[CWQ]\d{1,9})$/);
const name = text(120);
const print = spelled(/^1:[\da-f]{64}$/);
const key = spelled(/^[\w-]{1,2000}$/);
const line = text(300);
/** What a choice leads to, an advice, what stands still and what happens without an answer take more words. */
const effect = text(400);
/** A word that another file decides. */
const word = spelled(/^[a-z-]{1,40}$/);
/** By what name a computer knows one thing that is wrong there. */
const trouble = spelled(/^[\w.-]{1,64}$/);

/** The thread that asks, as T3 names it. Its title finds the one that took its place. */
const THREAD = closed({ id: text(200), title: name });
export type Thread = Of<typeof THREAD>;

/** `goes_out`: the file goes out with the text of a consent. Any other lies there to be looked at. */
const FILE = closed({ name: text(200), sha256: sum, bytes: whole(1, 500_000_000), type: text(120), says: orNull(line), goes_out: yesOrNo });
export type File = Of<typeof FILE>;
/** A file with a later answer to words. */
const SENT_FILE = closed({ name: text(200), sha256: sum, bytes: whole(1, 500_000_000), type: text(120) });
const OPTION = closed({ choice: text(120), leads: effect, recommended: orNull(effect), preview: list(list(text(120), 2, 2), 8) });
const STEP = closed({ text: text(1000), open: orNull(address), copy: orNull(text(4000)) });

/** What only one kind has is empty at the others. `weight` is 0 when nothing waits for the answer, and 3 when work stands still. */
export const QUESTION = also(closed({
  kind: only(...KINDS),
  /** The matter in a few words, for a list and a call. */
  short: text(45),
  /** One sentence: what is decided, agreed to or done. */
  text: line,
  context: text(20_000), details: orNull(text(20_000)),
  /** A decision: two to four answers. */
  options: list(OPTION, 4),
  /** A consent: the whole text letter for letter, where it goes and to whom. */
  agree: orNull(closed({ text: text(200_000), place: line, to: line })),
  /** What only the person can do, one after the other. */
  steps: list(STEP, 20),
  /** What happens once the text is agreed to or the steps are done. */
  does: orNull(line),
  files: list(FILE, 24), links: list(address, 12),
  weight: whole(0, 3), stands: orNull(effect), stands_short: orNull(text(25)),
  /** What the agent does until there is an answer, and what happens without one. */
  meanwhile: orNull(line), without: orNull(effect),
  /** Only an exact `false` lets a person answer without a finger. */
  permanent: yesOrNo, permanent_says: orNull(line),
  by: orNull(moment),
  /** A number that it had before. */
  was: orNull(text(20)),
}), (one) =>
  (one.kind === 'decision') !== (one.options.length > 1) || (one.kind !== 'decision' && one.options.length > 0) ? 'options'
  : (one.kind === 'consent') !== (one.agree !== null) ? 'agree'
  : (one.kind === 'steps') !== (one.steps.length > 0) ? 'steps'
  : one.kind === 'decision' && one.does !== null ? 'does'
  : one.kind !== 'consent' && one.files.some(({ goes_out }) => goes_out) ? 'files'
  : (one.kind === 'consent' && one.permanent === false) || (one.kind === 'steps' && !(one.permanent === false)) ? 'permanent'
  : (one.weight === 0) !== (one.stands === null) ? 'stands'
  : one.stands === null && one.stands_short !== null ? 'stands_short' : null);
export type Question = Of<typeof QUESTION>;

/** A question as the desk keeps it. The page shows this, and the print covers all of it but `print`, `for` and `asks`. */
const ASKED = closed({ desk: name, area: name, item: spelled(/^\d{1,9}$/), project: name, kind: only(...KINDS), print, since: moment, asks: orNull(name), for: orNull(name), shown: QUESTION });
export type Asked = Of<typeof ASKED>;

/** What a person gave, with the text that they signed. The computer that acts gives both to its own checker, with its own list of keys, and believes nothing else here. */
const anything: Form<Readonly<Record<string, unknown>>> = (one, at = '') => typeof one === 'object' && one !== null && !Array.isArray(one) ? null : { at, why: 'kind' };
const PROOF = closed({ text: anything, signed: anything });
/**
 * One consent orders one act, and so does one answer that cannot be undone. `on` is the computer that took it. When that belongs to another area, only the area stands there, and `what` is null.
 * `late`: the person wanted it back after that. `done` is null while nobody knows that it was done, `known` is false when it is known that nobody knows, and its `on` said so.
 */
const USE = closed({ at: moment, on: name, what: orNull(line), late: yesOrNo, done: orNull(closed({ at: moment, known: yesOrNo, on: name })) });
/** It was taken back or a later one took its place, and since when. */
const ENDED = closed({ at: moment, why: only('taken-back', 'replaced') });
/** What stands nowhere until the desk goes back to a copy. */
const GONE_BACK = { went_back: WENT_BACK };
const ANSWER = closed({
  mark, person: name, at: moment,
  /** The question as it was when it was answered. */
  question: ASKED, proof: PROOF,
  ended: orNull(ENDED),
  use: orNull(USE),
  /** What the agent said beside it. */
  replies: list(closed({ at: moment, words: text(5000) }), 100),
}, GONE_BACK);
export type Answer = Of<typeof ANSWER>;
const COORDINATED = closed({ id: orNull(text(200)), title: name });
/** What a program hears that is no answer to a question. Words to the coordinator have a `to` and their signature. An answer that was taken back before its agent had it has neither: only its name is left, and that it ended. */
const BESIDE = also(closed({ mark, person: name, at: moment, question: orNull(only()), to: orNull(COORDINATED), proof: orNull(PROOF), ended: orNull(ENDED), use: orNull(only()), replies: list(only(), 0) }, GONE_BACK), (one) => (one.to === null) !== (one.proof === null) ? 'proof' : (one.to === null) !== (one.ended !== null) ? 'ended' : null);
export type Heard = Answer | Of<typeof BESIDE>;
const HEARD: Form<Heard> = (one, at) => typeof one === 'object' && one !== null && 'question' in one && one.question === null ? BESIDE(one, at) : ANSWER(one, at);

/** The program that brings letters, by a name that no other one on its computer has: the carrier keeps its own over a restart, and whoever waits for one answer makes one up. */
const program = spelled(/^[\w-]{1,64}$/);
/** Where a letter stands. `begun`: `by` writes it into this thread now, or was cut while it did. Whoever finds its own there looks for the mark in the thread first, and leaves that of another alone. */
const WAY = closed({ state: only('waits', 'begun'), at: moment, on: orNull(name), by: orNull(program), thread: orNull(THREAD) });
const wordsMark = spelled(/^W\d{1,9}$/);
const LETTER_FOR = { mark, at: moment, way: WAY };
/** The thread that asked. The one of the coordinator is known by its title alone, for nobody asked from it. */
const FOR_THREAD = { ...LETTER_FOR, to: THREAD };
const FOR_COORDINATOR = { ...LETTER_FOR, to: COORDINATED };
/**
 * What was said in the thread of the coordinator, by the name that T3 gives it there: what the person typed, or the last message of a turn in which they wrote. Keys and passwords were blacked out where it was read.
 * `text` is null for files without a word, and of those only the names go.
 */
const SAID_THERE = also(closed({ id: text(500), by: only('typed', 'answered'), at: moment, text: orNull(text(THERE_MOST.text)), files: list(text(THERE_MOST.name), THERE_MOST.files) }), (one) => one.text === null && one.files.length === 0 ? 'text' : null);
export type SaidThere = Of<typeof SAID_THERE>;
const LETTER = either('kind', {
  /** An answer, to the thread that asked. */
  answer: closed({ kind: only('answer'), ...FOR_THREAD, answer: ANSWER }),
  /** An answer that had arrived was taken back before anything began. `of` names its letter. */
  back: closed({ kind: only('back'), ...FOR_THREAD, item: number, title: line, person: name, of: mark }),
  /** What kept this computer from calling an answer signed was the page alone, and it knows that page again. Its own checker says what the answer is worth now. `of` names the first letter. */
  clear: closed({ kind: only('clear'), ...FOR_THREAD, answer: ANSWER, of: mark }),
  /** Whoever has to answer put the question off: until this moment, or until they sit at a computer. */
  later: closed({ kind: only('later'), ...FOR_THREAD, item: number, until: orNull(moment) }),
  /** The coordinator closed a question that others had asked. That is no answer to it. `cites`: the answer to an earlier question because of which it was closed, as that person signed it. `quotes`: their words from a chat, which nobody signed. */
  closed: closed({ kind: only('closed'), ...FOR_THREAD, item: number, title: line, why: orNull(line), quotes: orNull(text(20_000)), cites: orNull(ANSWER) }, /** The return closed it, for its answer orders nothing any more. */ GONE_BACK),
  /** Words that a person wrote to the coordinator, signed. */
  words: closed({ kind: only('words'), ...FOR_COORDINATOR, person: name, proof: PROOF }),
  /** A question was asked, for the coordinator to know. */
  news: closed({ kind: only('news'), ...FOR_COORDINATOR, item: number, project: name, title: line }),
});
export type Letter = Of<typeof LETTER>;

/** A row of the list of the threads of one computer. `working`: since when it works. `talked`: when the person last talked there. */
const ROW = closed({
  id: text(200), title: text(200), group: orNull(closed({ id: text(200), name: text(200) })), project: orNull(text(200)),
  lead: yesOrNo, child: yesOrNo, closed: yesOrNo, working: orNull(moment), asks: yesOrNo, talked: orNull(moment),
});
/** What the person said in a turn. Of words from the page only the mark goes, for the desk has them. */
const SAID_IN_TURN = also(closed({ id: text(500), at: moment, by: only('page', 'typed', 'maya'), mark: orNull(wordsMark), text: orNull(text(THERE_MOST.text)) }, /** T3 gave these words to the agent as the answer to a question in its own window. */ { answered: yesOrNo }), (one) => (one.by === 'page') !== (one.mark !== null) ? 'mark' : (one.by === 'page') !== (one.text === null) ? 'text' : null);
const WRITTEN = closed({ id: text(500), at: moment, text: text(20_000) });
/** A turn in which the person said something. `last` comes when it has ended, and `before` where others wrote into it after the person. */
const TURN = closed({ id: text(500), state: only('waits', 'held', 'cancelled', 'works', 'asks', 'ended', 'stopped'), since: moment, said: list(SAID_IN_TURN, THERE_MOST.said), last: orNull(WRITTEN), before: orNull(WRITTEN) });

const WRITES = { form: only(FORM), id };
const READS = { form: only(FORM) };
/** What versions up to 0.1.5 could say here when a desk moved. A computer and a desk of theirs refuse a call without the field, so it goes along and says nothing. */
const NOTHING: Form<null> = (one, at = '') => one === null ? null : { at, why: 'kind' };
/** Behind which one the next part of the answers begins. */
const PLACE = closed({ at: moment, mark });
export const CALL = either('do', {
  /** Asks. The files are named only; what the desk lacks of them it says as `no-file`, and once they are brought the same call goes again. */
  ask: closed({ do: only('ask'), ...WRITES, project: name, thread: orNull(THREAD), for: orNull(name), question: QUESTION, put_off: NOTHING }),
  /** A new wording in the place of the one with this print. Only the thread that asked may do it, or the one that took its place. */
  change: closed({ do: only('change'), ...WRITES, item: number, print, thread: orNull(THREAD), question: QUESTION }),
  /** Takes a question back, for the thread that asked or for the coordinator. `quotes` holds the exact words of the person, when they had settled it in a chat. */
  withdraw: closed({ do: only('withdraw'), ...WRITES, item: number, thread: orNull(THREAD), why: line, quotes: orNull(text(5000)), crossing: NOTHING }),
  /** The coordinator closes a question that was answered before, at the question `cites`. Whoever asked gets a letter with that answer. */
  close: closed({ do: only('close'), ...WRITES, item: number, thread: orNull(THREAD), cites: number }),
  /** Says something beside an answer. With `settled` nothing is left to answer; without it a question that was answered waits again. A desk before 0.1.20 refuses a call with `settled`. With a mark `W` it answers words after their turn, calls, and names the thread that says it, and it may bring files. A desk before 0.1.17 refuses a call with `files`, so none goes without one. */
  reply: closed({ do: only('reply'), ...WRITES, mark, words: text(5000) }, { thread: THREAD, files: list(SENT_FILE, 24, 1), settled: only(true) }),
  /**
   * Uses an answer up, just before the one act that it orders: a consent, or an answer that cannot be undone. `agreed` is the SHA-256 of all that is about to go out, as `sentText` spells it, and null at a decision.
   * `answer` is that of the signed text that this computer has checked: when another answer stands there now, nothing is taken. The same call gets the same yes again, unless the person wanted it back meanwhile.
   */
  use: closed({ do: only('use'), ...WRITES, mark, agreed: orNull(sum), answer: sum, what: line }),
  /** The act was done, which only the computer that took the answer can say, or nobody can tell, which the one that asked may say too. */
  done: closed({ do: only('done'), ...WRITES, mark, known: yesOrNo }),
  /** The coordinator says something to the person, outside an answer. */
  say: closed({ do: only('say'), ...WRITES, thread: THREAD, text: text(20_000) }),
  /** What was said in the thread of the coordinator, from the one computer where that works. It says each thing under the same name again, so twice is as good as once. */
  talk: closed({ do: only('talk'), ...READS, said: list(SAID_THERE, THERE_MOST.said, 1) }),
  /** A message that something is wrong, from a computer that the settings name for it. The same name from the same computer calls once until it is over; what comes meanwhile takes the place of its words. A desk before 0.1.18 calls at night only for one with `night`, which is why it is still sent. */
  alarm: closed({ do: only('alarm'), ...WRITES, name: trouble, from: name, since: moment, text: text(1000), night: yesOrNo }),
  /** What was wrong under this name on this computer is over. It calls nobody. */
  over: closed({ do: only('over'), ...WRITES, name: trouble }),
  /**
   * Eight new digits by which a first key of whoever runs the page comes in, once and within 15 minutes. The computer makes them up, and the desk hears their SHA-256 alone. While a key of theirs opens the page nothing happens, unless `again` takes all of them away.
   * Only for a computer that the settings name for it.
   */
  'first-key': closed({ do: only('first-key'), ...WRITES, digits: sum, again: yesOrNo }),
  /** Lets a letter go out once more that a computer had begun and never ended. Only after somebody has looked into the thread. */
  release: closed({ do: only('release'), ...WRITES, mark }),

  /** The questions that nobody has decided, by their numbers. `after` goes on behind the last one that came. */
  list: closed({ do: only('list'), ...READS, project: orNull(name), thread: orNull(text(200)), after: orNull(number) }),
  /** One question with everything that became of it. */
  show: closed({ do: only('show'), ...READS, item: number }),
  /** Words to the coordinator once more, by the name of their letter, for the computer where that works. */
  words: closed({ do: only('words'), ...READS, mark: wordsMark }),
  /**
   * A consent of another area, for a computer that the settings name for it, before it takes that with `use`. It changes nothing. `agreed` is the sum of all that is about to go out: text, place, recipient and files.
   * When that is not what was asked, to the letter, the answer is that of a number that never was.
   */
  look: closed({ do: only('look'), ...READS, item: number, agreed: sum }),
  /** Older ones by their words, the newest first. `before` goes on from the last one that came. */
  find: closed({ do: only('find'), ...READS, words: text(200), before: orNull(number) }),
  /** Every answer of the area that came or ended since this moment, for a program that checks it by itself. Only for a computer that the settings name for it. */
  answers: closed({ do: only('answers'), ...READS, since: moment, after: orNull(PLACE) }),
  status: closed({ do: only('status'), ...READS }),
  /** What a copy of the whole desk consists of now, for the one computer that the settings name for it. */
  copy: closed({ do: only('copy'), ...READS }),
  /** What came of a try to copy it: whether that copy was read back and found whole, when the last one that was had begun, and the folder on that computer. */
  copied: closed({ do: only('copied'), ...READS, held: yesOrNo, copied: orNull(moment), where: spelled(FOLDER) }),

  /** The list of the threads of this computer, for a desk that asked for it in its reply to `round`: the open ones, or all of them for a search. */
  threads: closed({ do: only('threads'), ...READS, list: only('open', 'all'), rows: list(ROW, 5000) }),
  /** The turns of one thread that the desk asked for, the oldest first. `earlier`: whether there are more before them. */
  turns: closed({ do: only('turns'), ...READS, thread: text(200), turns: list(TURN, 100), earlier: yesOrNo }),

  /** The round of a carrier: what it says of itself, and what it gets. `talks` comes only from a computer whose settings let the page talk with its threads: the id that T3 gave it, and the sum of the list that it sent last. `counts` names each key that the desk gave, with the word of its own checker or null when it counts. `doubt` is what it thinks of the page. `working` is null where the coordinator does not live. */
  round: closed({ do: only('round'), ...READS, counts: list(closed({ key, why: orNull(word) }), 200), doubt: orNull(closed({ why: word, since: moment, until: orNull(moment) })), working: orNull(yesOrNo) }, { talks: closed({ environment: text(200), list: orNull(sum) }) }),
  /** What became of a letter. `begun` is said before it is written into the thread, `ended` after, `read` when the thread began to work on it, and `no-thread` when none is open.
   * Once `by` has begun it, everybody else is refused with `begun` and hears who has it.
   * `thread` is null with `begun` and `ended` when a program that waited for the answer took it. `doubt` comes with `begun`: why this computer does not call the answer signed, by its own checker and its own look at the page, or null.
   * `moved`: the thread is on another computer now. `thread` names it there, and `on`, which stands with this word alone, is the id that T3 gave that computer. */
  letter: also(closed({ do: only('letter'), ...READS, mark, became: only('begun', 'ended', 'read', 'no-thread', 'taken-back', 'moved'), by: program, thread: orNull(THREAD), doubt: orNull(word) }, { on: text(200) }),
    (one) => (one.became === 'moved') !== (one.on !== undefined) ? 'on' : one.became === 'moved' && one.thread === null ? 'thread' : null),
});
export type Call = Of<typeof CALL>;
export type CallOf<Do extends Call['do']> = Extract<Call, { do: Do }>;

const SAID = { form: only(FORM), ok: only(true) };
const QUIET = closed(SAID);
/** All that is needed to work the print out anew where the question was asked. */
const ONE = closed({ ...SAID, item: number, print, desk: name, area: name, project: name, since: moment });
const LINE = { item: number, project: name, kind: only(...KINDS), short: text(45), text: line, since: moment, asks: orNull(name), was: orNull(text(20)) };
/** An entry of a person's list of keys, in the form of docs/signed-answer.md, part 5. Only the computer's own checker says whether it counts. */
const KEY = closed({ person: name, entry: anything });
export const REPLIES = {
  ask: ONE, change: ONE, withdraw: QUIET, close: QUIET, reply: QUIET, use: QUIET, done: QUIET, say: QUIET, talk: QUIET, release: QUIET, letter: QUIET, copied: QUIET, threads: QUIET, turns: QUIET,
  /** What comes of it: it calls now, or nobody, for no device of theirs can be called; `stood`: it was there already and calls no second time. `at-7` comes only from a desk before 0.1.18. */
  alarm: closed({ ...SAID, calls: only('now', 'at-7', 'nobody', 'stood') }),
  /**
   * `until`: so long the digits are good at `address`. It is null when somebody runs the page already, and `runs` says since when and with how many keys.
   * `taken`: the keys that were taken away for these digits, with how many answers each had given and the 20 digits by which a computer that acts knows it, for it counts there until somebody ends it there.
   */
  'first-key': also(closed({ ...SAID, address: pageAddress, until: orNull(moment), runs: orNull(closed({ since: moment, keys: whole(1) })), taken: list(closed({ at: moment, answers: whole(0), digits: spelled(/^\d{20}$/) }), 200) }), (one) => (one.until === null) !== (one.runs !== null) ? 'runs' : null),
  /** Whether anything was wrong under this name. */
  over: closed({ ...SAID, was: yesOrNo }),
  /** How the consent stands, and since when. Only one that was given comes with its answer, with the words of the person in it; those of a refusal stay in their area. `begun`: another computer took it. */
  look: also(closed({ ...SAID, stands: only('agreed', 'refused', 'words', 'begun', 'taken-back', 'over', 'waits'), at: orNull(moment), answer: orNull(closed({ mark, person: name, at: moment, proof: PROOF }, GONE_BACK)) }, GONE_BACK), (one) => (one.stands === 'agreed') !== (one.answer !== null) ? 'answer' : null),
  /** `state`: nobody reads it, but a computer of 0.1.5 refuses a list without it. `put_off`: until when whoever has to answer it put it off. `answered_back`: they wrote and chose nothing, so it still waits for its agent or for them. */
  list: closed({
    ...SAID, more: yesOrNo,
    questions: list(closed({ item: number, project: name, asks: orNull(name), for: orNull(name), since: moment, thread: orNull(THREAD), shown: QUESTION, state: sum, put_off: orNull(moment), answered_back: orNull(closed({ at: moment, person: name, words: text(20_000) })) }), 100),
  }),
  show: closed({
    /** The last ten answers, the newest at the end. */
    ...SAID, question: ASKED, thread: orNull(THREAD), answers: list(ANSWER, 10),
    /** Null while it waits, or while its answer may still be taken back within the first seconds. */
    ended: orNull(closed({ at: moment, why: only('answered', 'withdrawn', 'settled-in-a-chat', 'answered-before'), says: orNull(line), quotes: orNull(text(20_000)), /** The number of the question that was answered before. */ cites: orNull(number) })),
  }, { ...GONE_BACK, /** The question was in the copy, so no answer to it orders anything there is to take. It stands here, for the print covers the question itself. */ question_went_back: only(true) }),
  find: closed({ ...SAID, found: list(closed({ ...LINE, answered: orNull(closed({ mark, person: name, at: moment, choice: orNull(text(120)), words: orNull(text(20_000)) }, GONE_BACK)) }), 20), more: yesOrNo }),
  /** The oldest first. `next` is null at the end. */
  answers: closed({ ...SAID, answers: list(HEARD, 100), next: orNull(PLACE) }, GONE_BACK),
  /** `open` is false while the desk takes no new question. */
  status: closed({ ...SAID, at: moment, desk: name, area: name, computer: name, open: yesOrNo, waits: whole(0) }, { /** Only for the computer of the desk: why the page opens for nobody, and the computers of other areas that the list of the desk does not name. */ page: only('no-list', 'no-address'), opens_on: list(closed({ computer: name, area: name, from: line }), 200) }),
  words: closed({ ...SAID, mark: wordsMark, person: name, at: moment, proof: PROOF }),
  /** `talks` goes only to a computer that sent it: which list it is to send, which threads it is to read, and in how many ms it is to come again.
   * `talk` is null everywhere but on the computer where the coordinator works. `title` is that of its thread as the settings of the desk have it, which that computer only holds against its own; `since`: until when the desk knows that thread, or null when nothing came from there yet. */
  round: closed({ ...SAID, at: moment, letters: list(LETTER, 20), keys: list(KEY, 200), talk: orNull(closed({ title: name, since: orNull(moment) })) }, { ...GONE_BACK, talks: closed({ list: only('no', 'open', 'all'), read: list(closed({ thread: text(200), turns: whole(1, 100), after: orNull(text(500)) }), 100), next_ms: whole(100, 60_000) }) }),
  /** `at`: the hour of the desk when it began to read, by which the copy is known from then on. `lines` is null for the settings alone. */
  copy: closed({ ...SAID, at: moment, ...WHOLE_COPY }),
} as const satisfies Record<Call['do'], Form<unknown>>;
export type ReplyTo<Do extends Call['do']> = Of<(typeof REPLIES)[Do]>;

/**
 * Why a call changed nothing.
 * `bad-call`: it does not fit the form, and `at` says where. `other-call`: the `id` was used for something else. `gone`: nothing of that number or
 * mark is here. `answered`, `changed`, `ended`: something was faster. `no-consent`: this answer orders nothing that could be used up. `other-text`: another text was agreed to.
 * `used`: it has ordered its one act. `stopped`: it has, and since then the person wanted it back, so not even the call that took it gets a yes any more. `begun`: another program brings this letter, and `holder` names it. `not-yours`: the settings of the desk do not let this computer or this thread do that. `no-file`: `files` names
 * what has to be brought first. `went-back`: the desk went back to a copy that held this, so it orders nothing any more. `no-room` and `full`: the desk has no place for more files, or for more questions. `closed`: it takes no new questions. `no-disk`: it could not write.
 */
export const REFUSALS = ['bad-call', 'other-call', 'gone', 'answered', 'changed', 'ended', 'no-consent', 'other-text', 'used', 'stopped', 'begun', 'not-yours', 'no-file', 'no-room', 'full', 'closed', 'no-disk', 'went-back'] as const;
export const REFUSED = closed({ form: only(FORM), ok: only(false), refused: only(...REFUSALS), at: orNull(text(300)), why: orNull(only('missing', 'unknown', 'kind', 'short', 'long')), files: list(sum, 24), holder: orNull(closed({ on: name, by: program, since: moment, thread: orNull(THREAD) })) });
export type Refused = Of<typeof REFUSED>;

/**
 * A piece of a file goes to `POST /computer/bring` with the door `computer-bring`: this line, a line feed, and the bytes. All but the last are of `PIECE_MOST`, `part` counts from 0.
 * It is answered like a call without an `id`; the same piece may come twice.
 */
export const BRING = closed({ form: only(FORM), sha256: sum, part: whole(0, 249) });
/** `POST /computer/piece`, with the door `computer-piece`, gives the bare bytes of a file that lies beside a question or an answer, or nothing. */
export const PIECE = closed({ form: only(FORM), sha256: sum, from: whole(0), bytes: whole(1, PIECE_MOST) });
/** The same door gives a piece of a copy, to the one computer that may have it. A journal that grew meanwhile only fits its sum no more. `sha256` stands with a file alone. */
export const COPY_PIECE = also(closed({ form: only(FORM), of: only(...COPIED, 'file'), sha256: orNull(sum), from: whole(0), bytes: whole(1, PIECE_MOST) }), ({ of, sha256 }) => (of === 'file') !== (sha256 !== null) ? 'sha256' : null);
