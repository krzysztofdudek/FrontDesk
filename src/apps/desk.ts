import { afterAnswers, answerIn, bringBack, carriedAnswer, clears, did, endedBy, hasTaken, everyAnswer, filesWaitingFor, give, IN_HAND_MS, isDecided, isHeld, isHere, isInTheWay, keepBack, KEPT_MS, laterFor, NO_ANSWERS, open, putOff, readAnswers, reply, send, standingOf, takeBack, use, wornOut, writeAnswers, wroteLast, type Answer, type Answers } from '../answers/offers.ts';
import { answersTo, heardOf, lettersFor, markedFor, shortFor, standsFor } from '../answers/views/carried.ts';
import { answersFor, ownFor } from '../answers/views/log.ts';
import { filled, isDevice, isNight, isZone, openCalls, type Calls, type Outcome, type Push, type Sentences } from '../calls/offers.ts';
import { reasonsFor } from '../calls/views/reasons.ts';
import { switchFor } from '../calls/views/switch.ts';
import { awaited, countsOn, heardFrom, saysOf, silentSince, unheardOf, watchComputers, worksSince, type Act, type EngineRoom } from '../computers/offers.ts';
import { computersFor } from '../computers/views/computers.ts';
import { doubtFor } from '../computers/views/heard.ts';
import { addSecond, askerOf, COPIED, copiedBy, deskSeer, afterPeople, comeIn, compare, confirmedBy, deviceOf, digitsIn, endKey, enter, everyKey, expect, firstKey, hasRight, isBarred, holderOf, isComputer, isCounting, isFromDevice, isEnd, isNewKey, isProof, isOfArea, isVouched, itWasMe, join, keyIn, letIn, maySee, misfitIn, NO_PEOPLE, noSecond, offerSecond, printDigits, read, readBy, readCopied, readPeople, RIGHTS, stranger, tellDesk, notMine, whichComputer, whoAsks, writePeople, type Asked, type Comes, type Misfit, type People, type Right, type Seer } from '../people/offers.ts';
import { cameWith, firstKeyFor } from '../people/views/first-key.ts';
import { keysFor } from '../people/views/keys.ts';
import { listedFor } from '../people/views/lists.ts';
import { misfitFor } from '../people/views/misfit.ts';
import { answeredTo, awaitedAs, bytesFor, doorFor, isKnown, joinedAs, lookOf, nothingFor, placeFor, repliedTo } from '../people/views/look.ts';
import { consistsOf, copyStands, pieceNow, type WholeDesk } from '../copies/offers.ts';
import { copyFor, pieceOfAll } from '../copies/views/given.ts';
import { isDifferent } from '../print/offers.ts';
import { ask, BRING, CALL, CALL_MOST, carriedEnd, change, close, closedBy, consentFor, COPY_PIECE, itemOf, openFor, openQuestions, needsFinger, PIECE_OF, questionFor, withdraw, type Asked as Question, type Call, type CallOf, type Gives, type Heard, type Questions } from '../questions/offers.ts';
import { closingsFor, countFor, foundFor, listFor, toldTo, wholeFor, type Why } from '../questions/views/told.ts';
import { waitingFor } from '../questions/views/waiting.ts';
import { agreesTo } from '../shared/both/signed.js';
import { wallOf } from '../shared/both/hours.js';
import { clearOut, FILES_MOST, hasFile, isSum, partOf, PIECE, ROOM, roomIn, settles, takePiece, takesWords, together, wordFor, type Room } from '../shared/acts/files.ts';
import { openBook } from '../shared/acts/open-book.ts';
import type { Of } from '../shared/domain/closed.ts';
import { fault } from '../shared/domain/fault.ts';
import { isText, isWhole } from '../shared/domain/fits.ts';
import { letGo, type Became } from '../shared/domain/letter.ts';
import { between, DAY, HOUR, later, MINUTE, SECOND } from '../shared/domain/moment.ts';
import type { Once } from '../shared/domain/once.ts';
import { done, refuse, type Refusal, type Result } from '../shared/domain/result.ts';
import { sumOf } from '../shared/domain/sum.ts';
import { saysOf as saysBack } from '../shared/domain/went-back.ts';
import type { Chance } from '../shared/ports/chance.ts';
import type { Clock } from '../shared/ports/clock.ts';
import type { FileStore } from '../shared/ports/file-store.ts';
import type { Journal, Written } from '../shared/ports/journal.ts';
import { afterTalk, alarm, arrivedAt, carriedWords, filesUnheard, hear, NO_TALK, over, readTalk, readUntil, say, tell, unreadable, writeTalk, type Talk } from '../talk/offers.ts';
import { alarmsFor } from '../talk/views/alarms.ts';
import { isWhereTheyTalk, oneOf, wordLettersFor, wordsOf } from '../talk/views/heard.ts';
import { talkFor } from '../talk/views/talk.ts';

