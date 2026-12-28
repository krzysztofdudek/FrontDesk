import { bring, broughtHere, byThread, callDesk, CARRIES, countsOf, hear, keepsOldWords, leadOf, learn, nothingAsked, nothingHeard, nothingLost, nothingTold, LETTERS as STANDS, ownOf, reach, remembered, tellsInVain, tellsLost, whereTo, writeLetters, type Around as Way, type Brought, type Threads, type Went } from '../asking/offers.ts';
import { againAt, begin, compare, comparedIn, doubtOf, DOUBTS, doubtsAt, readAgain, readDoubts, tellUnlike, writeAlone, type Book, type Doubt, type PageFiles, type ReadAgain, type Seen, type ServedPage } from '../print/offers.ts';
import type { ReplyTo } from '../questions/offers.ts';
import { MINUTE, SECOND } from '../shared/domain/moment.ts';
import { done, refuse, type Result } from '../shared/domain/result.ts';
import { isAddress, isNetwork } from '../shared/domain/spelled.ts';
import type { Chance } from '../shared/ports/chance.ts';
import type { Clock } from '../shared/ports/clock.ts';
import type { FileStore } from '../shared/ports/file-store.ts';
import type { Journal } from '../shared/ports/journal.ts';

export type Ports = { clock: Clock; chance: Chance; pageFiles: PageFiles; servedPage: ServedPage; journal: Journal; doubts: FileStore };
/** What a carrier needs beside that to bring letters into the threads of its computer. */
export type LetterPorts = Way & {
  clock: Clock; chance: Chance; threads: Threads;
  /** `asked.jsonl`, `worded.jsonl`, `brought.jsonl`, `not-theirs.jsonl` and `keys.jsonl`, all in the folder with `computer.json`. */
  asked: Journal; worded: Journal; brought: Journal; notTheirs: Journal; keys: Journal;
  /** The words of a letter. */
  says(letter: Brought): string;
};
export type Settings = {
  /** The name of the private network, which stands in the page. */
  network: string;
  /** The whole addresses of the pages, as a browser writes an origin. */
  pages: readonly string[];
  /** The desk in the same service, with the other computers that its settings name; null when there is none. */
  desk: { computers: readonly string[] } | null;
  /** Said by whoever wants it to compare whatever else holds. */
  compares?: boolean;
};
export type Status = { compares: boolean; trouble: string | null; pages: readonly { page: string; doubt: Doubt | null; /** Set when it differs because this version was installed again under its number. */ again: ReturnType<typeof againAt> }[] };

/** So long a page that fits nothing and then says nothing is asked again and again, for a desk that starts anew needs a moment. */
const PATIENCE = 40 * SECOND;
/** About once a minute, at a moment that the server cannot foresee. */
const [SOONEST, SPREAD, ONCE_MORE] = [45 * SECOND, 30 * SECOND, 2 * SECOND];

export function carrier(ports: Ports, { pages, network, desk, compares: wanted = false }: Settings) {
  /** Null before the start. */
  let compares: boolean | null = null;
  let book: Book | null = null;
  /** How the pages differ that did so at their last look. */
  let unlike: readonly Seen[] = [];
  /** Why it did not start, until it does. */
  let refused: string | null = null;
  /** Everything that writes goes one after the other. */
  let last: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(work: () => Promise<T>): Promise<T> => { const mine = last.then(work); last = mine; return mine; };

  async function round(asked: readonly string[], until = ports.clock.passed() + PATIENCE) {
    if (!book) return;
    const came = await compare(ports, book, asked, { pages, network }, ports.clock.passed() < until);
    book = came.book;
    unlike = await tellUnlike(ports, { memory: book.memory, network }, unlike, came.strange);
    if (came.soon.length) ports.clock.after(ONCE_MORE, () => inTurn(() => round(came.soon, until)));
    else next();
  }
  const next = (does = () => round(pages)) => ports.clock.after(SOONEST + ports.chance.below(SPREAD + 1), () => inTurn(does));
  /** Said again and again, for a word that nobody renews stops counting: the desk may name another computer meanwhile, and then somebody has to compare. */
  async function saysAlone() {
    const put = await ports.doubts.put(DOUBTS, writeAlone(ports.clock.now()));
    refused = put === 'written' ? null : put === 'no room' ? 'no-room' : 'no-doubts';
    next(saysAlone);
  }
  /** Whether this file is there and says anything but that nobody compares. */
  async function hasCompared() {
    const lies = await ports.doubts.get(DOUBTS);
    const read = typeof lies === 'string' ? null : readDoubts(lies.text);
    return lies !== 'nothing there' && !(read?.ok && read.value.alone !== null);
  }
  /** Only a desk that names no other computer is alone. Then nobody would compare but the one that serves. One that compared before goes on, or its last word would stand for ever. */
  const isWanted = async () => wanted || desk?.computers.length !== 0 || await ports.journal.lines() !== 'nothing there' || await hasCompared();

  async function holds(): Promise<Result<null>> {
    const hold = await ports.doubts.hold(DOUBTS);
    return hold === 'held' ? done(null) : refuse(hold === 'could not ask' ? 'no-lock' : 'another-writer');
  }

  async function begins(): Promise<Result<null>> {
    compares = await isWanted();
    if (!compares) {
      const hold = await holds();
      if (hold.ok) await saysAlone();
      return hold;
    }
    const page = pages.find((one) => !isAddress(one));
    if (page !== undefined) return refuse(`bad-page:${page}`);
    if (!isNetwork(network)) return refuse(`bad-network:${network}`);
    /** Before anything of the journal is believed, for another program may be writing it. */
    const hold = await holds();
    if (!hold.ok) return hold;
    const begun = await begin(ports, pages, network);
    if (!begun.ok) return begun;
    book = begun.value;
    ports.clock.after(0, () => inTurn(() => round(pages)));
    return done(null);
  }

  return {
    start: (): Promise<Result<null>> => inTurn(async () => { refused = null; const came = await begins(); if (!came.ok) refused = came.refused; return came; }),
    /** Whoever installs a version asks for this as the last thing. Null where nobody compares. */
    readAgain: (): Promise<Result<ReadAgain | null>> => inTurn(async () => {
      if (compares === false) return done(null);
      if (!book) return refuse('not-started');
      const read = await readAgain(ports, book, { pages, network });
      /** Nobody knows what of it stands in the journal, so that is written as a whole the next time. */
      book = read.ok ? read.value.book : { ...book, behind: true };
      return read.ok ? done(read.value.said) : read;
    }),
    status(): Status {
      const [now, again] = [ports.clock.now(), book?.again ?? null];
      return { compares: compares === true, trouble: refused ?? book?.trouble ?? null, pages: book ? comparedIn(book.memory, pages).map((one) => ({ page: one.page, doubt: doubtOf(one, now), again: againAt(one, again) })) : [] };
    },
  };
}

