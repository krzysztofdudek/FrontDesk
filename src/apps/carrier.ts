import { bring, broughtHere, nothingTold, tellsDesk, tellsUnanswered, byThread, callDesk, CARRIES, hear, leadOf, nothingHeard, nothingLost, LETTERS as STANDS, ownOf, reach, remembered, tellsLost, writeLetters, LISTED, writeListed, type Around as Way, type Brought, type Threads, type Went } from '../asking/offers.ts';
import { namedIn, type Place } from '../shared/domain/place.ts';
import { SECOND } from '../shared/domain/moment.ts';
import { done, refuse, type Result } from '../shared/domain/result.ts';
import type { Chance } from '../shared/ports/chance.ts';
import type { Clock } from '../shared/ports/clock.ts';
import type { Journal } from '../shared/ports/journal.ts';

/** What a carrier needs to bring letters into the threads of its computer. */
export type LetterPorts = Way & {
  clock: Clock; chance: Chance; threads: Threads;
  /** `asked.jsonl` and `brought.jsonl`, in the folder with `computer.json`. */
  asked: Journal; brought: Journal;
  /** `talks.jsonl`, beside them. */
  talks: Journal;
  /** The words of a letter. `file`: how a sentence names a file of this computer. */
  says(letter: Brought, file: (name: string) => string): string;
  /** Which place of the files of this computer counts now. */
  place(): Promise<Place>;
};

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
  const { clock, settings, keyIn, deskAt, threads, asked, brought, talks, chance } = ports;
  /** Looked up before each round, for the files may have moved meanwhile. */
  let place: Place = 'old';
  const says = (letter: Brought) => ports.says(letter, (name) => namedIn(place, name));
  let status: LettersStatus = { trouble: null, since: null };
  const troubled = (trouble: Trouble | null) => { if (trouble !== status.trouble) status = { trouble, since: trouble && clock.now() }; return trouble; };
  /** What this computer has written of it, for whoever asks here from another place. */
  let told: LettersStatus | null = null;
  async function tells(): Promise<void> { const now = status; if (told !== now && await settings.put(STANDS, writeLetters(now)) === 'written') told = now; }
  /** What was brought of the talk, and whether the coordinator worked on it when it was read last. */
  const listened = nothingHeard();
  /** What the threads have lost by a return of the desk. */
  const losing = nothingLost();
  let works = false;
  /** What the desk has of the threads here, and in how long it wants the carrier again. */
  const toldDesk = nothingTold();
  let soon: number | null = null;
  /** The desk did not hear this round, so it may have been started anew and have nothing. */
  const forgets = () => { toldDesk.list = null; toldDesk.turns.clear(); };
  /** The keys of persons that the last reply named and that have no end. A desk of version 0.1.8 asks a person for digits until each computer says that its key counts there. */
  let keys: readonly string[] = [];
  /** Whether the program that keeps the threads has answered since the start and since a letter found it silent. */
  let isReached = false;
  const newId = () => Array.from({ length: 24 }, () => chance.below(36).toString(36)).join('');

  async function round(): Promise<Trouble | null> {
    soon = null;
    place = await ports.place();
    const there = await reach({ clock, settings, keyIn, deskAt });
    if ('not' in there) return there.not.desk?.answers === false ? 'no-answer' : 'no-desk';
    const { to } = there;
    const { computer: { desk, area, lasting, coordinator } } = to;
    const isTalking = to.computer.talks;
    const environment = isTalking ? await threads.environment() : 'could not ask';
    if (!isTalking) forgets();
    const came = await callDesk(to, 'round', { counts: keys.map((key) => ({ key, why: null })), doubt: null, working: coordinator === null || isTalking ? null : works, ...environment === 'could not ask' ? {} : { talks: { environment, list: toldDesk.list } } });
    if (!came.ok) forgets();
    if (!came.ok) return came.not.is === 'old-desk' || came.not.is === 'closed-return' ? came.not.is : 'no-answer';
    keys = came.value.keys.flatMap(({ entry }) => entry['until'] === null && entry['ended'] === undefined ? [String(entry['id'])] : []).slice(-COUNTS_MOST);
    const { letters: some, talk } = came.value;
    const known = await remembered(asked);
    const lost = desk === null || typeof known === 'string' ? [] : await tellsLost({ settings, to, memory: known, desk, threads, lasting, passed: clock.passed(), says }, losing);
    const named = coordinator !== null && some.some((letter) => letter.kind === 'words' && letter.to.id === null) ? await threads.named({ id: null, title: coordinator }) : [];
    const lead = coordinator === null || named === 'could not ask' ? null : leadOf(coordinator, named);
    const all = await Promise.all(byThread(some, lead).map(async (some) => {
      const went: Went[] = [];
      for (const letter of some) {
        const own = await ownOf({ asked }, { desk, area, coordinator });
        if (typeof own.memory === 'string') return ['no-memory' as const];
        const one = await bring({
          by: NAME, threads, asked, brought, talks: isTalking ? talks : null, own, lasting, coordinator, yesEverywhere: to.computer.yesEverywhere, at: came.value.at, now: clock.now, says,
          tells: (said) => callDesk(to, 'letter', said), letsGo: (mark) => callDesk(to, 'release', { mark }, newId()),
        }, letter);
        went.push(one);
        /** The next one waits until this one stands there, so they come in their order. */
        if (one !== 'brought' && one !== 'no-asker' && one !== 'other-lead') break;
      }
      return went;
    }));
    const met = [...lost, ...all.flat()];
    /** It is asked before a letter waits, for the person hears of it only when one stays on its way. */
    isReached = !met.includes('closed-threads') && (isReached || await threads.answers() === 'yes');
    const lettersStay = (['no-memory', 'closed-threads', 'not-taken', 'no-asker'] as const).find((one) => met.includes(one)) ?? (!isReached ? 'closed-threads' : null);
    const hears = isTalking ? await converses() : await listens();
    return lettersStay ?? hears;

    async function converses(): Promise<Trouble | null> {
      await tellsUnanswered({ threads, talks, now: clock.now, says });
      const ordered = came.ok ? came.value.talks : undefined;
      if (!ordered) return environment === 'could not ask' ? 'closed-threads' : null;
      soon = ordered.next_ms;
      const heard = await tellsDesk({ threads, asked, brought, talks, lasting, now: clock.now, passed: clock.passed, lists: (said) => callDesk(to, 'threads', said), turns: (said, about) => callDesk(to, 'turns', said, undefined, about), readList: (at) => settings.put(LISTED, writeListed(at)) }, ordered, toldDesk);
      return heard === 'told' ? null : heard === 'no-memory' ? heard : 'closed-threads';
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
  const next = (ms: number): void => clock.after(ms, async () => { const trouble = troubled(await round()); await tells(); next(trouble === null || ONLY_THE_TALK.includes(trouble) ? soon ?? COMES : COMES_LATER); });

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