export { isBarred, tellDesk, type Asked };
export type Ports = { clock: Clock; chance: Chance; people: Journal; questions: Journal; answers: Journal; talk: Journal; files: FileStore; /** The folder of the desk, with `calls.json`, `desk.json` and `copied.json`, in which the journals lie too. */ calls: FileStore };
/** What stands behind the desk. */
export type Behind = { /** What wakes the devices, with the public half of the key by which they know this desk. Without it nobody is called, and the page has no switch for it. */ calls: { push: Push; key: string; says: Sentences } | null; /** The queue for heavy jobs, which knows how the computers stand. Without it the page has no room for them. */ engineRoom?: EngineRoom | null; /** What the desk says of its own copy, and the name of the computer on which it runs. Without it nobody hears on the page that the copy is too old. */ copies?: { says: Readonly<Record<'name' | 'copyOld' | 'copyNone' | 'itsComputer', string>>; here: string | null } | null; /** Hears of a failure that no form of an answer foresees. */ failed(error: unknown): void; /** Hears at the start why nobody can read the talk. */ noTalk?(why: string): void; /** Hears how it stands with the disk, once at each change. */ room?(is: Room): void; /** Hears what came of calling a device, and not which device. */ called(is: Outcome): void };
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
  /** The name to which every key belongs. It never changes. */
  site: string;
  /** The whole addresses of the pages on which a key may sign, that of this page first. */
  pages: readonly [string, ...string[]];
  /** Whoever may look here, with the keys that they bring. Without it those stay who are here. */
  people?: readonly Comes[] | undefined;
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
/** So much goes to a computer in one reply. */
const LETTERS_MOST = { at_a_time: 20, bytes: 8_000_000 };

/** Whatever stands behind the desk may fail in a way of its own. Then nobody knows what became of the call, `failed` hears why, and nothing else stands still for it. */
function heldApart({ calls, copies = null, engineRoom = null, failed, room = () => {}, noTalk = () => {}, called }: Behind) {
  const nobodyKnows = (error: unknown): 'could not ask' => { failed(error); return 'could not ask'; };
  const orNobodyKnows = <Asks extends unknown[], Says>(does: (...asks: Asks) => Promise<Says>) => (...asks: Asks): Promise<Says | 'could not ask'> => (async () => does(...asks))().catch(nobodyKnows);
  return {
    calls: calls && { ...calls, push: { send: orNobodyKnows((device, call) => calls.push.send(device, call)) } satisfies Push }, copies, room, noTalk, called,
    engineRoom: engineRoom && { ask: orNobodyKnows(() => engineRoom.ask()), act: orNobodyKnows((act: Act) => engineRoom.act(act)) } satisfies EngineRoom,
  };
}

/** Whether a computer may print the digits for a first key. Then a desk that nobody can open is of use. */
const printsDigits = (rights: Settings['rights']) => (rights?.['first-keys'] ?? []).length > 0;
/** What does not fit about these settings, or null. It only reads, so whoever starts it can say so before anything is written. */
export async function misfit(journal: Journal, { people = [], rights, site, pages }: Pick<Settings, 'people' | 'rights' | 'site' | 'pages'>): Promise<Misfit | null> {
  const came = await openBook(journal, { empty: NO_PEOPLE, after: afterPeople, write: writePeople, read: readPeople });
  return misfitFor(stranger(), came.ok ? misfitIn(came.value.book, people, { site, pages }, printsDigits(rights)) : null);
}

