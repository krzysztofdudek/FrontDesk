import {
  allWrong, askedAs, askedFirst, asksSomething, asSent, callDesk, CARRIES, completed, differs, free, heard, heardBack, heardBy, isAskerOf, isChild, isForThePage, isAsAsked, isYes, judged, judgedFromAfar, judgedWords, LETTERS, lostOutside, nameOf, note, ownOf, pickNamed, projectOf, reach, readLetters, remembered, setUp, safeName, sumAgreed, take, TALK, threadsIn, noteReplied, openWords, remindsOf, shownHere, type Owed, typeOf, unfit, usedFor, usedLast, useUp, wasPrinted, whereTo, wordingOf,
  type Around as Way, type SetUp, type Wanted, type Beside, type DeskThere, type Free, type Judged, type Look, type Lost, type LostHere, type Memory, type Mend, type Other, type Own, type Reached, type Stands, type Taken, type Threads, type Unbelieved, type Where,
} from '../asking/offers.ts';
import { copiesHere, type FoldersAt, type Kept } from '../copies/offers.ts';
import { addressOf, DESK, deskHere, deskLies, judgeDesk, readDesk, writeDesk, type BadDesk, type Change, type DeskHere, type Differs, type Row } from '../people/offers.ts';
import { CALL, isWhole, type Heard, isFinal, PIECE_MOST, printOf, type Asked, type Call, type CallOf, type Question, type Refused, type ReplyTo } from '../questions/offers.ts';
import { dayOf, momentAt, wallOf } from '../shared/both/hours.js';
import { canonical } from '../shared/both/text.js';
import { between, MINUTE, SECOND } from '../shared/domain/moment.ts';
import { HOMES, namedIn, pathIn, type Place } from '../shared/domain/place.ts';
import { ALONE, isAlone } from '../shared/domain/spelled.ts';
import { FILES_MOST } from '../shared/acts/files.ts';
import { sumOf } from '../shared/domain/sum.ts';
import type { WentBack } from '../shared/domain/went-back.ts';
import type { Chance } from '../shared/ports/chance.ts';
import type { Clock } from '../shared/ports/clock.ts';
import type { NoKey } from '../shared/ports/computer-key.ts';
import type { FileStore } from '../shared/ports/file-store.ts';
import type { Journal, Written } from '../shared/ports/journal.ts';

export type Ports = Way & {
  clock: Clock; chance: Chance;
  /** The threads of the agents on this computer. */
  threads: Threads;
  /** `asked.jsonl`, beside `computer.json`: what went out, what was asked and which answers were seen. */
  asked: Journal;
  /** `brought.jsonl`, beside it: into which threads the letters of this computer went. */
  brought: Journal;
  /** `talks.jsonl`, beside them: what became of words for a thread. */
  talks: Journal;
  /** What lies on this computer, by the path that somebody types. */
  given: Pick<FileStore, 'bytes' | 'put'>;
  /** Another folder of this computer, by its whole path. */
  folderAt: (path: string) => Pick<FileStore, 'get'>;
  /** The folder where this computer keeps copies of its desk, as `computer.json` names it. */
  foldersAt: FoldersAt;
  /** Which place of the files of this computer counts now. */
  place(): Promise<Place>;
  /** The home of this account, by which a path that is written out whole is known. */
  home: string | null;
};
/** Where the desk listens when nobody names a port. Only the web server on the same computer knocks there. */
const PORT = 4600;
/** Who types: the thread by the name that T3 gives it, or null outside T3. */
export type Around = { thread: string | null };
/** Why no letter comes into a thread here: what has to be written down of each cannot be, or nobody carries them. The first two are files that nobody can read. */
export type Stops = 'no-memory' | 'no-brought' | 'no-room' | 'not-written' | 'no-service';
type Stopped = readonly { why: Stops; since: string | null }[];
/** With less than this on the disk nobody can count on another line. */
const ROOM_LEAST = 64_000;
export type KeyThere = { public: string } | NoKey;
export type Status = { where: Where; key: KeyThere | null; desk: DeskThere | null };
/** What came of the settings of a desk, new or there. `no-computer`: this computer does not know yet which desk it is. */
export type DeskSet = { is: 'set'; file: string; desk: string; address: string; port: number; computers: readonly string[]; areas: readonly Row[] } | { is: 'odd'; bad: Pick<BadDesk, 'why' | 'field'> } | { is: 'no-area'; name: string } | { is: 'no-address'; word: string }
  | { is: 'same'; file: string } | { is: 'changed'; file: string; changes: readonly Change[]; areas: readonly Row[]; all: readonly string[]; unlisted: readonly string[] } | { is: 'differs'; file: string; list: readonly Differs[]; would: readonly Change[] | null }
  | { is: 'needs-copies'; keeper: string; area: Row } | { is: 'needs-person'; person: string; area: string } | { is: 'lies-elsewhere'; folder: string; other: string } | { is: 'no-computer' } | { is: 'no-key'; key: NoKey; file: string } | { is: 'there already' | 'no room' | 'could not ask'; file: string };

/**
 * Why nothing came of a call. `not-remembered`: this computer could not write down that it sends something, so it did not. `taken`: another run
 * of this program is at the very same. `other-version`: the desk and this program do not understand each other. `not-as-sent`: the desk took the
 * question and shows another one. `reads-otherwise`: a question that was asked here reads otherwise now. `no-first-words`: a question that was changed since, and this computer kept nothing of how it read first. `not-seen`: it fell silent before it showed it. `not-kept`: it was asked, and this computer could not write that down. `not-noted`: the desk took
 * an answer as used, and this computer could not write that down, so nobody heard a yes.
 */
export type Not = { is: 'mend'; mends: readonly Mend[] } | { is: 'child' | 'unknown-thread' | 'no-settled' } | { is: 'not-reached'; look: Status } | { is: Lost | 'not-remembered' | 'not-noted' | 'other-version' } | { is: 'not-as-sent' | 'reads-otherwise' | 'no-first-words' | 'not-seen' | 'not-kept'; item: number } | { is: 'taken'; taken: Taken } | Unbelieved | { is: 'refused'; refused: Refused };
export type Came<T> = { ok: true; value: T } | { ok: false; not: Not };
export type Shown = {
  question: Asked; ended: ReplyTo<'show'>['ended']; answers: readonly Judged[];
  /** The answer that holds now. */
  holds: Judged | null;
  /** Whether it asked the question itself, and so knows how it reads. */
  isAskedHere: boolean;
  /** Whether it reads as it was asked here, and as the answer that holds was signed. Else nothing that the desk shows of it is to be repeated or acted by. */
  isAsAsked: boolean;
  /** Whether somebody may act by the answer that holds. */
  isYes: boolean;
  /** The return of the desk to a copy that held this question, or null. */
  wentBack: WentBack | null;
};
/** What is about to be done by an answer. `pick`: the answer that it carries out, by its letter or its words. `text`, `place`, `to` and `files`: what goes out, where and to whom. `wordsRead`: whoever acts has read what stands beside the answer. */
export type Act = { mark: string | null; what: string; pick: string | null; text: string | null; place: string | null; to: string | null; files: readonly string[]; wordsRead: boolean };
/**
 * What became of an attempt to use an answer up. `needless`: it can be taken back, so nothing has to be used up. `cut`: a run used it up and was cut, before its yes or after.
 * `went-back`: the desk went back to a copy that held it, and nobody knows whether it was used since. `stopped`: a call took it whose yes nobody heard, and then the person wanted it back. `elsewhere`: a consent of another area that nobody can take now, and `stands` says why.
 */
