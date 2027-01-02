import { AGENTS, ANSWER, TAKE_BACK, WAITING, afterAnswers, answerNamed, isPickable, saidIn, whyNot, type Why as NotTaken, bringBack, carriedAnswer, clears, did, endedBy, hasTaken, everyAnswer, filesWaitingFor, give, IN_HAND_MS, isDecided, isHeld, isHere, isInTheWay, keepBack, KEPT_MS, isAskedBack, laterFor, NO_ANSWERS, open, putOff, readAnswers, reply, send, standBy, standingOf, takeBack, use, wornOut, writeAnswers, wroteLast, type Answer, type Answers } from '../answers/offers.ts';
import { answersTo, heardOf, lettersFor, markedFor, shortFor, standsFor } from '../answers/views/carried.ts';
import { answersFor, ownFor } from '../answers/views/log.ts';
import { sentFor } from '../answers/views/sent.ts';
import { notTaken, takenSaid, waitingSaid } from '../answers/views/maya.ts';
import { filled, isDevice, isZone, openCalls, type Calls, type Outcome, type Push, type Sentences } from '../calls/offers.ts';
import { reasonsFor } from '../calls/views/reasons.ts';
import { switchFor } from '../calls/views/switch.ts';
import { awaited, countsOn, heardFrom, silentSince, settingsOf, watchComputers, worksSince, type Act, type Change, type EngineRoom, type Sent, type Word } from '../computers/offers.ts';
import { computersFor } from '../computers/views/computers.ts';
import { askerOf, computerSeer, COPIED, copiedBy, deskSeer, deviceOf, opens, afterPeople, hasRight, isComputer, isEnded, isOwn, isOfArea, maySee, NO_PEOPLE, read, readAt, readCopied, readPeople, RIGHTS, stranger, tellDesk, whichComputer, whoAsks, writePeople, type Asked, type Call as PageCall, type People, type Person, type Right, type Seer } from '../people/offers.ts';
import { opensFor } from '../people/views/opens.ts';
import { answeredTo, bytesFor, isKnown, lookOf, nothingFor, placeFor, repliedTo } from '../people/views/look.ts';
import { consistsOf, copyStands, pieceNow, type WholeDesk } from '../copies/offers.ts';
import { copyFor, pieceOfAll } from '../copies/views/given.ts';
import { ask, BRING, CALL, CALL_MOST, carriedEnd, change, close, closedBy, consentFor, COPY_PIECE, itemOf, mayEnd, nextFor, openFor, openQuestions, PIECE_OF, questionFor, withdraw, type Asked as Question, type Call, type CallOf, type Gives, type Heard, type Questions } from '../questions/offers.ts';
import { closingsFor, countFor, foundFor, listFor, toldTo, wholeFor, type Why } from '../questions/views/told.ts';
import { overFor, waitingFor } from '../questions/views/waiting.ts';
import { isFinal } from '../shared/both/answers.js';
import { agreesTo } from '../shared/both/text.js';
import { wallOf } from '../shared/both/hours.js';
import { clearOut, FILES_MOST, hasFile, isSum, partOf, PIECE, ROOM, roomIn, settles, takePiece, takesWords, together, wordFor, type Room } from '../shared/acts/files.ts';
import { openBook } from '../shared/acts/open-book.ts';
import type { Of } from '../shared/domain/closed.ts';
import { fault } from '../shared/domain/fault.ts';
import { isText, isWhole } from '../shared/domain/fits.ts';
import { letGo, type Became } from '../shared/domain/letter.ts';
import { between, DAY, HOUR, isMoment, later, MINUTE, SECOND } from '../shared/domain/moment.ts';
import type { Once } from '../shared/domain/once.ts';
import { done, refuse, type Refusal, type Result } from '../shared/domain/result.ts';
import { sumOf } from '../shared/domain/sum.ts';
import { saysOf as saysBack } from '../shared/domain/went-back.ts';
import type { Chance } from '../shared/ports/chance.ts';
import type { Clock } from '../shared/ports/clock.ts';
import type { FileStore } from '../shared/ports/file-store.ts';
import type { Journal, Written } from '../shared/ports/journal.ts';
import { afterTalk, alarm, carriedWords, ends, filesFor, filesOfTalk, filesUnheard, FORGOTTEN, hear, isTheirThread, keyOf, listed, listens, NO_TALK, over, readIn, readTalk, readUntil, replied, rowIn, say, standingSaid, type Standing, takeBackWords, tell, threadOf, unreadable, wanted, wordsByMark, markIn, wordsIn, writeTalk, type Memory, type Talk } from '../talk/offers.ts';
import { agentFor, agentsFor, listedFor, callsFor, unreadIn, unreadOld, type Want } from '../talk/views/agents.ts';
import { alarmsFor } from '../talk/views/alarms.ts';
import { isWhereTheyTalk, oneOf, wordLettersFor, wordsOf } from '../talk/views/heard.ts';
import { talkFor } from '../talk/views/talk.ts';

export { tellDesk, type Asked };
export type Ports = { clock: Clock; chance: Chance; people: Journal; questions: Journal; answers: Journal; talk: Journal; files: FileStore; /** The folder of the desk, with `calls.json`, `desk.json` and `copied.json`, in which the journals lie too. */ calls: FileStore };
/** What stands behind the desk. */
export type Behind = { /** What wakes the devices, with the public half of the key by which they know this desk. Without it nobody is called, and the page has no switch for it. */ calls: { push: Push; key: string; says: Sentences } | null; /** The queue for heavy jobs, which knows how the computers stand. Without it the page has no room for them. */ engineRoom?: EngineRoom | null; /** What the desk says of its own copy, and the name of the computer on which it runs. Without it nobody hears on the page that the copy is too old. */ copies?: { says: Readonly<Record<'name' | 'copyOld' | 'copyNone' | 'itsComputer', string>>; here: string | null } | null; /** Hears of a failure that no form of an answer foresees. */ failed(error: unknown): void; /** Hears at the start why nobody can read the talk. */ noTalk?(why: string): void; /** Hears at the start where in the settings an area stands whose next number was given out in another one. */ taken?(area: number): void; /** Hears how it stands with the disk, once at each change. */ room?(is: Room): void; /** Hears what came of calling a device, and not which device. */ called(is: Outcome): void; /** Hears once at each change why the page opens for nobody, or did not for a call without an address. */ pageIs?(why: PageShut | null): void };
/** `no-list`: the settings say nothing of who must not see the page, and it has several areas. `no-address`: the last call for the page had none that counts, less than ten minutes ago. */
export type PageShut = 'no-list' | 'no-address';
export type Settings = {
  /** The name of this desk, which every question and every answer carries, so that none of them fits another one. */
  name: string;
  /** What is kept apart here, each with the number of its first question and with the lead that coordinates it: the title of its thread and the computer where it works. The talk on the page belongs to the first one. */
  areas: readonly { name: string; first: number; coordinator: { on: string; title: string } | null }[];
  /** The computers that may ask here, each with the public half of its key and the one area to which all that it asks belongs. One without a known area is refused. */
  computers: readonly { name: string; key: string; area: string }[];
  /** What some of these computers may do beside asking, each right with their names. What nobody names nobody may do. */
  rights?: Readonly<Partial<Record<Right, readonly string[]>>> | undefined;
  /** Which computers may carry out the consents of another area, and of which. */
  confirms?: readonly { computer: string; area: string }[] | undefined;
  /** The whole addresses of the pages, that of this one first. */
  pages: readonly [string, ...string[]];
  /** Whoever the settings name. One of them runs the page, and whoever opens it is that one. */
  people: readonly Person[];
  /** The addresses of the devices that find no page. Null or nothing where the settings hold no such list. */
  noPageFor?: readonly string[] | null | undefined;
  /** So many bytes of one person's words may wait here at a time, five million when nothing is said. */
  words?: number | undefined;
  /** And so many bytes of their files, 500 million when nothing is said. */
  ownFiles?: number | undefined;
};
type Books = { people: People; questions: Questions; answers: Answers; talk: Talk; calls: Calls | null };
type Handed = Record<string, unknown>;

/** How often whoever has to be called is called: while somebody looks, and otherwise. */
const [LOOKED_AT, ALONE] = [10 * SECOND, MINUTE];
/** An address of a page to click is good for this long, and once. */
const TICKET_MS = MINUTE;
/** Whatever a device says that is neither an answer nor words nor a file is shorter than this, and so is each name that the desk keeps. */
const [SAID_MOST, NAME_MOST] = [64_000, 500];
/** A page to click is small. Whatever is larger is fetched in parts. */
const CLICKED_MOST = 5 * PIECE;
/** What the desk says under this name is that its copy is too old. The wire takes no name with a space, so no computer can have an alarm that is called the same. */
const COPY_ALARM = 'the copy';
/** It looks at least once a minute. When that did not happen for so long, its computer slept. */
const SLEPT_MS = 10 * MINUTE;
/** One call of a program beside the web server has no address of a device, and must not stand as a fault for good. */
const UNADDRESSED_MS = 10 * MINUTE;
/** So much goes to a computer in one reply. */
const LETTERS_MOST = { at_a_time: 20, bytes: 8_000_000 };