export function desk(ports: Ports, whole: Behind, { name, areas: apart, computers, rights, confirms = [], site, pages, words, ownFiles = FILES_MOST, people: settled }: Settings) {
  const { clock } = ports;
  const behind = heldApart(whole);
  const now = () => clock.now();
  /** What each computer said when it last came, or since when it is awaited. */
  let heard = awaited(computers.map((one) => one.name), now());
  const machines = behind.engineRoom && watchComputers({ engineRoom: behind.engineRoom, clock });
  /** The talk on the page belongs to the first area. */
  const lead = apart[0]?.coordinator ? { area: apart[0].name, ...apart[0].coordinator } : null;
  /** Its file is damaged, so there is none until somebody has mended that and started the desk anew. */
  let isTalkLost = false;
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
  const isOurs = (who: Seer, mark: string) => isOfTheTalk(mark) ? isTheirPlace(who) : aboutOf(who, mark) !== null;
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
  const says = () => saysOf(heard, [...new Set(everyKey(opened().people.book).map(({ entry }) => entry.id))]);
  /** A computer that has nothing to do with a person hears of none of their keys, so it lacks none. */
  const saysTo = (who: Seer) => says().filter(({ on, why, spoken }) => !spoken || why !== 'unknown-key' || [...named.values()].some((one) => one.name === on && who.areas.some((area) => one.area === area || one.confirms.includes(area))));
  /** The questions that agents have asked on a computer. */
  const asksOn = (computer: string) => [...opened().questions.book.questions.values()].filter(({ on }) => on === computer).map(({ asked }) => asked);
  /** The questions that wait for somebody: nobody took them back, and nobody has answered them as they read now. */
  const unanswered = (who: Seer) => openFor(who, opened().questions.book).filter(({ asked }) => endedBy(opened().answers.book, asked) === null);
  /** Those that nobody has decided, also when somebody wrote and chose nothing. */
  const undecided = (who: Seer) => openFor(who, opened().questions.book).filter(({ asked }) => !isDecided(opened().answers.book, asked));
  const runner = () => [...opened().people.book.people.values()].find(({ runsThePage }) => runsThePage)?.name ?? '';
  /** A question as it reads now, or null when nobody asks it any more or it is not there for whoever wants it. */
  const asksNow = (who: Seer, item: unknown): Question | null => { const one = isText(item) ? questionFor(who, opened().questions.book, `${item}`) : null; return one?.ended === null ? one.asked : null; };
  /** The same, and one that the coordinator closed with an earlier answer: its person may still say something else. */
  const takesAnswer = (who: Seer, item: unknown): Question | null => { const one = isText(item) ? questionFor(who, opened().questions.book, `${item}`) : null; return one && (one.ended === null || one.ended.cites !== null) ? one.asked : null; };

  /** What could not be written now is tried again. */
  const again = (came: Result<null>, work: () => Promise<void>) => { if (!came.ok) clock.after(LOOKED_AT, work); };
  /** Its ten seconds are over. */
  async function goesOut(one: Answer): Promise<void> {
    const { person, text: { key } } = one;
    again(await send(opened().answers, one, { now: now(), counts: isCounting(opened().people.book, person, key) }), () => goesOut(one));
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
      if (one.way.state !== 'sent' || !isHere(one.way) || isCounting(people.book, one.person, one.text.key)) continue;
      const came = await keepBack(answers, one, now());
      if (!came.ok) return came;
    }
    return done(null);
  }
  /** A key that no computer counts any more leaves the page. */
  async function endsKeys(): Promise<Result<null>> {
    const { people } = opened();
    const gone = people.book.keys.flatMap((key) => { const confirmed = confirmedBy(key, says()); return confirmed ? [{ kind: 'gone', at: now(), key: key.entry.id, confirmed } as const] : []; });
    return gone.length ? people.add(...gone) : done(null);
  }

  /** Everybody for whom something new waits is called, on each device that wants it. */
  const callAll = () => inTurn('the calls', async () => {
    await opened().calls?.round({ reasonsOf, unheard: unheardOf(heard).length ? ['the page'] : [], lookedAt: (id) => lookedAt.get(id) ?? -Infinity });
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
    return { waiting: { ...waitingFor(who, questions.book, ownFor(who, answers.book, at), at), doubt: doubtFor(who, heard) }, mine: answersFor(who, answers.book, askedOn, (news) => people.book.read.has(readBy(who.name ?? '', news)), (sha256) => outworn.has(sha256), (on, key) => countsOn(heard, on, key), at) };
  }
  /** Why a device can be called, or null when its key counts no more. */
  function reasonsOf(id: string, zone: string) {
    const who = holderOf(opened().people.book, id);
    if (who.name === null || behind.calls === null) return null;
    const { waiting, mine } = ownParts(who);
    return reasonsFor(who, { ...waiting, log: mine.log, differs: waiting.doubt && isDifferent(waiting.doubt) ? waiting.doubt : null, alarms: alarmsOf(who) }, behind.calls.says, zone);
  }
  const alarmsOf = (who: Seer) => alarmsFor(who, opened().talk.book, (news) => opened().people.book.read.get(readBy(who.name ?? '', news)) ?? null);
  /** What comes of an alarm on the devices of whoever runs the page, each by its own hour. */
  function callsBy(area: string, night: boolean): 'now' | 'at-7' | 'nobody' {
    const { people, calls } = opened();
    const theirs = (calls?.book ?? []).filter(({ id, refused }) => !refused && holderOf(people.book, id).runsThePage && holderOf(people.book, id).areas.includes(area));
    return theirs.length === 0 ? 'nobody' : night || theirs.some(({ zone }) => !isNight(now(), zone)) ? 'now' : 'at-7';
  }
  /** The files of this person that wait here, for an agent or for the coordinator. */
  const filesFrom = (who: Seer) => { const person = who.name ?? ''; return [...filesWaitingFor(opened().answers.book, person), ...filesUnheard(opened().talk.book, person)]; };
  const takesFiles = (who: Seer) => (more: readonly { sha256: string; bytes: number }[]) => more.length === 0 || together([...filesFrom(who), ...more]) <= ownFiles;
  const partsFor = (who: Seer) => ({ ...shownTo(who), full: !takesWords(room), files: { left: Math.max(0, ownFiles - together(filesFrom(who))), short: room !== 'enough' } });
  function shownTo(who: Seer) {
    const { people, answers, talk, calls } = opened();
    const at = now();
    const { waiting, mine } = ownParts(who);
    return {
      ...waiting, at, address: new URL(pages[0]).host, runs: runner(),
      calls: calls && behind.calls && switchFor(who, calls.book, behind.calls.key), ended: [...waiting.ended, ...mine.ended], log: [...mine.log, ...talkFor(who, talk.book, { place: lead && { on: lead.on, silent: silentSince(heard, lead.on, at) }, works: lead && worksSince(heard, lead.on, at), now: at })], isLed: lead !== null, noTalk: isTalkLost ? name : null, news: mine.news, alarms: alarmsOf(who).map(({ news: _, night: __, ...one }) => one), computers: who.runsThePage && machines?.isThere === true, keys: keysFor(who, people.book, saysTo(who), asksOn, at),
    };
  }

  const newsFor = (who: Seer) => [...ownParts(who).mine.news, ...keysFor(who, opened().people.book, saysTo(who), asksOn, now()).news].map(({ id }) => id);

  /** What they have read when they open this row. An alarm that is over since they last looked is something new. */
  const newsBy = (who: Seer, id: string): string | null => alarmsOf(who).find((one) => one.id === id)?.news ?? (newsFor(who).includes(id) ? id : null);

  /** What a person can do with one thing that they name. */
  const NAMED: Record<string, (who: Seer, id: string) => Promise<Result<null>>> = {
    'take-back': (who, id) => takeBack(opened().answers, who, id, now()),
    opened: async (who, id) => {
      if (answerIn(opened().answers.book, who.name ?? '', id)) return open(opened().answers, who, id, now());
      const news = newsBy(who, id);
      return news === null ? refuse('unknown-news') : read(opened().people, who, news, now());
    },
    'not-mine': (who, id) => notMine(opened().people, who, id, now()),
    'was-me': (who, id) => itWasMe(opened().people, who, id, now()),
  };
  const DOES: Record<string, (who: Seer, handed: Handed) => Promise<Result<null>>> = {
    async answer(who, handed) {
      const { answers, people } = opened();
      const { question } = handed as { question?: { item?: unknown } };
      const came = await give(answers, who, handed, { people: people.book, question: takesAnswer(who, question?.item), now: now(), hasFiles: hasFiles(who), most: words, isFull: await isFull(), takesFiles: takesFiles(who) });
      const one = came.ok ? answerIn(answers.book, who.name ?? '', `${handed['id']}`) : null;
      if (one) holds(one);
      return one ? offerSecond(people, who, now()) : came;
    },
    async 'put-off'(who, { item, until }) { return isText(item) && isText(until) ? putOff(opened().answers, who, asksNow(who, item), `${until}`, { now: now(), tells: questionFor(who, opened().questions.book, `${item}`)?.thread != null }) : refuse('bad-call'); },
    async 'bring-back'(who, { item }) { const one = asksNow(who, item); return one ? bringBack(opened().answers, who, one.item, now()) : refuse('bad-call'); },
    async say(who, { id, proof }) {
      if (!isText(id) || !isProof(proof)) return refuse('bad-call');
      return say(opened().talk, who, { id: `${id}`, proof }, { people: opened().people.book, isLed: lead !== null, now: now(), hasFiles: hasFiles(who), isFull: await isFull(), takesFiles: takesFiles(who) });
    },
    async compare(who, { digits }) { return isText(digits) ? compare(opened().people, who, `${digits}`, now()) : refuse('bad-call'); },
    async 'let-in'(who, { id, vouched }) { return isText(id) && isVouched(vouched) ? keysMoved(await letIn(opened().people, who, { id: `${id}`, vouched }, now())) : refuse('bad-call'); },
    async vouch(who, { vouched, ...made }) { return isVouched(vouched) && isNewKey(made) ? keysMoved(await addSecond(opened().people, who, { ...made, vouched }, { site, pages }, now())) : refuse('bad-call'); },
    async 'end-key'(who, { end }) { return isEnd(end) ? keysMoved(await endKey(opened().people, who, end, now())) : refuse('bad-call'); },
    async 'call-me'(who, { device, zone }) {
      const [{ calls }, id] = [opened(), who.device?.id];
      if (!calls || id === undefined || !isDevice(device) || !isZone(zone)) return refuse('bad-call');
      return calls.add({ id, to: { endpoint: device.endpoint, keys: { p256dh: device.keys.p256dh, auth: device.keys.auth } }, zone, reasons: reasonsOf(id, zone)?.reasons ?? [] });
    },
    async 'do-not-call'(who) { const [{ calls }, id] = [opened(), who.device?.id]; return calls && id !== undefined ? calls.remove(id) : refuse('bad-call'); },
    'no-second-key': (who) => noSecond(opened().people, who, now()),
    'wait-for-device': (who) => expect(opened().people, who, now(), true),
    'stop-waiting': (who) => expect(opened().people, who, now(), false),
  };
  /** What an ended key signed may leave no more. The computers hear of the change when they next come. */
  async function keysMoved(came: Result<null>): Promise<Result<null>> { if (came.ok) await keepsBack(); return came; }

  /** What came is a text of JSON that holds one object, or nothing that anybody could use. One that is nested deeper than this program can follow is a `RangeError`. A letter that is only half of one can be neither signed nor written down. */
  const broken = (): never => { throw new SyntaxError('half a letter'); };
  function handedIn({ body }: Pick<Asked, 'body'>, most = SAID_MOST): Handed | null {
    if (body.length > most) return null;
    let one: unknown;
    try { one = JSON.parse(new TextDecoder().decode(body), (name, value) => name.isWellFormed() && (typeof value !== 'string' || value.isWellFormed()) ? value : broken()); } catch (error) { if (error instanceof SyntaxError || error instanceof RangeError) return null; throw error; }
    return typeof one === 'object' && one !== null && !Array.isArray(one) ? one as Handed : null;
  }
  const whoIs = (asked: Asked) => whoAsks(opened().people.book, asked, now());
  async function does(who: Seer, handed: Handed | null): Promise<Result<null>> {
    const [what, id] = [handed?.['do'], handed?.['id']];
    if (isText(id) && `${id}`.length > NAME_MOST) return refuse('bad-call');
    const work = Object.entries(DOES).find(([name]) => name === what)?.[1];
    if (handed && work) return work(who, handed);
    const named = Object.entries(NAMED).find(([name]) => name === what)?.[1];
    return named && isText(id) ? named(who, `${id}`) : refuse('bad-call');
  }

  /** What a person can ask of the computers. Whatever else came only looks. */
  const ASKS_OF_THEM: Record<string, (group: unknown) => Act | null> = {
    pause: (group) => isText(group) ? { do: 'pause', group: `${group}` } : null, resume: (group) => isText(group) ? { do: 'resume', group: `${group}` } : null,
    'rent-on': () => ({ do: 'rent-on' }), 'rent-off': () => ({ do: 'rent-off' }),
  };

  /** Whether this file lies beside a question that this person may see. */
  function isBeside(who: Seer, sha256: unknown): sha256 is string {
    if (!isSum(sha256)) return false;
    const own = opened().answers.book.answers.filter(({ person }) => person === who.name).map(({ question }) => question);
    return [...openFor(who, opened().questions.book).map(({ asked }) => asked), ...own.filter((one) => maySee(who, one))].some((one) => one.shown.files.some((file) => file.sha256 === sha256));
  }
  /** Whether this person has sent this file. */
  function isFrom(who: Seer, sha256: string): boolean {
    const { answers, talk } = opened();
    return [...everyAnswer(answers.book), ...talk.book.words].some(({ person, text }) => person === who.name && text.files.some((file) => file.sha256 === sha256));
  }
  async function pieceFor(who: Seer, handed: Handed | null): Promise<Uint8Array | null> {
    const { sha256, from, bytes } = handed ?? {};
    if (!isBeside(who, sha256) || !isWhole(from) || !isWhole(bytes) || Number(from) < 0 || Number(bytes) < 1 || Number(bytes) > PIECE) return null;
    return partOf(files, sha256, Number(from), Number(bytes));
  }
  /** The files that nobody needs any more now. */
  const worn = () => { const { answers, questions, talk } = opened(); return wornOut({ answers: answers.book, questions: questions.book }, talk.book.words.map(({ at, text }) => ({ at, files: text.files })), later(now(), -KEPT_MS)); };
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
    const own = [...everyAnswer(answers.book), ...talk.book.words].map(({ text }) => text.files);
    const asked = [...everyAnswer(answers.book).map(({ question }) => question), ...[...questions.book.questions.values()].map((one) => one.asked)].map(({ shown }) => shown.files);
    return [...own, ...asked].some((files) => files.some((file) => file.sha256 === sha256));
  }
  function isBesideOwn(who: Seer, sha256: string): boolean {
    const { answers, questions, talk } = opened();
    const own = [...[...questions.book.questions.values()].map((one) => one.asked), ...everyAnswer(answers.book).map(({ question }) => question)].filter(({ area }) => isOfArea(who, area)).map(({ shown }) => shown.files);
    const beside = everyAnswer(answers.book).filter(({ question }) => isOfArea(who, question.area)).map(({ text }) => text.files);
    const said = isTheirPlace(who) ? talk.book.words.map(({ text }) => text.files) : [];
    return [...own, ...beside, ...said].some((files) => files.some((file) => file.sha256 === sha256));
  }
  const allOfIt: WholeDesk = {
    folder: ports.calls, files,
    named() {
      const { answers, questions, talk } = opened();
      const all = everyAnswer(answers.book);
      return [...talk.book.words.map(({ text }) => text), ...all.map(({ text }) => text), ...[...questions.book.questions.values()].map(({ asked }) => asked.shown), ...all.map(({ question }) => question.shown)].flatMap((one) => one.files);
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
      const { people, questions } = opened();
      const area = areaOf(who);
      if (!area) return refuse('not-yours');
      const lacks = await missing(who, call.question.files);
      if (lacks) return lacks;
      const full = await isFull();
      return numbered(who, await ask(questions, who, once, call, { desk: name, ...rowOf(area), runs: runner(), people: new Set([...people.book.people.values()].filter((one) => one.areas.includes(area.name)).map((one) => one.name)), tells: false, now: now(), isAnswered, isFull: full }));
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
    async status(who) { return done({ at: now(), desk: name, area: who.area, computer: who.computer, open: true, waits: countFor(who, unanswered(who)) }); },
    async find(who, call) { return done(foundFor(who, opened().questions.book.questions.values(), call, (item) => shortFor(who, opened().answers.book, item))); },
    async say(who, call, { on, id }) { return who.area === lead?.area && isCoordinator(who, call.thread.title) ? quiet(await tell(opened().talk, { id: `${on} ${id}`, text: call.text }, { now: now(), isFull: await isFull() })) : refuse('not-yours'); },
    async talk(who, { said }) { return isTheirPlace(who) ? quiet(await hear(opened().talk, said.map(({ text, ...one }) => ({ ...one, text: text ?? '' })), { now: now(), isFull: await isFull() })) : refuse('not-yours'); },
    async words(who, { mark }) { const one = lead && oneOf(who, opened().talk.book, lead, mark); return one ? done(one) : refuse('gone'); },
    async alarm(who, call) { const came = await alarm(opened().talk, who, call, now()); return came.ok ? done({ calls: came.value.stood ? 'stood' : callsBy(who.area ?? '', call.night) }) : came; },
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
    async 'first-key'(who, { digits, again }, once) {
      if (!hasRight(who, 'first-keys')) return refuse('not-yours');
      const { people, answers } = opened();
      const person = runner();
      const came = await keysMoved(await printDigits(people, once, { person, sum: digits, again }, now()));
      const said = came.ok ? firstKeyFor(who, people.book, once, { person, address: pages[0], answered: (key) => everyAnswer(answers.book).filter(({ text }) => text.key === key).length }) : null;
      return !came.ok ? came : said ? done(said) : refuse('not-yours');
    },
    async reply(who, call, once) { return !isOurs(who, call.mark) ? refuse('gone') : quiet(await reply(opened().answers, once, call, now())); },
    async use(who, call, once) {
      const { questions, answers } = opened();
      const item = itemOf(call.mark) ?? '';
      const own = questionFor(who, questions.book, item);
      const one = own ?? agreedTo(who, item, call.agreed);
      return one ? quiet(await use(answers, once, call, { now: now(), area: own ? null : who.area, needsFinger, print: one.ended === null || own && one.ended.cites !== null ? one.asked.print : null })) : refuse('gone');
    },
    async done(who, call, once) {
      const { questions, answers } = opened();
      const own = questionFor(who, questions.book, itemOf(call.mark) ?? '');
      return own || hasTaken(answers.book, call.mark, who.computer) ? quiet(await did(answers, once, call, { now: now(), isAsker: own?.on === who.computer })) : refuse('gone');
    },
    async look(who, { item, agreed }) { const one = agreedTo(who, `${item}`, agreed); const stands = one && standsFor(who, opened().answers.book, one); return stands ? done({ ...stands, ...back() }) : refuse('gone'); },
    async release(who, { mark }) { return !isOurs(who, mark) ? refuse('gone') : quiet(await carried(who, mark, letGo(now(), who.computer))); },
    async letter(who, { mark, became, by, thread, doubt }) {
      if (isOfTheTalk(mark)) return isTheirPlace(who) ? quiet(await carried(who, mark, { became, at: now(), on: who.computer, by, thread, doubt })) : refuse('not-yours');
      const asked = aboutOf(who, mark);
      if (!asked) return refuse('gone');
      if (asked.on !== who.computer) return refuse('not-yours');
      return quiet(await carried(who, mark, { became, at: now(), on: who.computer, by, thread, doubt }));
    },
    async round(who, { counts, doubt, working }) {
      const { people, questions, answers } = opened();
      heard = heardFrom(heard, who.computer ?? '', { counts, doubt, working }, now());
      /** What could not be written now is tried when the computer comes again, and until then it gets no letter. */
      const isMine = ({ text: { item, print } }: Answer) => { const one = questionFor(who, questions.book, item); return one !== null && one.ended === null && one.on === who.computer && one.thread !== null && one.asked.print === print; };
      const clearsUp = async (): Promise<Result<null>> => doubt === null ? clears(answers, isMine, now()) : done(null);
      for (const work of [keepsBack, endsKeys, clearsUp]) { const came = await work(); if (!came.ok) return came; }
      return done({ at: now(), letters: fitting(lettersOf(who), LETTERS_MOST.at_a_time), keys: listedFor(who, people.book, new Set(counts.filter(({ why }) => why === null).map(({ key }) => key))), talk: lead && isTheirPlace(who) ? { title: lead.title, since: readUntil(opened().talk.book) } : null, ...back() });
    },
  };
  /** A consent of another area that this computer may carry out, when all that is about to go out is what was asked, to the letter. Otherwise it hears nothing, not even that there is such a question. */
  function agreedTo(who: Seer, item: string, agreed: string | null) {
    const one = consentFor(who, opened().questions.book, item);
    const asked = one && agreesTo(one.asked, 1);
    return asked !== null && agreed === sumOf(asked) ? one : null;
  }
  /** The letters that this computer has to carry, the oldest first. */
  function lettersOf(who: Seer) {
    const { people, questions, answers, talk } = opened();
    const words = lead ? wordLettersFor(who, talk.book, lead, ({ person, text }) => isCounting(people.book, person, text.key)) : [];
    return [...words, ...lettersFor(who, answers.book, (item) => questionFor(who, questions.book, item), now()), ...closingsFor(who, questions.book.questions.values(), (mark) => markedFor(who, answers.book, mark), questions.book.back)].toSorted((one, other) => one.at.localeCompare(other.at));
  }
  /** What became of a letter to an asker. */
  function carried(who: Seer, mark: string, became: Became) { if (isOfTheTalk(mark)) return carriedWords(opened().talk, mark, became); const item = closedBy(mark); return item === null ? carriedAnswer(opened().answers, mark, became) : carriedEnd(opened().questions, who, item, became); }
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
      const came = settled && await comeIn(people.value, settled, { site, pages }, printsDigits(rights), now());
      if (came && !came.ok) throw fault(`the desk does not start: ${came.refused}`);
      books = { people: people.value, questions: questions.value, answers: answers.value, talk: talk.ok ? talk.value : unreadable(), calls };
      /** The questions and the answers do not need it, so they open all the same. */
      if (!talk.ok) { isTalkLost = true; behind.noTalk(talk.refused); }
      const lies = await ports.calls.get(COPIED);
      lastCopy = typeof lies === 'string' ? null : readCopied(lies.text)?.copied ?? null;
      [begun, began, awake, looksLast] = [now(), clock.passed(), clock.passed(), clock.passed()];
      for (const one of answers.value.book.answers) holds(one);
      await looksForRoom();
      if (!isTalkLost) outworn = worn();
      goesClearing(HOUR);
      goRound(0);
    },
    async look(asked: Asked) {
      const who = whoIs(asked);
      if (who.name === null) return doorFor(who, opened().people.book, deviceOf(opened().people.book, asked, now()));
      const alone = clock.passed() - looked >= MINUTE;
      looked = clock.passed();
      if (who.device) lookedAt.set(who.device.id, looked);
      if (alone) goRound(0);
      await isFull();
      return answeredTo(who, lookOf(who, opened().people.book, partsFor(who)), handedIn(asked) ?? {});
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
      if (who.name === null || machines?.isThere !== true) return nothingFor(who);
      const { do: what, group } = handedIn(asked) ?? {};
      const act = Object.entries(ASKS_OF_THEM).find(([one]) => one === what)?.[1](group) ?? null;
      if (what === 'seen') machines.seen();
      await (act ? machines.order(act) : machines.look());
      if (!machines.isThere) return nothingFor(who);
      return computersFor(who, machines.now(), now());
    },
    async computer(asked: Asked) { const who = whichComputer(named, asked, now()); return who.computer === null ? nothingFor(who) : toldTo(who, await hears(who, handedIn(asked, CALL_MOST))); },
    async computerBrings(asked: Asked) { const who = whichComputer(named, asked, now()); return who.computer === null ? nothingFor(who) : toldTo(who, await brings(who, asked)); },
    async computerPiece(asked: Asked) { const who = whichComputer(named, asked, now()); return bytesFor(who, who.computer === null ? null : await besideOne(who, handedIn(asked))); },
    /** Whoever holds the ticket was asked who they are when they got it. */
    async clicked(ticket: string) { const one = tickets.get(ticket); tickets.delete(ticket); return bytesFor(stranger(), one && one.until > now() ? one.bytes : null); },
    /** A key of a person who is known signs, and this browser may read from then on. */
    async enter(asked: Asked) {
      const { proof, key } = handedIn(asked) ?? {};
      /** A browser that has lost what it knew asks first whose its key is. Only the device that holds the key can say its id. */
      if (isText(key)) { const known = keyIn(opened().people.book, `${key}`); return joinedAs(stranger(), known?.ended === null && !known.waits && known.person !== null ? done({ person: known.person }) : refuse('unknown-key')); }
      const came = isProof(proof) && proof.text.words === asked.device && isFromDevice(asked, now()) ? await enter(opened().people, proof, now()) : refuse('bad-call');
      return came.ok ? repliedTo(stranger(), came) : nothingFor(stranger());
    },
    /** A device brings a key. When nobody waits for one, nothing is here. */
    async join(asked: Asked) {
      const made = handedIn(asked);
      return awaitedAs(stranger(), isNewKey(made) && made.device === asked.device && isFromDevice(asked, now()) ? await join(opened().people, made, { site, pages }, now()) : refuse('bad-call'));
    },
    /** A device brings the eight digits that the computer of the desk printed, and then its key with them. When none are waited for, nothing is here. */
    async firstKey(asked: Asked) {
      const { digits, key = null } = handedIn(asked) ?? {};
      const isMade = key === null || (isNewKey(key) && key.device === asked.device);
      return cameWith(stranger(), isText(digits) && isMade && isFromDevice(asked, now()) ? await firstKey(opened().people, { digits: `${digits}`, device: asked.device, key }, { site, pages }, now()) : refuse('nobody-waits'));
    },
    /** Whether a key of this name is that of a computer here, or of a device of somebody whose key counts. Nothing says yet that a request comes from it. */
    knows: (device: string) => isKnown(askerOf(opened().people.book, named, device)),
    /** Whether it is up, with its hour, by which a device signs whose clock is wrong, with the place where keys sign, and until when eight digits are waited for. */
    async health() { return placeFor(stranger(), { at: now(), site, pages, digits: digitsIn(opened().people.book, now())?.until ?? null }); },
  };
}
export type Desk = ReturnType<typeof desk>;