export type Used = {
  is: 'used' | 'needless' | 'no-answer' | 'not-the-last' | 'not-signed' | 'declined' | 'only-words' | 'words-beside' | 'other-pick' | 'not-asked-here' | 'not-as-asked' | 'used-before' | 'went-back' | 'stopped' | 'cut' | 'elsewhere' | Other['is'];
  /** Of what question. `out`: so many files go out. `isAfar`: another area asked it, and `area` names that once its answer is known to be signed. */
  of: { item: string; kind: Asked['kind']; agree: { place: string; to: string } | null; out: number; isAfar: boolean; area: string | null; /** What it is about in short, as it was signed. Null from afar, where only the desk says it. */ short: string | null };
  answer: Judged | null; /** What differs from that to which they agreed. */ other: Other | null;
  /** When it was used before, and for what. */ before: { at: string; on: string | null; what: string | null } | null;
  stands: { as: Exclude<ReplyTo<'look'>['stands'], 'agreed'>; at: string | null } | null;
};
type Reading = Exclude<Call['do'], Extract<Call, { id: string }>['do']>;
type Writing = Extract<Call, { id: string }>['do'];

const came = <T>(value: T): Came<T> => ({ ok: true, value });
const not = (one: Not): Came<never> => ({ ok: false, not: one });
const mend = (...mends: readonly Mend[]) => not({ is: 'mend', mends });
const typedWrong = (at: string, why: 'missing' | 'odd' | 'no-choice') => mend({ at, why, typed: true });
const bytesOf = (text: string) => new TextEncoder().encode(text);
/** So often somebody who waits asks, and so long the desk may be silent meanwhile. */
const [EVERY, SILENT_MOST] = [15 * SECOND, 10 * MINUTE];
const isSilence = (one: Not) => one.is === 'unknown' || (one.is === 'not-reached' && one.look.desk?.answers === false);

const shown = ({ where, key, desk }: Look): Status => ({ where, desk, key: key !== null && typeof key === 'object' ? { public: key.public } : key });