/** Whatever stands behind the desk may fail in a way of its own. Then nobody knows what became of the call, `failed` hears why, and nothing else stands still for it. */
function heldApart({ calls, copies = null, engineRoom = null, failed, room = () => {}, noTalk = () => {}, taken = () => {}, pageIs = () => {}, called }: Behind) {
  const nobodyKnows = (error: unknown): 'could not ask' => { failed(error); return 'could not ask'; };
  const orNobodyKnows = <Asks extends unknown[], Says>(does: (...asks: Asks) => Promise<Says>) => (...asks: Asks): Promise<Says | 'could not ask'> => (async () => does(...asks))().catch(nobodyKnows);
  return {
    calls: calls && { ...calls, push: { send: orNobodyKnows((device, call) => calls.push.send(device, call)) } satisfies Push }, copies, room, noTalk, taken, pageIs, called,
    engineRoom: engineRoom && { ask: orNobodyKnows(() => engineRoom.ask()), act: orNobodyKnows((act: Sent) => engineRoom.act(act)), settings: orNobodyKnows(() => engineRoom.settings()), set: orNobodyKnows((change: Change, tries: boolean) => engineRoom.set(change, tries)), tryAll: orNobodyKnows((changes: readonly Change[]) => engineRoom.tryAll(changes)) } satisfies EngineRoom,
  };
}