/** The carrier says to the desk that it has a letter under this name. It is alone on its computer, so it finds its own again after a restart. */
const NAME = 'carrier';
const [COMES, COMES_LATER] = [5 * SECOND, 30 * SECOND];
/** What stands in the way of letters here: the desk cannot be reached, what answers there is older than the one that went back to a copy, or nobody can write down which one that is, a file of this computer cannot be read or written, or nobody can look into the threads. `other-lead` and `closed-talk` stop only the talk with the coordinator: the desk names another thread than `computer.json` does, or nobody can read what was said there. */
export type Trouble = 'no-desk' | 'old-desk' | 'closed-return' | 'no-lock' | 'another-writer' | 'no-answer' | 'closed-list' | 'damaged-list' | 'no-memory' | 'closed-threads' | 'not-taken' | 'no-asker' | 'other-lead' | 'closed-talk';
/** With one of these the answers still come, so nobody waits longer for them. */
const ONLY_THE_TALK: readonly (Trouble | null)[] = ['other-lead', 'closed-talk'];
export type LettersStatus = { trouble: Trouble | null; since: string | null };

/** Fetches the letters for the threads of this computer, checks each by its own files alone, and brings it in once. */
export function letters(ports: LetterPorts) {
  const { clock, settings, keyIn, deskAt, threads, asked, worded, brought, notTheirs, keys, chance, says } = ports;
  let status: LettersStatus = { trouble: null, since: null };
  const troubled = (trouble: Trouble | null) => { if (trouble !== status.trouble) status = { trouble, since: trouble && clock.now() }; return trouble; };
  /** What this computer has written of it, for whoever asks here from another place. */
  let told: LettersStatus | null = null;
  async function tells(): Promise<void> { const now = status; if (told !== now && await settings.put(STANDS, writeLetters(now)) === 'written') told = now; }
  /** Since when it cannot vouch for a page that it never saw right. */
  let unknownSince: string | null = null;
  /** What was brought of the talk, and whether the coordinator worked on it when it was read last. */
  const listened = nothingHeard();
  /** Whose question was open while the page was another one, as far as they were told. */
  const warned = nothingTold();
  /** What the threads have lost by a return of the desk. */
  const losing = nothingLost();
  /** Of which questions it still looks for the words. */
  const wordless = nothingAsked();
  let works = false;
  /** Whether the program that keeps the threads has answered since the start and since a letter found it silent. */
  let isReached = false;
  const newId = () => Array.from({ length: 24 }, () => chance.below(36).toString(36)).join('');

  async function round(): Promise<Trouble | null> {
    const there = await reach({ clock, settings, keyIn, deskAt });
    if ('not' in there) return there.not.desk?.answers === false ? 'no-answer' : 'no-desk';
    const { to } = there;
    const { computer: { pages, desk, area, lasting, coordinator } } = to;
    const [before, now] = [await learn(keys, [], { pages, now: clock.now() }), clock.now()];
    const { about, stands } = await doubtsAt(settings, now);
    const doubt = pages.map(stands).find((one) => one !== null) ?? null;
    unknownSince = doubt !== null && doubt.since === null ? unknownSince ?? now : null;
    const came = await callDesk(to, 'round', { counts: typeof before === 'string' ? [] : countsOf(before).slice(-COUNTS_MOST), doubt: doubt && { why: doubt.why, since: doubt.since ?? unknownSince ?? now, until: doubt.until }, working: coordinator === null ? null : works });
    if (!came.ok) return came.not.is === 'old-desk' || came.not.is === 'closed-return' ? came.not.is : 'no-answer';
    /** The end of a key is taken in before anything that this key signed. */
    const list = await learn(keys, came.value.keys, { pages, now });
    if (list === 'could not ask' || list === 'not written') return 'closed-list';
    const { letters: some, talk } = came.value;
    const known = await remembered(asked);
    const lost = desk === null || typeof known === 'string' ? [] : await tellsLost({ settings, to, memory: known, desk, threads, lasting, passed: clock.passed(), says }, losing);
    const named = coordinator !== null && some.some(({ kind }) => kind === 'words') ? await threads.named({ id: null, title: coordinator }) : [];
    const lead = coordinator === null || named === 'could not ask' ? null : leadOf(coordinator, named);
    const all = await Promise.all(byThread(some, lead).map(async (some) => {
      const went: Went[] = [];
      for (const letter of some) {
        const own = await ownOf({ keys, asked, worded, notTheirs }, { pages, desk, area, coordinator }, clock.now(), about);
        if (typeof own.memory === 'string' || typeof own.worded === 'string') return ['no-memory' as const];
        const one = await bring({
          by: NAME, threads, asked, brought, notTheirs, own, lasting, coordinator, at: came.value.at, says,
          tells: (said) => callDesk(to, 'letter', said), letsGo: (mark) => callDesk(to, 'release', { mark }, newId()),
        }, letter);
        went.push(one);
        /** The next one waits until this one stands there, so they come in their order. */
        if (one !== 'brought' && one !== 'no-asker' && one !== 'in-doubt' && one !== 'other-lead') break;
      }
      return went;
    }));
    const own = await ownOf({ keys, asked, worded, notTheirs }, { pages, desk, area, coordinator }, clock.now(), about);
    const words = await keepsOldWords(worded, { own, passed: clock.passed(), open: waiting }, wordless);
    const inVain = await tellsInVain({ threads, own, lasting, passed: clock.passed(), open: waiting, says }, warned);
    const met = [...lost, ...all.flat(), ...inVain];
    /** It is asked before a letter waits, for the person hears of it only when one stays on its way. */
    isReached = !met.includes('closed-threads') && (isReached || await threads.answers() === 'yes');
    const lettersStay = (['no-memory', 'closed-threads', 'not-taken', 'no-asker'] as const).find((one) => met.includes(one)) ?? (words !== 'written' ? 'no-memory' : !isReached ? 'closed-threads' : list === 'damaged' ? 'damaged-list' : null);
    const talks = await listens();
    return lettersStay ?? talks;

    /** All of them, or null when the desk does not say. A part that brings nothing further is no end. */
    async function waiting(): Promise<ReplyTo<'list'>['questions'] | null> {
      const questions: ReplyTo<'list'>['questions'][number][] = [];
      for (;;) {
        const after = questions.at(-1)?.item ?? null;
        const said = await callDesk(to, 'list', { project: null, thread: null, after });
        if (!said.ok || said.value.questions.some(({ item }) => item <= (after ?? 0)) || (said.value.more && said.value.questions.length === 0)) return null;
        questions.push(...said.value.questions);
        if (!said.value.more) return questions;
      }
    }

    /** Only the thread that this computer knows is read, whatever the desk names. */
    async function listens(): Promise<Trouble | null> {
      if ((talk?.title ?? null) !== coordinator || met.includes('other-lead')) return 'other-lead';
      if (coordinator === null || talk === null) return null;
      const memory = await remembered(asked);
      if (typeof memory === 'string') return 'no-memory';
      const heard = await hear({ threads, title: coordinator, known: talk.since, brought: broughtHere(memory), now: clock.now(), tells: (said) => callDesk(to, 'talk', said) }, listened);
      if (heard === 'could not ask') return 'closed-talk';
      works = heard.works;
      return null;
    }
  }
  const next = (ms: number): void => clock.after(ms, async () => { const trouble = troubled(await round()); await tells(); next(trouble === null || ONLY_THE_TALK.includes(trouble) ? COMES : COMES_LATER); });

  return {
    async start(): Promise<Result<null>> {
      const hold = await settings.hold(CARRIES);
      if (hold !== 'held') return refuse(troubled(hold === 'could not ask' ? 'no-lock' : 'another-writer') as string);
      next(0);
      return done(null);
    },
    status: (): LettersStatus => status,
  };
}
/** So many keys go to the desk in one round. */
const COUNTS_MOST = 200;