/** What the command `front-desk` does on a computer where agents work. It says what came of it; the words are made at the door. */
export function command({ chance, threads, asked, brought, talks, given, folderAt, foldersAt, place, home, ...way }: Ports, { thread }: Around) {
  const { clock, settings, keyIn } = way;
  const memory: Memory = { journal: asked, chance, now: clock.now };

  async function toDesk<T>(does: (to: Reached) => Promise<Came<T>>): Promise<Came<T>> {
    const there = await reach({ clock, settings, keyIn, deskAt: way.deskAt });
    return 'not' in there ? not({ is: 'not-reached', look: shown(there.not) }) : does(there.to);
  }
  const call: <Do extends Call['do']>(to: Reached, what: Do, more: Free<Do>, id?: string) => Promise<Came<ReplyTo<Do>>> = callDesk;
  /** As a clock on the wall here shows it, with the day when that is another one. */
  function hourOf(moment: string): string {
    const [zone, two] = [clock.zone(), (one: number) => `${one}`.padStart(2, '0')];
    const { year, month, day, hour, minute } = wallOf(moment, zone);
    return `${dayOf(moment, zone) === dayOf(clock.now(), zone) ? '' : `${year}-${two(month)}-${two(day)} `}${two(hour)}:${two(minute)}`;
  }
  const reads = <Do extends Reading>(to: Reached, what: Do, more: Free<Do>) => call(to, what, more);
  /** Sends what changes something. Whoever types the same again after a silence has it counted once, and of two at one time only one goes on. `then` sees the answer while the turn is still held. */
  async function writes<Do extends Writing, T = ReplyTo<Do>>(to: Reached, what: Do, more: Free<Do>, { does = (id) => call(to, what, more, id), then }: { does?: (id: string) => Promise<Came<ReplyTo<Do>>>; then?: (said: ReplyTo<Do>, by: string) => Promise<Came<T>> } = {}): Promise<Came<T>> {
    const wrong = CALL({ do: what, form: 1, id: 'a-name-of-a-call-1', ...more });
    if (wrong) return mend({ ...wrong, typed: true });
    const turn = await take(memory, { do: what, ...more });
    if (turn === 'not remembered') return not({ is: 'not-remembered' });
    if ('taken' in turn) return not({ is: 'taken', taken: turn.taken });
    const said = await does(turn.id);
    const came = said.ok && then ? await then(said.value, turn.by) : said as Came<T>;
    await turn.ends(came.ok || (!said.ok && said.not.is === 'refused') ? 'heard' : 'left');
    return came;
  }
  /** What may not go to a person from this computer. A file with rules that nobody can read holds nothing up; whoever typed is told of it. */
  async function oddIn(what: unknown, placeOf?: (at: string) => string): Promise<readonly Mend[]> {
    const wording = await wordingOf(settings);
    return unfit(what, wording.ok ? wording.value : { refuses: [], asks: [] }, placeOf);
  }
  async function fitting<T>(what: object, does: () => Promise<Came<T>>): Promise<Came<T>> {
    const odd = await oddIn(what);
    return odd.length > 0 ? mend(...odd.map((one) => ({ ...one, typed: true as const }))) : does();
  }
  const written = <Do extends Writing>(what: Do, more: Free<Do>) => fitting(more, () => toDesk((to) => writes(to, what, more)));

  type Lying = { bytes: Uint8Array; file: Record<string, unknown> & { sha256: string } };
  /** The file as it goes to the desk, and its bytes. */
  async function besideOf({ path, says, goes_out }: Beside, n: number): Promise<Mend | Lying> {
    const bytes = await given.bytes(path);
    if (typeof bytes === 'string') return { at: `files[${n}].path`, why: bytes === 'nothing there' ? 'no-file' : 'closed-file', path };
    return { bytes, file: { name: nameOf(path), sha256: sumOf(bytes), bytes: bytes.length, type: typeOf(path), says, goes_out } };
  }
  type Ready = { question: Question; bytes: ReadonlyMap<string, Uint8Array>; project: unknown; person: unknown };
  /** The question that an agent wrote, in the form of the desk, or the place that does not fit. */
  async function questionIn(text: string): Promise<Came<Ready>> {
    let said: unknown;
    try { said = JSON.parse(text); } catch (error) { if (error instanceof SyntaxError) return mend({ at: '', why: 'no-json' }); throw error; }
    const written = completed(said);
    if ('why' in written) return mend(written);
    const [files, lies] = [await Promise.all(written.files.map(besideOf)), written.agree === null ? null : await given.bytes(written.agree)];
    const beside = files.flatMap((one, n) => 'file' in one ? [{ ...one, n }] : []);
    const lost: Mend[] = files.filter((one) => 'why' in one);
    if (typeof lies === 'string') lost.push({ at: 'agree', why: lies === 'nothing there' ? 'no-file' : 'closed-file', path: written.agree ?? '' });
    const agree = lies === null || typeof lies === 'string' ? {} : { agree: { text: asSent(new TextDecoder().decode(lies)), ...written.question['agree'] as object } };
    const question = { ...written.question, ...agree, files: beside.map(({ file }) => file) };
    /** The places as they stand in the file of the agent. */
    const placed = (at: string) => at.replace(/^agree\.text$/, 'agree').replace(/^agree\./, '').replace(/^files\[(\d+)\]/, (_, n: string) => `files[${beside[Number(n)]?.n ?? n}]`);
    const wrongs = [...lost, ...[...allWrong(question), ...await oddIn(question, (at) => at === 'text' ? 'question.text' : at)].map((one) => ({ ...one, at: placed(one.at) }))].filter(({ at }, n, all) => all.findIndex((one) => one.at === at) === n);
    return wrongs.length > 0 ? mend(...wrongs) : came({ question: question as unknown as Question, bytes: new Map(beside.map(({ file, bytes }) => [file.sha256, bytes])), project: written.project, person: written.person });
  }
  async function brings(to: Reached, sha256: string, bytes: Uint8Array): Promise<Came<unknown>> {
    for (let part = 0; part * PIECE_MOST < bytes.length; part += 1) {
      const piece = new Uint8Array([...bytesOf(`${JSON.stringify({ form: 1, sha256, part })}\n`), ...bytes.subarray(part * PIECE_MOST, (part + 1) * PIECE_MOST)]);
      const answer = heard('reply', await to.send('computer-bring', piece));
      if (!answer.ok) return answer;
    }
    return came(null);
  }
  /** The desk names the files that it lacks. They are brought, and the same call goes again. */
  async function withFiles<T>(to: Reached, files: Ready['bytes'], send: () => Promise<Came<T>>): Promise<Came<T>> {
    const first = await send();
    if (first.ok || first.not.is !== 'refused' || first.not.refused.refused !== 'no-file') return first;
    for (const sha256 of first.not.refused.files) {
      const bytes = files.get(sha256);
      const brought = bytes ? await brings(to, sha256, bytes) : not({ is: 'other-version' });
      if (!brought.ok) return brought;
    }
    return send();
  }

  /** The thread that types, and the project whose lead it is. Null where the answer cannot come by itself. */
  async function whoTypes(): Promise<{ id: string; title: string } | null> {
    const turn = thread === null ? null : await threads.turn(thread, 0);
    return thread === null || turn === null || turn === 'could not ask' ? null : { id: thread, title: turn.title };
  }
  /** How the titles of threads end here that stay. */
  const lasting = async () => { const where = await whereTo(settings); return where.is === 'desk' ? where.computer.lasting : null; };
  const own = async () => { const mine = await whoTypes(); return { mine, project: mine && projectOf(mine.title, await lasting()) }; };

  /** Whether what the desk shows is the question of this number, of the desk of this computer. */
  const isThatOf = ({ computer }: Reached, item: number, one: Asked) => one.item === String(item) && (computer.desk === null || one.desk === computer.desk);
  /** Remembers a question that went out from here by its print, so that an answer to another wording is none for this computer. */
  async function keeps(question: Asked, mine: { id: string; title: string } | null): Promise<Came<null>> {
    const lines = await remembered(asked);
    const { desk, item, print } = question;
    if (typeof lines === 'string') return not({ is: 'not-kept', item: Number(item) });
    if (askedAs(lines, question) === print) return came(null);
    return await note(memory, { kind: 'asked', at: clock.now(), desk, item, print, thread: mine }) === 'written' ? came(null) : not({ is: 'not-kept', item: Number(item) });
  }
  /** All by which this computer judges an answer. */
  const ownWith = (computer: Pick<Reached['computer'], 'desk' | 'area' | 'coordinator'>): Promise<Own> => ownOf({ asked }, computer);
  async function show(to: Reached, item: number): Promise<Came<Shown>> {
    const there = await reads(to, 'show', { item });
    if (!there.ok) return there;
    const own = await ownWith(to.computer);
    const { question, ended, answers, went_back: back, question_went_back: isOfTheCopy } = there.value;
    const all = answers.map((one) => judged(one, item, own));
    const place = { desk: own.desk ?? question.desk, item: String(item) };
    const print = typeof own.memory === 'string' ? null : askedAs(own.memory, place);
    const holds = ended?.why === 'answered' ? all.findLast((one) => one.ended === null) ?? null : null;
    /** Each answer was held against the question that came with it. This is the one that stands above them. */
    const isAsAsked = isWhole(question) && question.item === place.item && (print ?? question.print) === question.print && (holds === null || holds.why !== null || holds.proof.text.print === question.print);
    return came({ question, ended, answers: all, holds, isAskedHere: print !== null, isAsAsked, isYes: isAsAsked && holds !== null && isYes(question, holds), wentBack: isOfTheCopy === true && back ? back : null });
  }
  async function said(to: Reached, mark: string): Promise<Came<Judged>> {
    /** Words that went into another thread from here are not those of a message in this one, though the desk has them. */
    const into = thread === null ? [] : await threadsIn(brought);
    if (typeof into === 'string') return not({ is: 'not-remembered' });
    const went = into.filter((one) => one.mark === mark);
    if (went.length > 0 && !went.some((one) => one.thread === thread)) return not({ is: 'refused', refused: { form: 1, ok: false, refused: 'gone', at: null, why: null, files: [], holder: null } });
    const there = await reads(to, 'words', { mark });
    if (!there.ok) return there;
    if (there.value.mark !== mark) return not({ is: 'other-version' });
    const own = await ownWith(to.computer);
    return came(judgedWords({ mark, proof: there.value.proof }, own));
  }
  /** The files that are about to go out, each by the sum of its bytes. */
  async function leavingWith(files: readonly string[]): Promise<Came<readonly { path: string; sha256: string }[]>> {
    const all = await Promise.all(files.map(async (path) => ({ path, bytes: await given.bytes(path) })));
    const lost = all.find(({ bytes }) => typeof bytes === 'string');
    return lost ? mend({ at: '--file', why: lost.bytes === 'nothing there' ? 'no-file' : 'closed-file', path: lost.path, typed: true }) : came(all.map(({ path, bytes }) => ({ path, sha256: sumOf(bytes as Uint8Array) })));
  }
  type Rest = Partial<Pick<Used, 'other' | 'before' | 'stands'>>;
  const endsFor = (of: Used['of'], answer: Judged | null) => (is: Used['is'], { other = null, before = null, stands = null }: Rest = {}): Came<Used> => came({ is, of, answer, other, before, stands });
  type Ends = ReturnType<typeof endsFor>;
  /** Whether whoever acts still has to read what stands beside the answer, or why nobody can tell. Only an answer counts as read that was printed here before, so a word typed at once, or after they have answered anew, does not. */
  async function hasToRead(place: { desk: string; item: string }, { mark, sum, words, files }: Judged, wordsRead: boolean): Promise<Came<boolean>> {
    if (words === null && files.length === 0) return came(false);
    const lines = await remembered(asked);
    if (typeof lines === 'string') return not({ is: 'not-remembered' });
    const isKnown = wasPrinted(lines, place, sum);
    if (isKnown && wordsRead) return came(false);
    return isKnown || await note(memory, { kind: 'printed', at: clock.now(), ...place, mark, answer: sum }) === 'written' ? came(true) : not({ is: 'not-remembered' });
  }
  /** Uses up the very answer that was checked here. `usedBy`: what the desk says of the one who was faster. */
  async function usesUp(to: Reached, place: { desk: string; item: string }, { mark, sum, proof }: Judged, what: string, ends: Ends, usedBy: () => Promise<Used['before']>): Promise<Came<Used>> {
    const ownUse = async () => { const lines = await remembered(asked); const one = typeof lines === 'string' ? null : usedFor(lines, place, sum, clock.now()); return one && { at: one.at, on: null, what: one.what, end: one.end }; };
    /** Another run used it up. While that one may still be at work, what it says counts. */
    const gone = (one: NonNullable<Awaited<ReturnType<typeof ownUse>>>) => one.end === 'runs' ? not({ is: 'taken', taken: { since: one.at } }) : ends(one.end === 'cut' ? 'cut' : 'used-before', { before: one });
    const before = await ownUse();
    if (before) return gone(before);
    const used = await writes(to, 'use', { mark, agreed: proof.text.agreed, answer: sum, what }, { async then(_, by) {
      const own = await useUp(memory, { kind: 'used', at: clock.now(), ...place, mark, answer: sum, what, by });
      const first = own === 'used before' ? await ownUse() : null;
      return own === 'used' ? ends('used') : first ? gone(first) : not({ is: 'not-noted' });
    } });
    const refused = used.ok || used.not.is !== 'refused' ? null : used.not.refused.refused;
    return refused === 'used' ? ends('used-before', { before: await usedBy() }) : refused === 'stopped' ? ends('stopped') : used;
  }
  /** An answer to a question of this area. Everything is fetched and checked first, and it is used up last. */
  async function usesOwn(to: Reached, { question, holds: answer, isAskedHere, isAsAsked, wentBack }: Shown, { mark, what, pick, text, place, to: whom, files, wordsRead }: Act): Promise<Came<Used>> {
    const { kind, desk, item, shown: { agree } } = question;
    const ends = endsFor({ item, kind, agree, out: question.shown.files.filter(({ goes_out }) => goes_out).length, isAfar: false, area: null, short: question.shown.short }, answer);
    /** Before anything that this computer knows by itself: it may have forgotten nothing, and the desk has. Only an answer that was given since, to what can be undone, still counts. */
    const back = answer?.wentBack ?? (wentBack && (isFinal(question) || (answer === null && mark !== null)) ? wentBack : null);
    if (back !== null) return answer?.use && answer.use.at !== back.at ? ends('used-before', { before: answer.use }) : ends('went-back');
    if (answer === null) return ends('no-answer');
    if (mark !== null && mark !== answer.mark) return ends('not-the-last');
    if (answer.why !== null) return ends('not-signed');
    if (!isAskedHere) return ends('not-asked-here');
    if (!isAsAsked) return ends('not-as-asked');
    if (answer.means === 'declines') return ends('declined');
    if (answer.means === 'words' || answer.pick === null) return ends('only-words');
    if (kind !== 'decision' && pick !== null) return typedWrong('--pick', 'odd');
    const odd = kind === 'consent' ? undefined : ([['--text', text], ['--place', place], ['--to', whom], ['--file', files[0] ?? null]] as const).find(([, one]) => one !== null);
    if (odd) return typedWrong(odd[0], 'odd');
    if (kind === 'decision') {
      if (pick === null) return typedWrong('--pick', 'missing');
      const named = pickNamed(question.shown.options, pick);
      if (named === null) return typedWrong('--pick', 'no-choice');
      if (named !== answer.pick) return ends('other-pick');
    }
    if (kind === 'consent') {
      if (text === null) return typedWrong('--text', 'missing');
      const leaving = await leavingWith(files);
      if (!leaving.ok) return leaving;
      const other = differs(question.shown, { text, place, to: whom, files: leaving.value });
      if (other) return ends(other.is, { other });
    }
    const unread = await hasToRead({ desk, item }, answer, wordsRead);
    if (!unread.ok) return unread;
    if (unread.value) return ends('words-beside');
    if (!isFinal(question)) return ends('needless');
    return usesUp(to, { desk, item }, answer, what, ends, async () => {
      const now = await reads(to, 'show', { item: Number(item) });
      return (now.ok && now.value.answers.find((one) => one.mark === answer.mark)?.use) || null;
    });
  }
  /** A consent of another area, or null when something is missing that has to be named for it. Its question stays there, so it is checked against what goes out from here. */
  async function usesFromAfar(to: Reached, item: number, { mark, what, text, place, to: whom, files, wordsRead }: Act): Promise<Came<Used> | null> {
    if (text === null || place === null || whom === null) return null;
    const leaving = await leavingWith(files);
    if (!leaving.ok) return leaving;
    const agreed = sumAgreed({ text: asSent(text), place, to: whom }, leaving.value.map(({ sha256 }) => ({ sha256, goes_out: true })));
    const there = await reads(to, 'look', { item, agreed });
    if (!there.ok) return there;
    const { stands, at, answer: handed, went_back: back } = there.value;
    const of = { item: String(item), kind: 'consent' as const, agree: { place, to: whom }, out: files.length, isAfar: true, short: null };
    if (back && stands === 'over' && at === back.at) return endsFor({ ...of, area: null }, null)('went-back');
    if (handed === null || stands !== 'agreed') return stands === 'agreed' ? not({ is: 'other-version' }) : endsFor({ ...of, area: null }, null)('elsewhere', { stands: { as: stands, at } });
    const own = await ownWith(to.computer);
    const answer = judgedFromAfar(handed, { item: String(item), agreed }, own);
    const { desk, area } = answer.proof.text;
    const [where, ends] = [{ desk, item: String(item) }, endsFor({ ...of, area: answer.why === null ? area : null }, answer)];
    if (mark !== null && mark !== answer.mark) return ends('not-the-last');
    if (answer.why !== null) return ends('not-signed');
    const unread = await hasToRead(where, answer, wordsRead);
    return !unread.ok ? unread : unread.value ? ends('words-beside') : usesUp(to, where, answer, what, ends, async () => null);
  }
  /** Whether whoever types is who asked. The letter to another thread is not for whoever waits here. */
  async function isMine(question: Asked): Promise<boolean> {
    const [lines, mine] = [await remembered(asked), await whoTypes()];
    return typeof lines !== 'string' && isAskerOf(lines, question, mine);
  }
  const nameFor = (what: 'wait' | 'look') => `${what}-${Array.from({ length: 16 }, () => chance.below(36).toString(36)).join('')}`;
  /** Tells the desk that whoever asked has the answer now, so that the person sees it arrive. */
  async function hears(to: Reached, by: string, { question, holds }: Shown): Promise<void> {
    if (holds && await isMine(question)) await heardBy(by, holds, (said) => callDesk(to, 'letter', said));
  }
  /** The same for whoever only looks. No letter comes to them outside every thread, so this is how it reaches them; into a thread the carrier brings it, and a look there takes nothing away from it. */
  async function shownOutside(to: Reached, item: number): Promise<Came<Shown>> {
    const there = await show(to, item);
    if (there.ok && thread === null) await hears(to, nameFor('look'), there.value);
    return there;
  }
  /** The bytes of a file at the desk, or null when they are not those that its sum names. */
  async function fetched(to: Reached, { sha256, bytes }: { sha256: string; bytes: number }): Promise<Uint8Array | Lost | null> {
    const parts: Uint8Array[] = [];
    for (let from = 0; from < bytes; from += PIECE_MOST) {
      const piece = await to.send('computer-piece', bytesOf(JSON.stringify({ form: 1, sha256, from, bytes: Math.min(PIECE_MOST, bytes - from) })));
      if (typeof piece === 'string') return piece === 'unknown' ? piece : null;
      parts.push(piece);
    }
    const all = new Uint8Array(parts.reduce((so, { length }) => so + length, 0));
    parts.reduce((at, part) => { all.set(part, at); return at + part.length; }, 0);
    return sumOf(all) === sha256 ? all : null;
  }

  /** What keeps the letters away can be seen here before one waits, and also when the disk is too full for the service to say so. */
  async function stopping({ letters, isGone }: Awaited<ReturnType<typeof carried>>): Promise<Stopped> {
    const [memory, into, room] = [await remembered(asked), await threadsIn(brought), await settings.room()];
    const seen = ([['no-memory', typeof memory === 'string'], ['no-brought', typeof into === 'string'], ['no-room', room !== 'could not ask' && room < ROOM_LEAST]] as const).flatMap(([why, is]) => is ? [why] : []);
    const isTold = letters?.trouble === 'no-memory';
    return [...isGone ? [{ why: 'no-service' as const, since: null }] : [], ...(seen.length === 0 && isTold ? ['not-written' as const] : seen).map((why) => ({ why, since: isTold ? letters.since : null }))];
  }
  /** What the service that carries the letters here said last. Once it has ended that says nothing of now, and nobody brings any. */
  async function carried(): Promise<{ letters: Stands | null; isGone: boolean }> {
    const lies = await settings.get(LETTERS);
    const isGone = lies !== 'nothing there' && await settings.isHeld(CARRIES) === false;
    return { letters: typeof lies === 'string' || isGone ? null : readLetters(lies.text), isGone };
  }

  const owing = { asked, brought, talks, now: clock.now };
  /** Whether the page may talk with the threads of this computer. */
  async function isShown(): Promise<boolean> {
    const where = await whereTo(settings);
    return where.is === 'desk' && where.computer.talks;
  }
  return {
    /** Words from the page whose work has come back in the turn that ends now, without a later answer. */
    async remindsOfWords(): Promise<Owed[]> {
      if (thread === null || !await isShown()) return [];
      const turn = await threads.turn(thread, 0);
      return turn === null || turn === 'could not ask' ? [] : remindsOf(owing, turn.gaveAway, thread);
    },
    /** The marks of this thread that may still be waited for, after its memory was cut short. */
    openWords: async (): Promise<string[]> => thread === null || !await isShown() ? [] : openWords(owing, threads, thread),
    isShown,
    /** A later answer to words from the page, for the talk on the page. */
    replyToWords: (mark: string, words: string, paths: readonly string[] = []): Promise<Came<null>> => fitting({ words, files: paths.map(nameOf) }, async () => {
      const all = await Promise.all(paths.map((path, n) => besideOf({ path, says: null, goes_out: false }, n)));
      const lost: Mend[] = all.filter((one) => 'why' in one);
      if (lost.length > 0) return mend(...lost.map((one) => ({ ...one, at: '--file', typed: true as const })));
      const lying = [...new Map(all.filter((one) => 'file' in one).map((one) => [String(one.file['sha256']), one])).values()];
      if (lying.reduce((sum, { bytes }) => sum + bytes.length, 0) > FILES_MOST) return mend({ at: '--file', why: 'long', typed: true });
      const files = lying.map(({ file: { says: _, goes_out: __, ...file } }) => file) as unknown as NonNullable<Free<'reply'>['files']>;
      const bytes = new Map(lying.map((one) => [String(one.file['sha256']), one.bytes]));
      const mine = await whoTypes();
      return mine === null ? not({ is: 'unknown-thread' }) : toDesk(async (to) => {
        const more = { mark, words, thread: mine, ...files.length > 0 && { files } };
        const answer = await writes(to, 'reply', more, { does: (id) => withFiles(to, bytes, () => call(to, 'reply', more, id)), async then() { await noteReplied(owing, mark, mine.id); return came(null); } });
        return !answer.ok && answer.not.is === 'refused' && answer.not.refused.refused === 'bad-call' && answer.not.refused.at === 'files' ? not({ is: 'other-version' }) : answer;
      });
    }),
    /** What the page sees of the threads of this computer. */
    shownHere: () => shownHere({ threads, settings, now: clock.now }),
    /** Another agent started this thread, so it asks that agent. */
    isChild: isChild(thread),
    /** The place in the file of rules for words that nobody can use, or null when they hold. */
    async badWording(): Promise<{ at: string | null } | null> { const wording = await wordingOf(settings); return wording.ok ? null : { at: wording.at }; },
    /** Where questions go, without a look at the network. */
    where: () => whereTo(settings),
    /** How many minutes ago this moment was. */
    /** A moment as a clock on the wall here shows it. */
    hourOf,
    minutesSince: (at: string): number => Math.max(0, Math.floor(between(at, clock.now()) / MINUTE)),
    /** How a sentence names the files of this computer now, and where a written path leads. */
    async names(): Promise<{ file: (name: string) => string; led: (written: string) => string; /** Both places hold settings, so nothing can be read. */ both: { old: string; new: string } | null }> {
      const now = await place();
      return { file: (name) => namedIn(now, name), led: (written) => pathIn(now, written, home), both: now === 'both' ? HOMES : null };
    },
    /** The desk of this computer does not answer. It is asked once, for a session waits for this at its start. */
    async isSilent(): Promise<boolean> { const there = await reach(way, { once: true }); return 'not' in there && there.not.desk?.answers === false; },
    /** Where questions go, and what the desk says of itself when it can be reached. */
    async status(): Promise<Status & { said: Came<ReplyTo<'status'>> | null; letters: Stands | null; /** Nothing here names a thread, and nobody finds T3: whoever asks fetches the answer. */ isWithoutThreads: boolean; stops: Stopped; /** Null where no desk stands. */ beside: DeskHere | null; /** Null where nobody keeps copies of the desk. `why` is `own-desk` where the desk itself runs, for its service fetches none. */ keeps: (Omit<Kept, 'why'> & { why: Kept['why'] | 'own-desk'; folder: string; desk: string | null; computer: string | null }) | null; /** The last return of the desk that was heard of here. */ wentBack: WentBack | null }> {
      const [there, where] = [await reach(way), await whereTo(settings)];
      const service = await carried();
      const heardOf = where.is !== 'desk' || where.computer.desk === null ? null : await heardBack(settings, where.computer.desk);
      const [beside, folder] = [await deskHere(settings, folderAt, clock.now()), where.is === 'desk' && where.computer.copies !== null ? pathIn(await place(), where.computer.copies, home) : null];
      const kept = folder === null ? null : await copiesHere(settings, foldersAt(folder), clock.now());
      const keeps = kept === null || folder === null || where.is !== 'desk' ? null : { ...kept, why: beside === null ? kept.why : 'own-desk' as const, folder, desk: where.computer.desk, computer: where.computer.name };
      const own = { wentBack: heardOf === 'could not ask' ? null : heardOf, beside, keeps, stops: where.is === 'desk' ? await stopping(service) : [], letters: service.letters, isWithoutThreads: service.letters?.trouble === 'closed-threads' && thread === null && where.is === 'desk' && where.computer.lasting === null && where.computer.coordinator === null };
      return 'not' in there ? { ...own, ...shown(there.not), said: null }
        : { ...own, where: { is: 'desk', computer: there.to.computer, passedOver: there.to.passedOver }, key: { public: there.to.key.public }, desk: { answers: true, apart: there.to.apart }, said: await reads(there.to, 'status', {}) };
    },
    /** Whether the turn that ends now asks the owner something that belongs on the page. `last` is what it ends with, or null when nobody said it. What nobody can tell is no. */
    async asksInTheWrongPlace(last: string | null): Promise<boolean> {
      const wording = await wordingOf(settings);
      const asks = (text: string) => asksSomething(text, wording.ok ? wording.value.asks : []);
      if (thread === null || (last !== null && !asks(last))) return false;
      const turn = await threads.turn(thread, TALK);
      if (turn === null || turn === 'could not ask') return false;
      const [text, ending] = [last ?? turn.last, await lasting()];
      if (!isForThePage(turn, ending) || !asks(text)) return false;
      const waits = await toDesk((to) => reads(to, 'list', { project: projectOf(turn.title, ending), thread: null, after: null }));
      /** It has asked there already, and names the number. */
      return waits.ok && !waits.value.questions.some(({ item }) => new RegExp(`(?<![\\w.,:])${item}(?![\\w]|[.,:]\\d)`).test(text));
    },
    /** Says to this computer which desk is its own, where nobody has said so yet. */
    setUp: async (wanted: Wanted): Promise<SetUp> => setUp(settings, wanted, await place()),
    /** Writes the settings of a new desk into a folder that has none. Its address, its name and this computer come from the settings of this computer, so the two files cannot say different things. Without a port it is that of the address on a computer alone, and else `PORT`. */
    async setUpDesk(folder: string, { person, port: typed, others: typedOthers, exactly, shut: typedShut }: { person: string; port: number | null; exactly: boolean; others: readonly { name: string; key: string; area: string | null }[]; shut: readonly string[] | null }): Promise<DeskSet> {
      const unread = typedShut?.find((one) => addressOf(one) === null);
      if (unread !== undefined) return { is: 'no-address', word: unread };
      const shut = typedShut && [...new Set(typedShut.map((one) => addressOf(one) ?? one))];
      const where = await whereTo(settings);
      if (where.is !== 'desk') return { is: 'no-computer' };
      const { server: { address, keyFile }, name, desk, area } = where.computer;
      if (name === null || desk === null || area === null) return { is: 'no-computer' };
      const key = await keyIn(keyFile).open();
      if (typeof key === 'string') return { is: 'no-key', key, file: keyFile };
      const port = typed ?? (isAlone(address) ? Number(new URL(address).port) : PORT);
      const others = typedOthers.map((one) => ({ name: one.name, key: one.key, area: one.area ?? area }));
      const text = writeDesk({ desk, address, port, area, own: { name, key: key.public }, others, person, shut });
      const read = readDesk(text);
      if (!read.ok) return { is: 'odd', bad: read };
      /** Nobody guesses to which area a computer belongs, for in a wrong one it could read what is kept apart. */
      const unnamed = typedOthers.find((one) => one.area === null);
      if (unnamed) return { is: 'no-area', name: unnamed.name };
      const file = `${folder}/${DESK}`;
      const lies = await given.bytes(file);
      if (lies === 'could not ask') return { is: lies, file };
      if (lies !== 'nothing there') {
        const judged = judgeDesk(new TextDecoder().decode(lies), { person, port: typed, exactly, own: name, others, shut });
        switch (judged.is) {
          case 'same': return { is: 'same', file };
          case 'differs': return { ...judged, file };
          case 'unreadable': return { is: 'there already', file };
          case 'changed': { const put = await given.put(file, judged.text); return put === 'written' ? { is: 'changed', file, changes: judged.changes, areas: judged.areas, all: judged.all, unlisted: judged.unlisted } : { is: put, file }; }
          default: return judged;
        }
      }
      /** A second desk would stand empty at the address of the one in use. */
      const other = await deskLies(settings, folderAt);
      if (other === 'could not ask') return { is: other, file: namedIn(await place(), 'beside.json') };
      if (other !== null) return { is: 'lies-elsewhere', folder, other: other.folder };
      const put = await given.put(file, text);
      return put === 'written' ? { is: 'set', file, desk, address, port, computers: [name, ...others.map((one) => one.name)], areas: read.value.areas } : { is: put, file };
    },
    /** Makes the key of this computer where there is none, and says what is there then. */
    async makeKey(): Promise<Omit<Status, 'desk'> & { made: Written | 'there already' | null }> {
      const where = await whereTo(settings);
      if (where.is !== 'desk') return { where, key: null, made: null };
      const file = keyIn(where.computer.server.keyFile);
      const made = await file.make();
      const key = await file.open();
      return { where, key: typeof key === 'string' ? key : { public: key.public }, made };
    },

    /** Asks. `isBack`: the answer comes into this thread by itself. `ended`: exactly this was asked before, and that is over. With `tries` nothing is asked, and `item` is null. */
    async ask(text: string, { project: typed, tries }: { project: string | null; tries: boolean }): Promise<Came<{ item: number | null; isBack: boolean; isOld: boolean; ended: ReplyTo<'show'>['ended'] }>> {
      if (isChild(thread)) return not({ is: 'child' });
      const ready = await questionIn(text);
      if (!ready.ok) return ready;
      const { question, bytes, person } = ready.value;
      const { mine, project: led } = await own();
      const project = typed ?? ready.value.project ?? led;
      if (project === null) return mend({ at: 'project', why: 'no-project' });
      if (typeof project !== 'string') return mend({ at: 'project', why: 'kind' });
      const whole = { project, thread: mine, for: person as string | null, question, put_off: null };
      const wrong = CALL({ do: 'ask', form: 1, id: 'a-name-of-a-call-1', ...whole });
      if (wrong) return mend(wrong);
      return toDesk(async (to) => {
        const ends = (item: number | null, isOld: boolean, ended: ReplyTo<'show'>['ended']) => came({ item, isBack: mine !== null, isOld, ended });
        if (tries) { const there = await reads(to, 'status', {}); return !there.ok ? there : there.value.open ? ends(null, false, null) : not({ is: 'refused', refused: { form: 1, ok: false, refused: 'closed', at: null, why: null, files: [], holder: null } }); }
        const lines = await remembered(asked);
        if (typeof lines === 'string') return not({ is: 'not-remembered' });
        /** The name of the call is made from all that it says, so the same question is asked once, however often it is typed and whatever was cut. */
        const said = await withFiles(to, bytes, () => call(to, 'ask', whole, sumOf(JSON.stringify(whole))));
        if (!said.ok) return said;
        const { item, print } = said.value;
        const there = await reads(to, 'show', { item });
        /** Without it nobody here knows later how the question reads, and the same typed again makes up for it. */
        if (!there.ok) return not({ is: 'not-seen', item });
        const { question: kept, ended } = there.value;
        const before = askedAs(lines, kept);
        const isAsSent = kept.print === print && canonical(kept.shown) === canonical(question);
        if (!isWhole(kept) || !isThatOf(to, item, kept) || kept.project !== project) return not({ is: 'not-as-sent', item });
        /** Asked before in these words, and worded anew since. */
        if (!isAsSent && before !== kept.print) return not({ is: askedFirst(lines, kept, print) !== null ? 'reads-otherwise' : 'not-as-sent', item });
        const noted = await keeps(kept, mine);
        return noted.ok ? ends(item, before !== null, ended) : noted;
      });
    },
    /** Puts another wording in the place of the one that waits. `isSame`: these words stand there already, so nothing changed. */
    async change(item: number, text: string): Promise<Came<{ isSame: boolean }>> {
      const ready = await questionIn(text);
      if (!ready.ok) return ready;
      const { question, bytes } = ready.value;
      const { mine } = await own();
      return toDesk(async (to) => {
        const there = await reads(to, 'show', { item });
        if (!there.ok) return there;
        const { question: before, ended } = there.value;
        /** Under another number the change would be written down there, and the old answer to this one would go on counting. */
        if (!isThatOf(to, item, before)) return not({ is: 'not-as-sent', item });
        const lines = await remembered(asked);
        if (typeof lines === 'string') return not({ is: 'not-remembered' });
        /** The new wording has an hour of its own, which the desk gives it. All else in the print is worked out here. */
        const isThere = async ({ print, since }: { print: string; since: string }) => { const after = { ...before, kind: question.kind, shown: question, since }; const done = print === printOf(after) ? await keeps({ ...after, print }, mine) : not({ is: 'not-as-sent', item }); return done.ok ? came({ isSame: false }) : done; };
        /** Of one that is over otherwise the desk says that it is not open. */
        if ((ended === null || ended.why === 'answered') && isWhole(before) && canonical(before.shown) === canonical(question)) {
          /** A print that this computer does not know yet: it was typed again after a silence, and the first one had arrived. Somebody may have answered it since, and without this no answer to it would ever count here. */
          /** The desk takes an answer back for a new wording, and the same words are none. */
          return askedAs(lines, before) !== before.print ? isThere(before) : came({ isSame: true });
        }
        const more = { item, print: before.print, thread: mine, question };
        return writes(to, 'change', more, { does: (id) => withFiles(to, bytes, () => call(to, 'change', more, id)), then: isThere });
      });
    },
    withdraw: async (item: number, why: string, quotes: string | null) => written('withdraw', { item, thread: await whoTypes(), why, quotes, crossing: null }),
    /** The coordinator closes a question that was answered before, at the question `cites`. */
    close: async (item: number, cites: number) => written('close', { item, thread: await whoTypes(), cites }),
    /** What nobody has decided, of the project whose lead types, or of everybody. The desk gives it in parts, and a part that brings nothing further is no end of it. */
    async list(all: boolean, { tells = false }: { /** Whoever typed it reads what is told. */ tells?: boolean } = {}): Promise<Came<{ project: string | null; /** What a return of the desk took from here outside every thread, once. */ lost: (WentBack & { lost: readonly LostHere[] }) | null; questions: ReplyTo<'list'>['questions']; /** Those that do not read as this computer asked them. */ otherwise: ReadonlySet<number> }>> {
      const { mine, project } = all ? { mine: null, project: null } : await own();
      return toDesk(async (to) => {
        const questions: ReplyTo<'list'>['questions'][number][] = [];
        for (;;) {
          const after = questions.at(-1)?.item ?? null;
          const said = await reads(to, 'list', { project, thread: project === null && mine ? mine.id : null, after });
          if (!said.ok) return said;
          if (said.value.questions.some(({ item }) => item <= (after ?? 0)) || (said.value.more && said.value.questions.length === 0)) return not({ is: 'other-version' });
          questions.push(...said.value.questions);
          if (said.value.more) continue;
          const lines = await remembered(asked);
          const lost = tells && thread === null && to.computer.desk !== null && typeof lines !== 'string' ? await lostOutside({ settings, to, memory: lines, desk: to.computer.desk }) : null;
          return came({ project, lost, questions, otherwise: new Set(typeof lines === 'string' ? [] : questions.flatMap((one) => isAsAsked(lines, one, to.computer) === false ? [one.item] : [])) });
        }
      });
    },
    /**
     * Every answer of this area that came or ended since then, as the desk has it, for another program. `here` and `keys` are of versions that checked signatures, and a program of then finds them empty.
     * The desk is asked for nothing more, and nothing is written down.
     */
    answers: (since: string): Promise<Came<{ went_back?: WentBack; answers: readonly (Heard & { here: null })[]; keys: null }>> => toDesk(async (to) => {
      const all: Heard[] = [];
      let after: { at: string; mark: string } | null = null;
      /** What this version writes is signed by nobody, and another program gets that as `null`. */
      const given = (one: Heard) => one.proof !== null && one.proof.text['key'] === 'none' ? { ...one, proof: { text: one.proof.text, signed: null } } : one;
      for (;;) {
        const said: Came<ReplyTo<'answers'>> = await reads(to, 'answers', { since, after });
        if (!said.ok) return said;
        const next: { at: string; mark: string } | null = said.value.next;
        all.push(...said.value.answers);
        if (next === null) {
          /** Words have no question that would name an area. The desk gives them only to computers of the area of their talk, so it is asked which one that is. */
          const its: Came<ReplyTo<'status'> | null> = all.some((one) => 'to' in one && one.to !== null) ? await reads(to, 'status', {}) : came(null);
          if (!its.ok) return its;
          const named = (one: Heard) => 'to' in one && one.to !== null && its.value !== null ? { ...one, to: { ...one.to, area: its.value.area } } : one;
          return came({ ...said.value.went_back ? { went_back: said.value.went_back } : {}, answers: all.map((one) => ({ ...given(named(one)), here: null }) as Heard & { here: null }), keys: null });
        }
        if (after !== null && (next.at < after.at || (next.at === after.at && next.mark <= after.mark))) return not({ is: 'other-version' });
        after = next;
      }
    }),
    /** One question with every answer to it, each checked here. */
    show: (item: number) => toDesk((to) => shownOutside(to, item)),
    /** Words of a person to the coordinator, checked here, for the computer where the coordinator works. */
    words: (mark: string): Promise<Came<Judged>> => toDesk((to) => said(to, mark)),
    /** The same once it is over, however long that takes. A desk that is silent for a while is no end. */
    wait: (item: number): Promise<Came<Shown>> => new Promise((resolve, reject) => {
      let [silent, wasStranger] = [null as number | null, false];
      const by = nameFor('wait');
      async function look() {
        const there = await toDesk(async (to) => {
          const came = await show(to, item);
          if (came.ok) await hears(to, by, came.value);
          return came;
        });
        silent = there.ok ? null : silent ?? clock.passed();
        /** A computer that slept while it called comes too late, and the desk takes it for a stranger. So that is believed the second time. */
        const mayPass = !there.ok && (isSilence(there.not) || (there.not.is === 'stranger' && !wasStranger));
        wasStranger = !there.ok && there.not.is === 'stranger';
        const isOver = there.ok ? there.value.ended !== null : !mayPass || (silent !== null && clock.passed() - silent >= SILENT_MOST);
        if (isOver) resolve(there); else clock.after(EVERY, () => look().catch(reject));
      }
      clock.after(0, () => look().catch(reject));
    }),
    /** Uses the answer up, just before the one act that it orders. The desk alone knows whether it is of this area, and says of any other number that it is not here. Then only whoever names all that goes out, to the letter, hears more. */
    use: (item: number, act: Act): Promise<Came<Used>> => fitting({ what: act.what }, () => toDesk(async (to) => {
      const there = await shownOutside(to, item);
      if (there.ok) return usesOwn(to, there.value, act);
      const isElsewhere = there.not.is === 'refused' && there.not.refused.refused === 'gone';
      return isElsewhere && act.pick === null ? await usesFromAfar(to, item, act) ?? there : there;
    })),
    /** Says that the act was done, or that nobody can tell. A computer that took a consent of another area knows its answer from its own files alone. */
    done: (item: number, { mark, known }: { mark: string | null; known: boolean }) => toDesk(async (to) => {
      const there = mark === null ? await show(to, item) : null;
      const lines = there && !there.ok ? await remembered(asked) : null;
      const taken = lines === null || typeof lines === 'string' || to.computer.desk === null ? null : usedLast(lines, { desk: to.computer.desk, item: String(item) });
      if (there && !there.ok && taken === null) return there;
      const last = mark ?? taken ?? (there?.ok ? there.value.answers.findLast(({ use }) => use !== null)?.mark : undefined);
      return last === undefined ? came(false) : writes(to, 'done', { mark: last, known }).then((one) => one.ok ? came(true) : one);
    }),
    /** Says something beside the answer that holds, or beside this one. It comes back with how the question stands then, or null when there is nothing to say it beside. */
    reply: (item: number, { mark, words, settled }: { mark: string | null; words: string; settled: boolean }) => fitting({ words }, () => toDesk(async (to) => {
      const there = await show(to, item);
      if (!there.ok) return there;
      const { question, ended, answers, holds } = there.value;
      const last = mark ?? holds?.mark;
      if (last === undefined) return came(null);
      const beside = answers.find((one) => one.mark === last);
      const mine = settled ? await whoTypes() : null;
      const said = await writes(to, 'reply', { mark: last, words, ...settled ? { settled } : {}, ...mine ? { thread: mine } : {} });
      if (!said.ok) return settled && said.not.is === 'refused' && said.not.refused.refused === 'bad-call' && said.not.refused.at === 'settled' ? not({ is: 'no-settled' }) : said;
      const stood = beside && beside.ended !== null ? 'replaced' as const
        : ended !== null && ended.why !== 'answered' ? 'closed' as const
          : beside && beside.proof.text['print'] !== question.print ? 'reworded' as const
            : settled ? 'over' as const : beside?.use ? 'used' as const : 'waits' as const;
      return came({ mark: last, stood });
    })),
    async say(text: string): Promise<Came<unknown>> {
      const mine = await whoTypes();
      return mine === null ? not({ is: 'unknown-thread' }) : written('say', { thread: mine, text });
    },
    /** The last moment at which a clock on the wall here showed this hour of the day. */
    lastAt(hour: number): string {
      const [now, zone] = [clock.now(), clock.zone()];
      const [today, yesterday] = [momentAt(now, zone, 0, hour), momentAt(now, zone, -1, hour)];
      return today <= now ? today : yesterday;
    },
    /** Something is wrong. Without a name of whoever says so it comes from the thread. */
    async alarm({ from, ...said }: { name: string; from: string | null; since: string; text: string; night: boolean }): Promise<Came<ReplyTo<'alarm'>['calls']>> {
      const who = from ?? (await whoTypes())?.title ?? null;
      if (who === null) return mend({ at: '--from', why: 'missing', typed: true });
      const there = await written('alarm', { ...said, from: who });
      return there.ok ? came(there.value.calls) : there;
    },
    /** It is over. Gives whether anything was wrong under this name. */
    async over(name: string): Promise<Came<boolean>> { const there = await written('over', { name }); return there.ok ? came(there.value.was) : there; },
    release: (mark: string) => toDesk((to) => writes(to, 'release', { mark })),
    find: (words: string, before: number | null) => toDesk((to) => reads(to, 'find', { words, before })),
    /** Brings the files of a question and of the answers to it, or those with these words to the coordinator, into this folder. Nothing that lies there is written over. */
    files: (of: number | string, folder: string): Promise<Came<{ saved: readonly string[]; lost: readonly string[] }>> => toDesk(async (to) => {
      const there = typeof of === 'string' ? await said(to, of) : await show(to, of);
      if (!there.ok) return there;
      if ('question' in there.value && !there.value.isAsAsked) return not({ is: 'reads-otherwise', item: Number(of) });
      const all = 'question' in there.value ? [...there.value.question.shown.files, ...there.value.answers.flatMap((one) => one.files)] : there.value.files;
      const [saved, lost, taken] = [[] as string[], [] as string[], new Set<string>()];
      for (const file of all) {
        const bytes = await fetched(to, file);
        if (typeof bytes === 'string') return not({ is: bytes });
        if (bytes === null) { lost.push(file.name); continue; }
        for (;;) {
          const name = free(safeName(file.name), taken);
          taken.add(name.toLowerCase());
          const [path, lies] = [`${folder}/${name}`, await given.bytes(`${folder}/${name}`)];
          if (lies === 'nothing there' ? await given.put(path, bytes) === 'written' : typeof lies !== 'string' && sumOf(lies) === file.sha256) { saved.push(path); break; }
          if (typeof lies === 'string') { lost.push(name); break; }
        }
      }
      return came({ saved, lost });
    }),
  };
}
export type Command = ReturnType<typeof command>;