export function desk(ports: Ports, whole: Behind, { name, areas: apart, computers, rights, confirms = [], pages, words, ownFiles = FILES_MOST, people: settled, noPageFor = null }: Settings) {
  const { clock } = ports;
  const behind = heldApart(whole);
  const now = () => clock.now();
  /** What each computer said when it last came, or since when it is awaited. */
  let heard = awaited(computers.map((one) => one.name), now());
  const machines = behind.engineRoom && watchComputers({ engineRoom: behind.engineRoom, clock });
  const settings = behind.engineRoom && settingsOf(behind.engineRoom);
  /** The talk on the page belongs to the first area. */
  const lead = apart[0]?.coordinator ? { area: apart[0].name, ...apart[0].coordinator } : null;
  /** Its file is damaged, so there is none until somebody has mended that and started the desk anew. */
  let isTalkLost = false;
  /** What the computers said of their threads. */
  let memory: Memory = FORGOTTEN;
  /** When each talk was last open on a page, by the time that runs. */
  const openTalks = new Map<string, { want: Want; at: number }>();
  /** The computers whose last round said that the page may not talk with their threads. */
  const mute = new Set<string>();
  /** The computers that bring words into a closed thread. */
  const opensClosed = new Set<string>();
  /** How a thread stands for words, as its computer said with what was said there. */
  const standings = new Map<string, Standing>();
  /** The area under which the words of this computer are kept and counted: null for that of the page, and undefined for a computer of no area of this desk. */
  const apartName = (who: Seer): string | null | undefined => areaOf(who) === undefined ? undefined : areaOf(who) === apart[0] ? null : areaOf(who)!.name;
  const areaNameOf = (computer: string) => [...named.values()].find((one) => one.name === computer)?.area;
  const leading = lead && { on: lead.on, title: lead.title };
  let room: Room = 'enough';
  function standsWith(is: Room): void { if (is !== room) behind.room(room = is); }
  /** Every writing tells how it stands with the disk. */
  const told = <Asks extends unknown[]>(does: (...asks: Asks) => Promise<Written>) => async (...asks: Asks) => { const came = await does(...asks); if (came !== 'written') standsWith(ROOM[came]); return came; };
  const telling = (one: Journal): Journal => ({ ...one, add: told(one.add), keep: told(one.keep) });
  const files: FileStore = { ...ports.files, put: told(ports.files.put) };
  const looksForRoom = async () => { standsWith(await roomIn(ports.files, room)); };
  /** Whether nothing new is taken. A disk that was full a moment ago is asked again first. */
  const isFull = async () => { if (!takesWords(room)) await looksForRoom(); return !takesWords(room); };
  /** Whether no file comes any more. */
  const isShort = async () => { if (room !== 'enough') await looksForRoom(); return room !== 'enough'; };
  let books: Books | null = null;
  const opened = (): Books => { if (!books) throw fault('somebody asked a desk that has not started'); return books; };
  /** When somebody looked last, by the time that runs whatever the clock on the wall was set to. */
  let looked = -Infinity;
  /** When the list of threads was last asked for, by the same time. */
  let listAsked = -Infinity;
  /** When each device looked last, by the same time. */
  const lookedAt = new Map<string, number>();
  /** Which round comes next. An older one that wakes up finds that it is no longer meant. */
  let round = 0;
  /** Each computer that may ask, by its key. */
  const named = new Map(computers.filter(({ area }) => apart.some((one) => one.name === area)).map((one) => [one.key, { ...one, rights: new Set(RIGHTS.filter((right) => rights?.[right]?.includes(one.name) === true)), confirms: confirms.filter(({ computer }) => computer === one.name).map(({ area }) => area) }]));
  const areaOf = (who: Seer) => apart.find((one) => one.name === who.area);
  /** The row of numbers of an area ends where the next one begins. */
  const rowOf = ({ first }: Settings['areas'][number]) => ({ first, until: apart.reduce<number | null>((next, one) => one.first > first && (next === null || one.first < next) ? one.first : next, null) });
  /** Whether this thread is that of the lead who coordinates the area of this computer. */
  const isCoordinator = (who: Seer, title: string | undefined) => { const lead = areaOf(who)?.coordinator ?? null; return lead !== null && lead.on === who.computer && lead.title === title; };
  const isOfTheTalk = (mark: string) => mark.startsWith('W');
  const isTheirPlace = (who: Seer) => lead !== null && isWhereTheyTalk(who, lead);
  /** Whether words of this mark are for this computer to carry: those to a thread, or those to the coordinator. */
  const carriesWords = (who: Seer, mark: string) => { const area = apartName(who); const one = area === undefined ? null : wordsByMark(opened().talk.book, markIn(mark, area)); return one?.to ? who.computer === one.to.on : isTheirPlace(who); };
  /** The name under which the journal has the words that a computer calls so. A computer of no area names nothing that is there. */
  const theirMark = (who: Seer, mark: string) => markIn(mark, apartName(who) ?? null);
  const isOurs = (who: Seer, mark: string) => isOfTheTalk(mark) ? carriesWords(who, mark) : aboutOf(who, mark) !== null;
  /** The question that a letter to its asker is about, for a computer of its area. */
  const aboutOf = (who: Seer, mark: string) => questionFor(who, opened().questions.book, itemOf(mark) ?? '');
  const tickets = new Map<string, { bytes: Uint8Array; until: string }>();

  /** Of one kind one thing goes after the other, also after one that failed. */
  const turns = new Map<string, Promise<unknown>>();
  function inTurn(key: string, work: () => Promise<void>): Promise<void> { const mine = (turns.get(key) ?? Promise.resolve()).then(work, work); turns.set(key, mine); return mine; }

  /** Files that nobody needs any more, by their sums, and when somebody last brought or named one. */
  let outworn: ReadonlySet<string> = new Set();
  const touched = new Map<string, number>();
  const touch = (sha256: string) => { touched.set(sha256, clock.passed()); };
  const isTheirs = (who: Seer, sha256: string) => isComputer(who) ? isBesideOwn(who, sha256) : isBeside(who, sha256) || isFrom(who, sha256);
  /** The computers of an area bring for each other, and a person for nobody else. A sum is no secret, so whoever only names a file that lies here for others hears what they would hear of one that never was, after the same work of the disk. */
  const bringer = (who: Seer) => wordFor([who.area, who.name]);
  /** Whether whoever names these files may, and has brought what is not theirs yet. Only when none is missing they are put with all others, for whoever lacks one names them all once more. */
  async function lacking(who: Seer, all: readonly { sha256: string; bytes: number }[]): Promise<readonly string[]> {
    const named = [...new Map(all.map((one) => [`${one.sha256} ${one.bytes}`, { ...one, by: isTheirs(who, one.sha256) ? null : bringer(who) }])).values()];
    const lacks: string[] = [];
    for (const one of named) { touch(one.sha256); if (!await hasFile(files, one)) lacks.push(one.sha256); }
    if (lacks.length === 0) for (const one of named) if (one.by !== null && !await settles(files, one)) lacks.push(one.sha256);
    if (lacks.length === 0) outworn = new Set([...outworn].filter((sha256) => !named.some((one) => one.sha256 === sha256)));
    return lacks;
  }
  const hasFiles = (who: Seer) => async (all: readonly { sha256: string; bytes: number }[]) => (await lacking(who, all)).length === 0;
  /** The questions that wait for somebody: nobody took them back, and nobody has answered them as they read now. */
  const unanswered = (who: Seer) => openFor(who, opened().questions.book).filter(({ asked }) => endedBy(opened().answers.book, asked) === null);
  /** Those that nobody has decided, also when somebody wrote and chose nothing. */
  const undecided = (who: Seer) => openFor(who, opened().questions.book).filter(({ asked }) => !isDecided(opened().answers.book, asked));
  /** There is one person of the page: who asks at its doors, and whom the desk calls. */
  const person = () => whoAsks(settled, { who: 'page' });
  const runner = () => person().name ?? '';
  const wall = { address: pages[0], noPageFor, areas: apart.length };
  /** What was told last of why the page stays shut. */
  let shut: PageShut | null = null;
  const tells = (why: PageShut | null) => { if (why !== shut) behind.pageIs(shut = why); };
  if (noPageFor === null && apart.length > 1) tells('no-list');
  /** When the last call without an address came, by the time that runs. */
  let unaddressed = 0;
  const lapses = () => { if (shut === 'no-address' && clock.passed() - unaddressed >= UNADDRESSED_MS) tells(null); };
  /** Where each computer called from last, in memory alone. One whose address is unknown is not here. */
  const callsFrom = new Map<string, string>();
  function calledFrom(computer: string, forwarded: string | undefined) {
    const from = deviceOf(forwarded ?? null);
    if (from === null) callsFrom.delete(computer); else callsFrom.set(computer, from);
  }
  /** What `status` on the computer of the desk hears of the page, and no other computer. */
  function pageStands() {
    lapses();
    const own = apart[0]?.name;
    const on = noPageFor === null || noPageFor.length === 0 ? [] : computers.flatMap(({ name: computer, area }) => { const from = callsFrom.get(computer); return area === own || from === undefined || noPageFor.includes(from) ? [] : [{ computer, area, from }]; });
    return { ...shut === null ? {} : { page: shut }, ...on.length === 0 ? {} : { opens_on: on } };
  }
  /** A question as it reads now, or null when nobody asks it any more or it is not there for whoever wants it. */
  const asksNow = (who: Seer, item: unknown): Question | null => { const one = isText(item) ? questionFor(who, opened().questions.book, `${item}`) : null; return one?.ended === null ? one.asked : null; };
  /** The same, and one that the coordinator closed with an earlier answer: its person may still say something else. */
  const takesAnswer = (who: Seer, item: unknown): Question | null => { const one = isText(item) ? questionFor(who, opened().questions.book, `${item}`) : null; return one && (one.ended === null || one.ended.cites !== null) ? one.asked : null; };

  /** What could not be written now is tried again. */
  const again = (came: Result<null>, work: () => Promise<void>) => { if (!came.ok) clock.after(LOOKED_AT, work); };
  /** Its ten seconds are over. */
  async function goesOut(one: Answer): Promise<void> {
    again(await send(opened().answers, one, { now: now(), counts: !isEnded(opened().people.book, one.text.key) }), () => goesOut(one));
  }
  /** The seconds are counted by the time that runs, for the clock on the wall can be set back meanwhile, and a timer can come a little early. */
  function holds(one: Answer): void {
    if (one.way.until === null) return;
    const ends = clock.passed() + Math.min(IN_HAND_MS, Math.max(0, between(now(), one.way.until)));
    const waits = () => clock.after(Math.max(0, ends - clock.passed()), async () => { if (clock.passed() < ends) waits(); else await goesOut(one); });
    waits();
  }
  /** What a key signed that has ended stays here, as long as no computer has fetched it. */
  async function keepsBack(): Promise<Result<null>> {
    const { people, answers } = opened();
    for (const one of everyAnswer(answers.book)) {
      if (one.way.state !== 'sent' || !isHere(one.way) || !isEnded(people.book, one.text.key)) continue;
      const came = await keepBack(answers, one, now());
      if (!came.ok) return came;
    }
    return done(null);
  }
  /** A letter that waits because a computer of version 0.1.8 doubted the page hears, once, that it can go on. Nobody compares any page now, so nothing else would say it. */
  const clearsUp = (isMine: (one: Answer) => boolean): Promise<Result<null>> => clears(opened().answers, isMine, now());

  /** Everybody for whom something new waits is called, on each device that wants it. */
  const callAll = () => inTurn('the calls', async () => {
    await opened().calls?.round({ reasonsOf, unheard: [], lookedAt: (id) => lookedAt.get(id) ?? -Infinity });
  });
  function goRound(ms: number): void {
    const mine = round += 1;
    clock.after(ms, async () => {
      if (mine !== round) return;
      try { await looksForRoom(); await looksAtCopy(); } finally { clock.after(0, callAll); if (mine === round) goRound(clock.passed() - looked < MINUTE ? LOOKED_AT : ALONE); }
    });
  }

  function ownParts(who: Seer) {
    const { people, questions, answers } = opened();
    const at = now();
    const askedOn = (item: string) => { const on = questionFor(who, questions.book, item)?.on; return { on: on ?? '', silent: on === undefined ? null : silentSince(heard, on, at) }; };
    const waiting = waitingFor(who, questions.book, ownFor(who, answers.book, at), at);
    const withdrawn = (item: string) => waiting.ended.find((one) => one.item === item && one.why === 'withdrawn') ?? null;
    return { waiting, mine: answersFor(who, answers.book, askedOn, (news) => readAt(people.book, who, news) !== null, (sha256) => outworn.has(sha256), (on, key) => countsOn(heard, on, key), at, withdrawn) };
  }
  /** Why the device at this place is called. */
  function reasonsOf(_id: string, zone: string) {
    const who = person();
    if (who.name === null || behind.calls === null) return null;
    const { waiting, mine } = ownParts(who);
    const answered = callsFor(who, opened().talk.book, { lead: leading, now: now(), areaOf: areaNameOf, opened: (news) => readAt(opened().people.book, who, news) !== null });
    return reasonsFor(who, { ...waiting, log: mine.log, alarms: alarmsOf(who), answered }, behind.calls.says, zone, now());
  }
  const alarmsOf = (who: Seer) => alarmsFor(who, opened().talk.book, (news) => readAt(opened().people.book, who, news));
  /** What comes of an alarm on the devices of whoever runs the page. */
  function callsBy(area: string): 'now' | 'nobody' {
    const { calls } = opened();
    const theirs = (calls?.book ?? []).filter(({ refused }) => !refused && person().areas.includes(area));
    return theirs.length === 0 ? 'nobody' : 'now';
  }
  /** The files of this person that wait here, for an agent or for the coordinator. */
  const filesFrom = (who: Seer) => { const isTheirs = (person: string) => isOwn(who, person); return [...filesWaitingFor(opened().answers.book, isTheirs), ...filesUnheard(opened().talk.book, isTheirs)]; };
  const takesFiles = (who: Seer) => (more: readonly { sha256: string; bytes: number }[]) => more.length === 0 || together([...filesFrom(who), ...more]) <= ownFiles;
  function aroundFor(who: Seer) {
    const at = now();
    return { memory, lead: leading, now: at, areaOf: areaNameOf, reopens: (on: string) => opensClosed.has(on), stands: (on: string, thread: string) => standings.get(keyOf(on, thread)), silent: (on: string) => silentSince(heard, on, at), opened: (news: string) => readAt(opened().people.book, who, news) !== null };
  }
  /** The threads and the open talk, for whoever runs the page. */
  function talksFor(who: Seer, want: Want | null) {
    const { talk } = opened();
    const around = aroundFor(who);
    const asks = want ? unanswered(who).filter(({ thread, on }) => thread?.id === want.thread && on === want.on).map(({ asked }) => asked.item) : [];
    return { agents: agentsFor(who, talk.book, around), agent: agentFor(who, talk.book, around, want, asks) };
  }
  /** Whoever has a talk open has read it, and the computer is asked for its turns. */
  async function opensTalk(who: Seer, want: Want): Promise<void> {
    /** No thread is named for the talk of before with the coordinator. */
    const isOld = want.thread === '';
    if (!isOld) openTalks.set(keyOf(want.on, want.thread), { want, at: clock.passed() });
    const around = { lead: leading, now: now(), areaOf: areaNameOf, opened: (one: string) => readAt(opened().people.book, who, one) !== null };
    for (const news of isOld ? unreadOld(who, opened().talk.book, around) : unreadIn(who, opened().talk.book, around, want)) await read(opened().people, who, news, now());
  }
  /** Where words that name a thread go, when that takes any. */
  function threadFor(who: Seer, on: string, id: string) {
    const its = areaNameOf(on);
    if (its === undefined || !who.areas.includes(its)) return null;
    const area = its === apart[0]?.name ? null : its;
    const row = rowIn(memory, on, id);
    if (row) return row.child === false && row.closed === false ? { id, title: row.title, on, area } : null;
    const known = opened().talk.book.words.map((one) => threadOf(one, leading)).find((one) => one?.on === on && one.thread === id);
    /** Before the list of a computer has come, nobody knows that the thread is gone, so the computer decides. */
    if (!memory.lists.has(on) && !mute.has(on)) return { id, title: known?.title ?? '', on, area };
    /** It stands in no list, so it is closed or gone, and the computer that opens closed threads decides which. */
    const title = known?.title || memory.reads.get(keyOf(on, id))?.title;
    return opensClosed.has(on) && memory.talks.has(on) && title ? { id, title, on, area } : null;
  }
  const partsFor = (who: Seer, place: unknown, about: unknown) => ({ ...shownTo(who, place, about), full: !takesWords(room), files: { left: Math.max(0, ownFiles - together(filesFrom(who))), short: room !== 'enough' } });
  /** The sum by which the page knows the place where this desk calls it: what it says of that switch in `calls.has`. */
  const placeOf = (place: unknown) => isText(place) ? opened().calls?.book.find(({ to, zone }) => sumOf(`${to.endpoint}\n${zone}`) === place)?.id : undefined;
  function shownTo(who: Seer, place: unknown = null, about: unknown = null) {
    const { talk, calls } = opened();
    const at = now();
    const { waiting, mine } = ownParts(who);
    const over = overFor(who, opened().questions.book, ownFor(who, opened().answers.book, at), about);
    const older = over?.ended && !waiting.ended.some(({ item }) => item === over.ended?.item) ? [over.ended] : [];
    return {
      ...waiting, over: over?.item ?? null, at, address: new URL(pages[0]).host, runs: runner(),
      calls: calls && behind.calls && switchFor(who, calls.book, behind.calls.key, placeOf(place)), ended: [...waiting.ended, ...older, ...mine.ended], log: [...mine.log, ...talkFor(who, talk.book, { place: lead && { on: lead.on, silent: silentSince(heard, lead.on, at) }, works: lead && worksSince(heard, lead.on, at), now: at })], isLed: lead !== null, noTalk: isTalkLost ? name : null, news: mine.news, alarms: alarmsOf(who).map(({ news: _, night: __, ...one }) => one), computers: who.runsThePage && machines?.isThere === true,
    };
  }

  const newsFor = (who: Seer) => ownParts(who).mine.news.map(({ id }) => id);

  /** What they have read when they open this row. An alarm that is over since they last looked is something new. */
  const newsBy = (who: Seer, id: string): string | null => alarmsOf(who).find((one) => one.id === id)?.news ?? (newsFor(who).includes(id) ? id : null);

  /** What a person can do with one thing that they name. */
  const NAMED: Record<string, (who: Seer, id: string, handed: Handed) => Promise<Result<null>>> = {
    'take-back': async (who, id) => who.name !== null && wordsIn(opened().talk.book, who.name, id) ? takeBackWords(opened().talk, who.name, id, now()) : takeBack(opened().answers, who, id, now()),
    opened: async (who, id) => {
      if (answerNamed(opened().answers.book, id)) return open(opened().answers, who, id, now());
      const news = newsBy(who, id);
      return news === null ? refuse('unknown-news') : read(opened().people, who, news, now());
    },
    'stand-by': async (who, id, { shown }) => Number.isInteger(shown) ? standBy(opened().answers, who, id, Number(shown), (item) => asksNow(who, item), now()) : refuse('bad-call'),
  };
  const DOES: Record<string, (who: Seer, handed: Handed) => Promise<Result<null>>> = {
    async answer(who, handed) {
      const { answers } = opened();
      const { question } = handed as { question?: { item?: unknown } };
      const came = await give(answers, who, handed, { question: takesAnswer(who, question?.item), now: now(), hasFiles: hasFiles(who), most: words, isFull: await isFull(), takesFiles: takesFiles(who) });
      const one = came.ok ? answerNamed(answers.book, `${handed['id']}`) : null;
      if (one) holds(one);
      return came;
    },
    async 'put-off'(who, { item, until }) { return isText(item) && isText(until) ? putOff(opened().answers, who, asksNow(who, item), `${until}`, { now: now(), tells: questionFor(who, opened().questions.book, `${item}`)?.thread != null }) : refuse('bad-call'); },
    async 'bring-back'(who, { item }) { const one = asksNow(who, item); return one ? bringBack(opened().answers, who, one, now()) : refuse('bad-call'); },
    async say(who, handed) {
      return say(opened().talk, who, handed, { isLed: lead !== null, now: now(), hasFiles: hasFiles(who), isFull: await isFull(), takesFiles: takesFiles(who), thread: (on, id) => threadFor(who, on, id) });
    },
    async 'call-me'(who, { device, zone }) {
      const { calls } = opened();
      if (!calls || !isDevice(device) || !isZone(zone)) return refuse('bad-call');
      /** A page is known by its place alone. */
      const id = sumOf(device.endpoint);
      return calls.add({ id, to: { endpoint: device.endpoint, keys: { p256dh: device.keys.p256dh, auth: device.keys.auth } }, zone, reasons: reasonsOf(id, zone)?.reasons ?? [] });
    },
    async 'do-not-call'(_who, { place }) { const [{ calls }, id] = [opened(), placeOf(place)]; return calls && id !== undefined ? calls.remove(id) : refuse('bad-call'); },
  };
  /** What came is a text of JSON that holds one object, or nothing that anybody could use. One that is nested deeper than this program can follow is a `RangeError`. A letter that is only half of one can be neither signed nor written down. */
  const broken = (): never => { throw new SyntaxError('half a letter'); };
  function handedIn({ body }: Pick<Asked, 'body'>, most = SAID_MOST): Handed | null {
    if (body.length > most) return null;
    let one: unknown;
    try { one = JSON.parse(new TextDecoder().decode(body), (name, value) => name.isWellFormed() && (typeof value !== 'string' || value.isWellFormed()) ? value : broken()); } catch (error) { if (error instanceof SyntaxError || error instanceof RangeError) return null; throw error; }
    return typeof one === 'object' && one !== null && !Array.isArray(one) ? one as Handed : null;
  }
  const whoIs = (asked: Asked) => whoAsks(settled, asked);
  async function does(who: Seer, handed: Handed | null): Promise<Result<null>> {
    const [what, id] = [handed?.['do'], handed?.['id']];
    if (isText(id) && `${id}`.length > NAME_MOST) return refuse('bad-call');
    const work = Object.entries(DOES).find(([name]) => name === what)?.[1];
    if (handed && work) return work(who, handed);
    const named = Object.entries(NAMED).find(([name]) => name === what)?.[1];
    return handed && named && isText(id) ? named(who, `${id}`, handed) : refuse('bad-call');
  }

  /** What came of it: taken, with until when it can be taken back, or why not. */
  type Beside = { until: string | null } | { why: NotTaken };
  /** An answer from beside the page goes the road of one of the page: what that one would hold, the desk fills in itself. */
  async function answersBeside(who: Seer, { id, item, print, pick, words }: Of<typeof ANSWER>): Promise<Beside> {
    const { answers, questions } = opened();
    const named = `${item}`;
    const told = (one: Answer) => one.way.code !== null && one.way.state === 'refused' ? { why: whyNot(one.way.code) } : { until: one.way.until };
    const same = answerNamed(answers.book, id);
    if (same) {
      if (same.text.item !== named || same.text.print !== print || !isOwn(who, same.person)) return { why: 'bad-call' };
      return same.way.state === 'taken-back' ? { why: 'gone' } : told(same);
    }
    const asked = asksNow(who, named);
    if (!asked) return { why: questionFor(who, questions.book, named)?.ended?.cites != null ? 'answered' : 'gone' };
    if (asked.print !== print) return { why: 'changed' };
    if (!isPickable(asked)) return { why: 'page-only' };
    const before = standingOf(answers.book, asked);
    const instead = before && isOwn(who, before.person) && isAskedBack(before.way) ? before.id : null;
    const came = await does(who, { do: 'answer', id, about: null, instead, question: asked, pick, words: saidIn(words), files: [] });
    if (!came.ok) return { why: whyNot(came.refused) };
    const made = answerNamed(answers.book, id);
    return made ? told(made) : { why: 'bad-call' };
  }
  async function takesBackBeside(who: Seer, id: string): Promise<Beside> {
    const { answers } = opened();
    const one = answerNamed(answers.book, id);
    if (!one || !isOwn(who, one.person) || one.way.state === 'refused') return { why: 'gone' };
    if (one.way.state === 'taken-back') return { until: null };
    if (!isPickable(one.question) || one.text.files.length > 0) return { why: 'page-only' };
    const came = await takeBack(answers, who, id, now());
    if (!came.ok) return { why: whyNot(came.refused) };
    return answerNamed(answers.book, id)?.way.late === true ? { why: 'too-late' } : { until: null };
  }

  /** What a person can ask of the computers. Whatever else came only looks. */
  const sawOf = (saw: unknown) => {
    const { is, since, until } = (saw ?? {}) as Record<string, unknown>;
    return isText(is) && (since === null || isText(since)) && (until === null || isText(until)) ? { is: `${is}`, since: since === null ? null : `${since}`, until: until === null ? null : `${until}` } : null;
  };
  const modeFor = (mode: 'full' | 'shared', group: unknown, until: unknown, day: unknown, saw: unknown): Act | null => {
    const word = sawOf(saw);
    return word && isText(group) && isText(until) && isMoment(`${until}`) && (day === undefined || isText(day)) ? { do: mode, group: `${group}`, until: `${until}`, ...day !== undefined && { day: `${day}` }, saw: word } : null;
  };
  const endFor = (what: 'full-end' | 'shared-end', group: unknown, saw: unknown): Act | null => {
    const word = sawOf(saw);
    return word && isText(group) ? { do: what, group: `${group}`, saw: word } : null;
  };
  /** Null for one that shows no word at all, which is what is shown while no project goes first. */
  const firstSaw = (saw: unknown): { saw: Word | null } | null => {
    if (saw === null) return { saw: null };
    const { project, since, until } = (saw ?? {}) as Record<string, unknown>;
    return (project === null || isText(project)) && (since === null || isText(since)) && isText(until) ? { saw: { project: project === null ? null : `${project}`, since: since === null ? null : `${since}`, until: `${until}` } } : null;
  };
  const firstFor = ({ do: what, project, until, saw }: Handed): Act | null => {
    const shown = firstSaw(saw);
    if (!shown || !isText(project)) return null;
    if (what === 'first-end') return { do: 'first-end', project: `${project}`, ...shown };
    return isText(until) && isMoment(`${until}`) ? { do: 'first', project: `${project}`, until: `${until}`, ...shown } : null;
  };
  const avoidEndFor = ({ computer, project, saw }: Handed): Act | null => {
    const { since, until } = (saw ?? {}) as Record<string, unknown>;
    return isText(computer) && isText(project) && (since === null || isText(since)) && isText(until) ? { do: 'avoid-end', computer: `${computer}`, project: `${project}`, saw: { since: since === null ? null : `${since}`, until: `${until}` } } : null;
  };
  /** More changes than one form has. */
  const CHANGES_MOST = 50;
  const isValue = (one: unknown) => typeof one === 'boolean' || (typeof one === 'number' && Number.isFinite(one)) || typeof one === 'string';
  const changesIn = (said: unknown): Change[] => {
    if (!Array.isArray(said) || said.length > CHANGES_MOST) return [];
    const all = said.map((one): Change | null => {
      const { id, kind, name, value, was, until, then } = (one ?? {}) as Record<string, unknown>;
      const isEnd = (until === undefined || until === null || isText(until)) && (then === undefined || then === null || isValue(then));
      const end = until === undefined ? {} : { until: until as Change['until'], then: then as Change['then'] };
      return isText(id) && isText(kind) && (name === null || isText(name)) && isValue(value) && (was === null || isValue(was)) && isEnd ? { id: `${id}`, kind: `${kind}`, name: name === null ? null : `${name}`, value: value as Change['value'], was: was as Change['was'], ...end } : null;
    });
    return all.every((one) => one !== null) ? all as Change[] : [];
  };
  /** Null where this is nothing about settings. */
  const ofSettings = (what: unknown, said: Handed | null) => {
    if (!settings) return null;
    if (what === 'settings') return settings.read();
    const changes = what === 'set' || what === 'try' ? changesIn(said?.['changes']) : null;
    return changes === null ? null : what === 'try' ? settings.tries(changes) : settings.change(changes);
  };
  const ASKS_OF_THEM: Record<string, (said: Handed) => Act | null> = {
    full: ({ group, until, day, saw }) => modeFor('full', group, until, day, saw), shared: ({ group, until, day, saw }) => modeFor('shared', group, until, day, saw),
    'full-end': ({ group, saw }) => endFor('full-end', group, saw), 'shared-end': ({ group, saw }) => endFor('shared-end', group, saw),
    first: firstFor, 'first-end': firstFor, 'avoid-end': avoidEndFor,
    pause: ({ group }) => isText(group) ? { do: 'pause', group: `${group}` } : null, resume: ({ group }) => isText(group) ? { do: 'resume', group: `${group}` } : null,
    'pause-all': () => ({ do: 'pause-all' }), 'resume-all': ({ since }) => ({ do: 'resume-all', since: isText(since) ? `${since}` : null }),
    'rent-on': () => ({ do: 'rent-on' }), 'rent-off': () => ({ do: 'rent-off' }),
  };

  /** Whether this file lies beside a question that this person may see. */
  function isBeside(who: Seer, sha256: unknown): sha256 is string {
    if (!isSum(sha256)) return false;
    const own = everyAnswer(opened().answers.book).filter(({ person }) => isOwn(who, person)).map(({ question }) => question);
    return [...openFor(who, opened().questions.book).map(({ asked }) => asked), ...own.filter((one) => maySee(who, one))].some((one) => one.shown.files.some((file) => file.sha256 === sha256))
      || (who.runsThePage && filesOfTalk(opened().talk.book, (person) => isOwn(who, person)).some((file) => file.sha256 === sha256));
  }
  /** Whether this person has sent this file. */
  function isFrom(who: Seer, sha256: string): boolean {
    const { answers, talk } = opened();
    return [...everyAnswer(answers.book), ...talk.book.words].some(({ person, text }) => isOwn(who, person) && text.files.some((file) => file.sha256 === sha256));
  }
  async function pieceFor(who: Seer, handed: Handed | null): Promise<Uint8Array | null> {
    const { sha256, from, bytes } = handed ?? {};
    if (!isBeside(who, sha256) || !isWhole(from) || !isWhole(bytes) || Number(from) < 0 || Number(bytes) < 1 || Number(bytes) > PIECE) return null;
    return partOf(files, sha256, Number(from), Number(bytes));
  }
  /** The files that nobody needs any more now. */
  const worn = () => { const { answers, questions, talk } = opened(); return wornOut({ answers: answers.book, questions: questions.book }, [...talk.book.words.map(({ at, text }) => ({ at, files: text.files })), ...talk.book.replied], later(now(), -KEPT_MS)); };
  /** What nothing names goes too: it came for an answer that was never given. While nobody can read the talk, nobody knows which files it names. */
  async function clearsFiles(): Promise<void> {
    if (isTalkLost) return;
    outworn = worn();
    for (const [sha256, at] of touched) if (clock.passed() - at > HOUR) touched.delete(sha256);
    await clearOut(files, (sha256, by) => touched.has(sha256) || (by === null && isKept(sha256) && !outworn.has(sha256)));
  }
  const goesClearing = (ms: number) => clock.after(ms, async () => { try { await clearsFiles(); } finally { goesClearing(DAY); } });
  /** Whether something that was taken in names this file. */
  function isKept(sha256: string): boolean {
    const { answers, questions, talk } = opened();
    const own = [...[...everyAnswer(answers.book), ...talk.book.words].map(({ text }) => text.files), ...talk.book.replied.map(({ files }) => files)];
    const asked = [...everyAnswer(answers.book).map(({ question }) => question), ...[...questions.book.questions.values()].map((one) => one.asked)].map(({ shown }) => shown.files);
    return [...own, ...asked].some((files) => files.some((file) => file.sha256 === sha256));
  }
  function isBesideOwn(who: Seer, sha256: string): boolean {
    const { answers, questions, talk } = opened();
    const own = [...[...questions.book.questions.values()].map((one) => one.asked), ...everyAnswer(answers.book).map(({ question }) => question)].filter(({ area }) => isOfArea(who, area)).map(({ shown }) => shown.files);
    const beside = everyAnswer(answers.book).filter(({ question }) => isOfArea(who, question.area)).map(({ text }) => text.files);
    const area = apartName(who);
    const said = area === undefined ? [] : filesFor(talk.book, who.computer ?? '', area, isTheirPlace(who));
    return [...own, ...beside, ...said].some((files) => files.some((file) => file.sha256 === sha256));
  }
  const allOfIt: WholeDesk = {
    folder: ports.calls, files,
    named() {
      const { answers, questions, talk } = opened();
      const all = everyAnswer(answers.book);
      return [...talk.book.words.map(({ text }) => text), ...talk.book.replied, ...all.map(({ text }) => text), ...[...questions.book.questions.values()].map(({ asked }) => asked.shown), ...all.map(({ question }) => question.shown)].flatMap((one) => one.files);
    },
  };
  /** The last good copy, by what the other computer said, and since when this desk waits for one. */
  let [lastCopy, begun, began]: [string | null, string, number] = [null, now(), clock.passed()];
  /** Since when it looks without a break, and when it looked last. */
  let [awake, looksLast] = [began, began];
  /** Says to whoever runs the page that the copy is too old, and that it is not any more. */
  async function looksAtCopy(): Promise<void> {
    const [there, area, passed] = [rights?.copies?.[0], apart[0]?.name, clock.passed()];
    if (passed - looksLast > SLEPT_MS) awake = passed;
    looksLast = passed;
    if (!behind.copies || area === undefined) return;
    const itself = deskSeer(name, area);
    const stands = there === undefined ? null : copyStands({ copied: lastCopy, begun, waited: passed - began, awake: passed - awake, now: now() });
    if (stands?.is === 'soon') return;
    if (stands === null || stands.is === 'fine') { await over(opened().talk, itself, COPY_ALARM, now()); return; }
    const { says, here } = behind.copies;
    const { hour, minute } = wallOf(stands.since, clock.zone());
    const time = `${new Intl.DateTimeFormat('en-GB', { timeZone: clock.zone(), day: 'numeric', month: 'long' }).format(new Date(stands.since))}, ${hour}:${String(minute).padStart(2, '0')}`;
    await alarm(opened().talk, itself, { name: COPY_ALARM, from: says.name, since: stands.since, text: filled(stands.is === 'old' ? says.copyOld : says.copyNone, { time, there: there ?? '', here: here ?? says.itsComputer }), night: false }, now());
  }
  /** A piece of a file that is here already changes nothing, so it needs no room. Whoever may not know that it is here hears that there is none. */
  async function takesIn(who: Seer, piece: { sha256: string; part: number }, bytes: Uint8Array): Promise<Result<null>> {
    const by = isTheirs(who, piece.sha256) ? null : bringer(who);
    const isHere = by === null && !outworn.has(piece.sha256);
    touch(piece.sha256);
    return !isHere && await isShort() ? refuse('no-room') : takePiece(files, { ...piece, by }, bytes, isHere);
  }
  async function takesPiece(who: Seer, { body }: Asked): Promise<Result<null>> {
    const end = body.indexOf(10);
    const head = handedIn({ body: body.subarray(0, Math.max(0, end)) });
    return head && isSum(head['sha256']) && isWhole(head['part']) ? takesIn(who, { sha256: head['sha256'], part: Number(head['part']) }, body.subarray(end + 1)) : refuse('bad-call');
  }
  /** A frame cannot say who asks, so the page asks for an address that opens this one file, once and soon. */
  async function ticketFor(who: Seer, handed: Handed | null): Promise<Result<{ ticket: string }>> {
    const sha256 = handed?.['sha256'];
    const bytes = isBeside(who, sha256) ? await partOf(files, sha256, 0, CLICKED_MOST) : null;
    if (bytes && bytes.length === CLICKED_MOST) return refuse('gone');
    if (bytes === null) return refuse('gone');
    for (const [name, { until }] of tickets) if (until <= now()) tickets.delete(name);
    const ticket = Array.from({ length: 24 }, () => ports.chance.below(36).toString(36)).join('');
    tickets.set(ticket, { bytes, until: later(now(), TICKET_MS) });
    return done({ ticket });
  }
  /** That this desk went back to a copy, beside what it says. */
  const back = () => saysBack(opened().questions.book.back);
  type Said = { ok: true; value: object } | (Refusal & Why);
  /** Everything that a computer can call. Nothing that it says is believed of a person: an answer comes from the page alone. */
  const CALLS: { [Do in Call['do']]?: (who: Seer, call: CallOf<Do>, once: Once) => Promise<Said> } = {
    async ask(who, call, once) {
      const { questions } = opened();
      const area = areaOf(who);
      if (!area) return refuse('not-yours');
      const lacks = await missing(who, call.question.files);
      if (lacks) return lacks;
      const full = await isFull();
      return numbered(who, await ask(questions, who, once, call, { desk: name, ...rowOf(area), runs: runner(), people: new Set(settled.filter((one) => one.areas.includes(area.name)).map((one) => one.name)), tells: false, now: now(), isAnswered, isFull: full }));
    },
    async change(who, call, once) { return await missing(who, call.question.files) ?? numbered(who, await change(opened().questions, who, once, call, { now: now(), isHeld: isUnseen, isFull: await isFull() })); },
    async withdraw(who, call, once) {
      const { questions } = opened();
      return quiet(await withdraw(questions, who, once, call, { now: now(), isHeld: isBarred, isCoordinator: isCoordinator(who, call.thread?.title) }));
    },
    async close(who, call, once) {
      const { questions, answers } = opened();
      const before = questionFor(who, questions.book, `${call.cites}`) && shortFor(who, answers.book, `${call.cites}`);
      const cited = before && { mark: before.mark, isCopied: before.went_back !== undefined, says: [before.choice, before.words].filter((one) => one !== null).join('\n') || null };
      return quiet(await close(questions, who, once, call, { now: now(), isHeld: isBarred, isCoordinator: isCoordinator(who, call.thread?.title), cited }));
    },
    async answers(who, { since, after }) {
      if (!hasRight(who, 'answers')) return refuse('not-yours');
      const { answers, talk } = opened();
      const isBehind = (moment: string, mark: string) => after === null || moment > after.at || (moment === after.at && mark > after.mark);
      const all: readonly { moment: string; heard: Heard }[] = [...heardOf(who, answers.book), ...lead ? wordsOf(who, talk.book, lead) : []]
        .filter(({ moment, heard }) => moment >= since && isBehind(moment, heard.mark)).toSorted((one, other) => one.moment < other.moment ? -1 : one.moment > other.moment ? 1 : one.heard.mark < other.heard.mark ? -1 : 1);
      const part = fitting(all, 100);
      const last = part.length < all.length ? part.at(-1) : undefined;
      return done({ answers: part.map(({ heard }) => heard), next: last ? { at: last.moment, mark: last.heard.mark } : null, ...back() });
    },
    async list(who, call) {
      const { answers } = opened();
      const all = listFor(who, undecided(who), call, (asked) => ({ put_off: laterFor(answers.book, asked.for ?? runner(), asked.item, now()), answered_back: wroteLast(answers.book, asked.item) }));
      const questions = fitting(all, 100);
      return done({ questions, more: questions.length < all.length });
    },
    async show(who, { item }) { const one = questionFor(who, opened().questions.book, `${item}`); const whole = one && wholeFor(who, one, answersTo(who, opened().answers.book, one.asked.item), opened().questions.book.back); return whole ? done(whole) : refuse('gone'); },
    async status(who) { return done({ at: now(), desk: name, area: who.area, computer: who.computer, open: true, waits: countFor(who, unanswered(who)), ...who.computer === behind.copies?.here ? pageStands() : {} }); },
    async find(who, call) { return done(foundFor(who, opened().questions.book.questions.values(), call, (item) => shortFor(who, opened().answers.book, item))); },
    async say(who, call, { on, id }) { return who.area === lead?.area && isCoordinator(who, call.thread.title) ? quiet(await tell(opened().talk, { id: `${on} ${id}`, text: call.text }, { now: now(), isFull: await isFull() })) : refuse('not-yours'); },
    async talk(who, { said }) { return isTheirPlace(who) ? quiet(await hear(opened().talk, said.map(({ text, ...one }) => ({ ...one, text: text ?? '' })), { now: now(), isFull: await isFull() })) : refuse('not-yours'); },
    async threads(who, { rows }) {
      const on = who.computer ?? '';
      if (apartName(who) === undefined || !memory.talks.has(on)) return refuse('gone');
      memory = listed(memory, on, rows, now());
      return done({});
    },
    async turns(who, { thread, turns, earlier }) {
      const [on, area] = [who.computer ?? '', apartName(who)];
      if (area === undefined || !memory.talks.has(on) || !isTheirThread(memory, opened().talk.book, on, thread, leading, area)) return refuse('gone');
      const came = await ends(opened().talk, turns, { on, thread, lead: leading?.on ?? null, now: now(), area });
      if (!came.ok) return came;
      memory = readIn(memory, keyOf(on, thread), { turns, earlier, at: now(), title: rowIn(memory, on, thread)?.title ?? memory.reads.get(keyOf(on, thread))?.title });
      return done({});
    },
    async words(who, { mark }) { const one = oneOf(who, opened().talk.book, lead, mark, apartName(who)); return one ? done(one) : refuse('gone'); },
    async alarm(who, call) { const came = await alarm(opened().talk, who, call, now()); return came.ok ? done({ calls: came.value.stood ? 'stood' : callsBy(who.area ?? '') }) : came; },
    async over(who, { name: what }) { return over(opened().talk, who, what, now()); },
    /** The desk keeps nothing of a copy that is on its way. */
    async copy(who) { return await copyFor(who, () => consistsOf(allOfIt, now())) ?? refuse('not-yours'); },
    async copied(who, { held, copied, where }) {
      if (!hasRight(who, 'copies')) return refuse('not-yours');
      if (held && copied === null) return { ...refuse('bad-call'), at: 'copied', why: 'missing' };
      const came = await ports.calls.put(COPIED, copiedBy(who.computer, { tried: now(), held, copied, where }));
      if (came !== 'written') return refuse(came === 'no room' ? 'no-room' : 'no-disk');
      lastCopy = copied;
      await looksAtCopy();
      return done({});
    },
    async reply(who, call, once) {
      if (!isOfTheTalk(call.mark) && call.files) return { ...refuse('bad-call'), at: 'files' };
      if (isOfTheTalk(call.mark) && call.settled) return { ...refuse('bad-call'), at: 'settled' };
      if (!isOfTheTalk(call.mark)) {
        const about = aboutOf(who, call.mark);
        if (!about) return refuse('gone');
        /** Saying that nothing is left to answer ends the question, so it takes the same right as taking it back. */
        if (call.settled && !mayEnd(about, once, call.thread ?? null, isCoordinator(who, call.thread?.title))) return refuse('not-yours');
        return quiet(await reply(opened().answers, once, call, now()));
      }
      /** A computer that has said that the page may not talk with it shows no later answer, and nobody is called for it. */
      if (apartName(who) === undefined || mute.has(who.computer ?? '')) return refuse('gone');
      const [on, more] = [who.computer ?? '', call.files ?? []];
      if (together(more) > FILES_MOST) return { ...refuse('bad-call'), at: 'files', why: 'long' };
      /** One whose first try arrived asks for no room and no file once more. */
      const lacks = opened().talk.book.replied.some(({ id }) => id === `${on} ${call.id}`) ? null : await missing(who, more);
      if (lacks) return lacks;
      const sent = more.map((one) => ({ ...one, says: null }));
      return quiet(await replied(opened().talk, { mark: theirMark(who, call.mark), words: call.words, files: sent, thread: call.thread, id: `${on} ${call.id}` }, { on, lead: leading, now: now(), isFull: await isFull(), isOpen: (thread) => rowIn(memory, on, thread)?.closed === false }));
    },
    async use(who, call, once) {
      const { questions, answers } = opened();
      const item = itemOf(call.mark) ?? '';
      const own = questionFor(who, questions.book, item);
      const one = own ?? agreedTo(who, item, call.agreed);
      return one ? quiet(await use(answers, once, call, { now: now(), area: own ? null : who.area, isFinal, print: one.ended === null || own && one.ended.cites !== null ? one.asked.print : null })) : refuse('gone');
    },
    async done(who, call, once) {
      const { questions, answers } = opened();
      const own = questionFor(who, questions.book, itemOf(call.mark) ?? '');
      return own || hasTaken(answers.book, call.mark, who.computer) ? quiet(await did(answers, once, call, { now: now(), isAsker: own?.on === who.computer })) : refuse('gone');
    },
    async look(who, { item, agreed }) { const one = agreedTo(who, `${item}`, agreed); const stands = one && standsFor(who, opened().answers.book, one); return stands ? done({ ...stands, ...back() }) : refuse('gone'); },
    async release(who, { mark }) { return !isOurs(who, mark) ? refuse('gone') : quiet(await carried(who, isOfTheTalk(mark) ? theirMark(who, mark) : mark, letGo(now(), who.computer))); },
    async letter(who, { mark, became, by, thread, doubt, on }) {
      /** `on` of the call is the computer to which a thread moved. Who writes is still the one that asks. */
      const said = { became, at: now(), on: became === 'moved' ? on ?? null : who.computer, by, thread, doubt };
      const asker = { on: who.computer, by };
      if (isOfTheTalk(mark)) return carriesWords(who, mark) ? quiet(await carried(who, theirMark(who, mark), said, asker)) : refuse('not-yours');
      if (became === 'taken-back') return refuse('bad-call');
      const asked = aboutOf(who, mark);
      if (!asked) return refuse('gone');
      if (asked.on !== who.computer) return refuse('not-yours');
      return quiet(await carried(who, mark, said, asker));
    },
    async round(who, { counts, doubt, working, talks }) {
      const { questions, answers } = opened();
      heard = heardFrom(heard, who.computer ?? '', { counts, doubt, working }, now());
      /** What could not be written now is tried when the computer comes again, and until then it gets no letter. */
      const isMine = ({ text: { item, print } }: Answer) => { const one = questionFor(who, questions.book, item); return one !== null && one.ended === null && one.on === who.computer && one.thread !== null && one.asked.print === print; };
      for (const work of [keepsBack, () => clearsUp(isMine)]) { const came = await work(); if (!came.ok) return came; }
      const asked = asksOfTalks(who, talks);
      return done({ at: now(), letters: fitting(lettersOf(who), LETTERS_MOST.at_a_time), keys: [], talk: lead && isTheirPlace(who) ? { title: lead.title, since: readUntil(opened().talk.book) } : null, ...back(), ...asked ? { talks: asked } : {} });
    },
  };
  /** What the desk asks of a computer that lets the page talk with its threads. */
  function asksOfTalks(who: Seer, talks: CallOf<'round'>['talks']) {
    const on = who.computer ?? '';
    const environment = apartName(who) === undefined ? null : talks?.environment ?? null;
    memory = listens(memory, on, environment);
    if (environment === null) mute.add(on); else mute.delete(on);
    if (environment === null) return null;
    for (const [key, one] of openTalks) if (clock.passed() - one.at >= MINUTE) openTalks.delete(key);
    const read = wanted(opened().talk.book, [...openTalks.values()].map(({ want }) => want), { on, lead: leading, now: now(), area: apartName(who)! }).map((thread) => ({ thread, turns: 20, after: null }));
    /** A computer sends its list only when it has changed, so one whose list this desk has not is told to stop first, and forgets the sum of what it sent. */
    const list = clock.passed() - Math.max(looked, listAsked) < MINUTE && (talks?.list === null || memory.lists.has(on)) ? 'open' as const : 'no' as const;
    return { list, read, next_ms: read.length > 0 ? SECOND : 5 * SECOND };
  }
  /** A consent of another area that this computer may carry out, when all that is about to go out is what was asked, to the letter. Otherwise it hears nothing, not even that there is such a question. */
  function agreedTo(who: Seer, item: string, agreed: string | null) {
    const one = consentFor(who, opened().questions.book, item);
    const asked = one && agreesTo(one.asked, 1);
    return asked !== null && agreed === sumOf(asked) ? one : null;
  }
  /** The letters that this computer has to carry, the oldest first. */
  function lettersOf(who: Seer) {
    const { people, questions, answers, talk } = opened();
    const words = wordLettersFor(who, talk.book, lead, ({ text }) => !isEnded(people.book, text.key), apartName(who));
    return [...words, ...lettersFor(who, answers.book, (item) => questionFor(who, questions.book, item), now()), ...closingsFor(who, questions.book.questions.values(), (mark) => markedFor(who, answers.book, mark), questions.book.back)].toSorted((one, other) => one.at.localeCompare(other.at));
  }
  /** What became of a letter to an asker. */
  function carried(who: Seer, mark: string, became: Became, asker: Pick<Became, 'on' | 'by'> = became) { if (isOfTheTalk(mark)) return carriedWords(opened().talk, mark, became, asker); const item = closedBy(mark); return item === null ? carriedAnswer(opened().answers, mark, became, asker) : carriedEnd(opened().questions, who, item, became); }
  const quiet = (came: Result<unknown> | (Refusal & Why)): Said => came.ok ? done({}) : came;
  /** Whether an answer to this wording is here, and whether it is one that its agent has not got yet. */
  const isAnswered = (asked: Question) => standingOf(opened().answers.book, asked) !== null;
  const isBarred = (asked: Question) => isInTheWay(opened().answers.book, asked);

  const isUnseen = (asked: Question) => isHeld(opened().answers.book, asked);
  /** As many as go into one reply. What is left comes with the next one. */
  function fitting<One>(all: readonly One[], most: number): readonly One[] {
    let room = LETTERS_MOST.bytes;
    const end = all.slice(0, most).findIndex((one, at) => { room -= new TextEncoder().encode(JSON.stringify(one)).length; return at > 0 && room < 0; });
    return all.slice(0, end < 0 ? most : end);
  }
  /** What the asker needs to work the print out by itself. */
  function madeOf(who: Seer, { item, print, since }: Gives) { const { area = '', project = '' } = questionFor(who, opened().questions.book, item)?.asked ?? {}; return { item: Number(item), print, desk: name, area, project, since }; }
  const numbered = (who: Seer, came: Awaited<ReturnType<typeof ask>>): Said => came.ok ? done(madeOf(who, came.value)) : came;
  /** Names what the computer has to bring first. */
  async function missing(who: Seer, files: readonly { sha256: string; bytes: number }[]): Promise<Said | null> {
    const lacks = await lacking(who, files);
    return lacks.length ? { ...refuse('no-file'), files: lacks } : null;
  }
  async function brings(who: Seer, { body }: Asked): Promise<Said> {
    const end = body.indexOf(10);
    const head = handedIn({ body: body.subarray(0, Math.max(0, end)) });
    const wrong = BRING(head);
    if (wrong || head === null) return { ...refuse('bad-call'), ...wrong };
    const { sha256, part } = head as Of<typeof BRING>;
    const came = await takesIn(who, { sha256, part }, body.subarray(end + 1));
    return came.ok ? done({}) : came;
  }
  /** Only what lies beside a question of its area or an answer to one; whatever else is here nobody hears of. */
  async function besideOne(who: Seer, handed: Handed | null): Promise<Uint8Array | null> {
    if (COPY_PIECE(handed) === null) return pieceOfAll(who, () => pieceNow(allOfIt, handed as unknown as Of<typeof COPY_PIECE>));
    if (PIECE_OF(handed) || handed === null) return null;
    const { sha256, from, bytes } = handed as Of<typeof PIECE_OF>;
    return isBesideOwn(who, sha256) ? partOf(files, sha256, from, bytes) : null;
  }
  async function hears(who: Seer, handed: Handed | null): Promise<Said> {
    const wrong = CALL(handed);
    if (wrong) return { ...refuse('bad-call'), ...wrong };
    const call = handed as unknown as Call;
    const does = Object.entries(CALLS).find(([one]) => one === call.do)?.[1] as ((who: Seer, call: Call, once: Once) => Promise<Said>) | undefined;
    return does ? does(who, call, { on: who.computer ?? '', id: 'id' in call ? call.id : '', sum: sumOf(JSON.stringify(call)) }) : refuse('bad-call');
  }

  return {
    /** Reads what stands on the disk, and goes on where the program ended. */
    async start(): Promise<void> {
      const [people, questions, answers, talk, calls] = await Promise.all([
        openBook(telling(ports.people), { empty: NO_PEOPLE, after: afterPeople, write: writePeople, read: readPeople }),
        openQuestions(telling(ports.questions)),
        openBook(telling(ports.answers), { empty: NO_ANSWERS, after: afterAnswers, write: writeAnswers, read: readAnswers }),
        openBook(telling(ports.talk), { empty: NO_TALK, after: afterTalk, write: writeTalk, read: readTalk }),
        behind.calls && openCalls({ store: ports.calls, push: behind.calls.push, clock, tells: behind.called }, behind.calls.says),
      ]);
      if (!people.ok || !questions.ok || !answers.ok) throw fault(`the desk does not start: ${[people, questions, answers].map((one) => one.ok ? 'whole' : one.refused).join(', ')}`);
      books = { people: people.value, questions: questions.value, answers: answers.value, talk: talk.ok ? talk.value : unreadable(), calls };
      /** The questions and the answers do not need it, so they open all the same. */
      if (!talk.ok) { isTalkLost = true; behind.noTalk(talk.refused); }
      /** A row that somebody wrote too low takes no question, and whoever runs the desk has to hear why. */
      for (const [at, area] of apart.entries()) if ([...named.values()].some((one) => one.area === area.name && nextFor(computerSeer(one), questions.value.book, area.first) === null)) behind.taken(at);
      const lies = await ports.calls.get(COPIED);
      lastCopy = typeof lies === 'string' ? null : readCopied(lies.text)?.copied ?? null;
      [begun, began, awake, looksLast] = [now(), clock.passed(), clock.passed(), clock.passed()];
      /** What an ended key signed stays back from the first moment on. */
      await keepsBack();
      await clearsUp(({ text: { item, print } }) => [...named.values()].some((computer) => { const one = questionFor(computerSeer(computer), opened().questions.book, item); return one !== null && one.ended === null && one.on === computer.name && one.thread !== null && one.asked.print === print; }));
      for (const one of opened().answers.book.answers) holds(one);
      await looksForRoom();
      if (!isTalkLost) outworn = worn();
      goesClearing(HOUR);
      goRound(0);
    },
    async look(asked: Asked) {
      const who = whoIs(asked);
      if (who.name === null) return nothingFor(who);
      const alone = clock.passed() - looked >= MINUTE;
      looked = clock.passed();
      const { place, about, talk: open, sent, ...has } = handedIn(asked) ?? {};
      const { on, thread } = (open ?? {}) as { on?: unknown; thread?: unknown };
      const want = who.runsThePage && isText(on) && isText(thread) ? { on: `${on}`, thread: `${thread}` } : null;
      const calledHere = placeOf(place);
      if (calledHere !== undefined) lookedAt.set(calledHere, looked);
      if (alone) goRound(0);
      await isFull();
      if (want) await opensTalk(who, want);
      return answeredTo(who, lookOf(who, { ...partsFor(who, place, about), ...talksFor(who, want), ...sent === true && { sent: sentFor(who, opened().answers.book, (sha256) => outworn.has(sha256)) } }), has);
    },
    async waiting(asked: Asked) {
      const who = whoIs(asked);
      if (who.name === null) return nothingFor(who);
      const call = handedIn(asked);
      return WAITING(call) ? notTaken(who, 'bad-call') : waitingSaid(who, ownParts(who).waiting.waits, pages[0], (call as Of<typeof WAITING>).known);
    },
    async answer(asked: Asked) {
      const who = whoIs(asked);
      if (who.name === null) return nothingFor(who);
      const call = handedIn(asked, Infinity);
      const came = !TAKE_BACK(call) ? await takesBackBeside(who, (call as Of<typeof TAKE_BACK>).take_back) : ANSWER(call) ? { why: 'bad-call' as const } : await answersBeside(who, call as Of<typeof ANSWER>);
      return 'why' in came ? notTaken(who, came.why) : takenSaid(who, came.until);
    },
    async agents(asked: Asked) {
      const who = whoIs(asked);
      if (who.name === null) return nothingFor(who);
      const call = handedIn(asked);
      if (AGENTS(call)) return notTaken(who, 'bad-call');
      if ((call as Of<typeof AGENTS>).find) return notTaken(who, 'no-search');
      if (who.runsThePage) listAsked = clock.passed();
      return listedFor(who, opened().talk.book, aroundFor(who));
    },
    async handIn(asked: Asked) {
      const who = whoIs(asked);
      return who.name === null ? nothingFor(who) : repliedTo(who, await does(who, handedIn(asked, Infinity)));
    },
    async piece(asked: Asked) { const who = whoIs(asked); return bytesFor(who, await pieceFor(who, handedIn(asked))); },
    async bring(asked: Asked) { const who = whoIs(asked); return who.name === null ? nothingFor(who) : repliedTo(who, await takesPiece(who, asked)); },
    async ticket(asked: Asked) { const who = whoIs(asked); return who.name === null ? nothingFor(who) : repliedTo(who, await ticketFor(who, handedIn(asked))); },
    /** How the computers stand, after what this person asked of them. */
    async machines(asked: Asked) {
      const who = whoIs(asked);
      if (!who.runsThePage || machines?.isThere !== true) return nothingFor(who);
      const said = handedIn(asked);
      const what = said?.['do'];
      const act = said && Object.entries(ASKS_OF_THEM).find(([one]) => one === what)?.[1](said) || null;
      if (what === 'seen') machines.seen();
      const asks = ofSettings(what, said);
      const settled = asks && await asks;
      /** Something may stand differently on the cards now. */
      if (settled && what === 'set') await machines.again();
      await (act ? machines.order(act) : machines.look());
      if (!machines.isThere) return nothingFor(who);
      return computersFor(who, machines.now(), now(), clock.zone(), settled);
    },
    /** Whether the page, a file of it or one of its doors is shown to this call. It is asked at the head, before anything is read. */
    opens(call: PageCall) {
      const why = opens(wall, call);
      lapses();
      if (why === 'no-address') unaddressed = clock.passed();
      if (why === 'no-list' || why === 'no-address') tells(why);
      else if (shut === 'no-address' && deviceOf(call.forwarded) !== null) tells(null);
      return opensFor(person(), wall, call);
    },
    async computer(asked: Asked) { const who = whichComputer(named, asked, now()); if (who.computer !== null) calledFrom(who.computer, asked.forwarded); if (who.computer !== null) (asked.does === 'reopens' ? opensClosed.add(who.computer) : opensClosed.delete(who.computer)); const said = who.computer === null ? null : standingSaid(asked.thread); if (who.computer !== null && said) standings.set(keyOf(who.computer, said.thread), said.standing); return who.computer === null ? nothingFor(who) : toldTo(who, await hears(who, handedIn(asked, CALL_MOST))); },
    async computerBrings(asked: Asked) { const who = whichComputer(named, asked, now()); if (who.computer !== null) calledFrom(who.computer, asked.forwarded); return who.computer === null ? nothingFor(who) : toldTo(who, await brings(who, asked)); },
    async computerPiece(asked: Asked) { const who = whichComputer(named, asked, now()); if (who.computer !== null) calledFrom(who.computer, asked.forwarded); return bytesFor(who, who.computer === null ? null : await besideOne(who, handedIn(asked))); },
    /** Whoever holds the ticket was asked who they are when they got it. */
    async clicked(ticket: string) { const one = tickets.get(ticket); tickets.delete(ticket); return bytesFor(stranger(), one && one.until > now() ? one.bytes : null); },
    /** Whether a key of this name is that of a computer here. Nothing says yet that a request comes from it. */
    knows: (device: string) => isKnown(askerOf(named, device)),
    /** Whether it is up, with its hour, by which a computer signs whose clock is wrong. */
    async health() { return placeFor(stranger(), { at: now() }); },
  };
}
export type Desk = ReturnType<typeof desk>;
