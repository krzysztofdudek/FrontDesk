import { closedBy, isFinal, type Asked, type CallOf, type Letter } from '../../questions/offers.ts';
import { between, MINUTE } from '../../shared/domain/moment.ts';
import { NOWHERE } from '../../shared/domain/letter.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import type { WentBack } from '../../shared/domain/went-back.ts';
import type { Journal } from '../../shared/ports/journal.ts';
import { askedAs, broughtHere, isWithoutThread, isWrittenDown, signedIn, threadsOf } from '../domain/asked.ts';
import { judged, judgedWords, type Judged, type Own } from '../domain/judged.ts';
import type { Lost } from '../domain/lost.ts';
import { leadOf, placeOf, type Listed } from '../domain/letters.ts';
import { isOpen, type Facts, standingFor } from '../domain/listed.ts';
import { opening } from '../domain/turn.ts';
import type { Note } from '../forms/talks.ts';
import { noteTalk, talksIn } from './remember.ts';
import type { Threads } from '../ports/threads.ts';
import type { Free, Heard } from './call.ts';
import { note, noteThread, threadsIn } from './remember.ts';

/** What stands in a letter. `opening`: its first characters, by which it is found again. `isFinal`: what they were asked cannot be undone, or is a consent. `replaces`: when the answer was given whose place it takes. */
export type Brought = { opening: string; item: string } & ({ kind: 'answer'; question: Asked; answer: Judged; isFinal: boolean; replaces: string | null } | { kind: 'back'; of: string } | { kind: 'clear'; of: string; /** The person has nothing more to say. Else a doubt about the page is over. */ stands: boolean; question: Asked; answer: Judged; isFinal: boolean } | { kind: 'later'; until: string | null } | { kind: 'closed'; why: string | null; quotes: string | null; /** The answer to an earlier question because of which it was closed. */ cites: { item: string; answer: Judged } | null; /** The return of the desk that closed it, or null. */ wentBack: WentBack | null } | { kind: 'words'; words: Judged; isShown: boolean; isYes: boolean } | { /** T3 gave words from the page to a question of this thread. */ kind: 'unanswered' } | ({ /** The desk went back to a copy, and has lost this of the thread. This computer says that by itself, so no letter of the desk stands behind it. */ kind: 'went-back'; lost: readonly Lost[] } & WentBack));
/**
 * What became of a letter. `later`: it is looked at again with the next round. `another`: another program brings it. `no-asker`: this computer asked no such
 * question, so nothing of it goes into a thread. `closed-threads`: nobody can look into the threads. `not-taken`: the program that keeps them refused it. `other-lead`: words for another thread than the one that this
 * computer knows as the coordinator's. `no-memory`: nobody can write down here that it was brought.
 */
export type Went = 'brought' | 'later' | 'another' | 'no-asker' | 'nowhere' | 'closed-threads' | 'not-taken' | 'other-lead' | 'no-memory';
export type Bringing = {
  /** The name under which this program says to the desk that it has a letter. */
  by: string;
  threads: Pick<Threads, 'named' | 'holds' | 'write' | 'facts' | 'standing' | 'answeredWith' | 'send'>;
  /** `talks.jsonl`, or null when the page may not talk with the threads of this computer. Then no words for one come in. */
  talks: Journal | null;
  asked: Journal; /** `brought.jsonl`, beside the one before it. */ brought: Journal; own: Own;
  /** How the titles of threads end here that stay. */
  lasting: string | null;
  /** The whole title of the thread that takes words, out of `computer.json`. Without it none are brought. */
  coordinator: string | null;
  /** What `computer.json` says of `yes_everywhere`. */
  yesEverywhere: boolean;
  /** The hour of the desk, by which its letters are dated. */
  at: string;
  /** The hour of this computer, by which it writes down. */
  now(): string;
  /** The words of a letter. */
  says(letter: Brought): string;
  tells(said: Free<'letter'>): Promise<Heard<unknown>>;
  /** Lets go of a letter that this program has begun and that surely stands nowhere. */
  letsGo(mark: string): Promise<Heard<unknown>>;
};

/**
 * Tells the desk that a program that waited has the answer, so that no carrier brings it once more. Whoever waited hears the answer whatever the desk says to this:
 * it can be read again at any time, and a letter that stays begun is let go like that of a carrier that was cut.
 */
export async function heardBy(by: string, { mark }: Pick<Judged, 'mark'>, tells: Bringing['tells']): Promise<void> {
  const begun = await tells({ mark, became: 'begun', by, thread: null, doubt: null });
  if (begun.ok) await tells({ mark, became: 'ended', by, thread: null, doubt: null });
}

/** Nothing that was handed to the threads can still arrive after this time. */
export const UNSURE = 2 * MINUTE;

/** This computer remembers no such question, so the letter goes into no thread. */
const NOT_ASKED = 'no-asker';
/** What stands in a letter, by its kind. `answer`: what this computer makes of the one that came with it, or that it cites. */
function worded(letter: Exclude<Letter, { kind: 'news' }>, answer: Judged | null, its: { opening: string; item: string }, isShown: boolean, isYes: boolean): Brought {
  switch (letter.kind) {
    case 'words': return { ...its, kind: 'words', words: answer as Judged, isShown, isYes };
    case 'back': return { ...its, kind: 'back', of: letter.of };
    case 'later': return { ...its, kind: 'later', until: letter.until };
    case 'closed': { const { why, quotes, cites } = letter; return { ...its, kind: 'closed', why, quotes, wentBack: letter.went_back ?? null, cites: cites && { item: cites.question.item, answer: answer as Judged } }; }
    case 'clear': return { ...its, kind: 'clear', of: letter.of, stands: standsIn(letter.answer.proof), question: letter.answer.question, answer: answer as Judged, isFinal: isFinal(letter.answer.question) };
    case 'answer': {
      const { question, proof } = letter.answer;
      return { ...its, kind: 'answer', question, answer: answer as Judged, isFinal: isFinal(question), replaces: replacedIn(proof) };
    }
  }
}

/** The hour of the answer whose place this one takes, as the desk says it beside the text. A desk of version 0.1.8 does not. */
function replacedIn({ signed }: { signed: Readonly<Record<string, unknown>> }): string | null {
  return typeof signed['replaces'] === 'string' ? signed['replaces'] : null;
}

const standsIn = ({ signed }: { signed: Readonly<Record<string, unknown>> }): boolean => typeof signed['stands'] === 'string';

/** Brings one letter into its thread, once. The desk hears of it before and after, so whoever goes on after a cut looks into the thread first. */
export async function bring({ by, threads, asked, brought, talks, own, lasting, coordinator, yesEverywhere, at, now, says, tells, letsGo }: Bringing, letter: Letter): Promise<Went> {
  const { mark, way } = letter;
  if (letter.kind === 'news') return 'later';
  const isWords = letter.kind === 'words';
  /** Words that name a thread go there, and only where the settings let the page talk. */
  const isForThread = isWords && letter.to.id !== null;
  if (isForThread && talks === null) return 'later';
  if (isWords && !isForThread && (coordinator === null || letter.to.title !== coordinator)) return 'other-lead';
  const item = isWords ? mark : closedBy(mark) ?? mark.split('/')[0] as string;
  const { memory, desk } = own;
  if (typeof memory === 'string') return 'later';
  const answered = letter.kind === 'answer' || letter.kind === 'clear' ? letter.answer : null;
  const answer = isWords ? judgedWords(letter, own) : answered && judged(answered, Number(item), own);
  const isAskedHere = isWords || (desk !== null && askedAs(memory, { desk, item }) !== null);
  const cited = letter.kind === 'closed' && letter.cites ? judged(letter.cites, Number(letter.cites.question.item), own) : null;
  if (!isAskedHere) return NOT_ASKED;
  if (way.state === 'begun' && way.by !== by) return 'another';

  const into = await threadsIn(brought);
  if (typeof into === 'string') return 'no-memory';
  const tell = (became: CallOf<'letter'>['became'], thread: Pick<Listed, 'id' | 'title'> | null, on?: string) => tells({ mark, became, by, thread: thread && { id: thread.id, title: thread.title }, doubt: null, ...on === undefined ? {} : { on } });
  const notes = async (delivery: Note['delivery'], thread: string, turn: string | null): Promise<void> => { if (talks) await noteTalk(talks, { at: now(), mark, thread, turn, delivery }); };
  const ends = async (thread: Pick<Listed, 'id' | 'title'>): Promise<Went> => (await tell('ended', thread)).ok ? 'brought' : 'later';
  /** A letter that repeats what a person said is written down here before it goes in. */
  const isNoted = desk !== null && answer !== null && answer.why === null;
  /** Whether this text is the letter. A desk that lost its folder counts from the first mark again, so what went in here for another answer is another letter with the same mark. */
  const isThis = (text: string) => { const signed = desk === null ? null : signedIn(memory, desk, sumOf(text)); return signed === null ? isNoted === false : signed === answer?.sum; };
  /** Whether it stands there, or in another thread into which it went from here: a new thread of the same title gets nothing that the one before it had. Words that came before under another mark stand there too, whatever the desk calls them now. */
  const stands = async (thread: string) => {
    const cameBefore = isWords && answer?.why === 'came-before';
    const isAnywhere = desk !== null && answer !== null && isWithoutThread(memory, into, { desk, mark }, answer.sum);
    const all = isAnywhere ? [null] : new Set([thread, ...desk === null || answer === null ? [] : threadsOf(into, { desk, mark }, answer.sum)]);
    const there = cameBefore ? [] : await Promise.all([...all].map((one) => threads.holds(one, opening(mark))));
    if (there.includes('could not ask')) return 'could not ask';
    const isThere = cameBefore || there.flat().some(isThis);
    if (isThere || !isForThread || !talks) return isThere;
    const turn = await threads.answeredWith(thread, opening(mark));
    if (turn === 'could not ask') return turn;
    const before = await talksIn(talks);
    if (turn !== null && before !== 'could not ask' && !before.some((one) => one.mark === mark && one.delivery === 'answered')) await notes('answered', thread, turn);
    return turn !== null;
  };
  const facts = isForThread ? await threads.facts(letter.to) : [];
  const named = isForThread ? facts === 'could not ask' ? facts : facts.map((one) => listedOf(one, at)) : await threads.named(letter.to);
  if (named === 'could not ask') return 'closed-threads';
  const place = isForThread ? placeOf(letter.to, named, lasting) ?? (facts === 'could not ask' ? null : reopened(facts, letter.to.id, lasting, at)) : isWords ? leadOf(letter.to.title, named) : placeOf(letter.to, named, lasting);
  const begun = way.state === 'begun' ? way.thread : null;
  if (begun) {
    const there = await stands(begun.id);
    if (there === 'could not ask') return 'closed-threads';
    if (there) return ends(begun);
    if (Math.abs(between(way.at, at)) < UNSURE) return 'later';
  }
  if (place === null) {
    const moved = facts === 'could not ask' ? null : facts.find((one) => one.id === letter.to.id)?.moved ?? null;
    /** The desk has heard it already, when the letter names the new place. */
    if (moved && way.thread?.id === moved.thread) return 'nowhere';
    if (moved) await tell('moved', { id: moved.thread, title: letter.to.title }, moved.on); else await tell(NOWHERE, null);
    return 'nowhere';
  }
  if (place.asks) return 'later';
  if (begun && begun.id !== place.id) { await letsGo(mark); return 'later'; }

  if (!begun) {
    const said = await tell('begun', place);
    if (!said.ok) return said.not.is === 'refused' ? 'another' : 'later';
    /** A desk that forgot gives a letter out once more. */
    const there = await stands(place.id);
    if (there === 'could not ask') return 'closed-threads';
    if (there) return ends(place);
  }
  /** Written down first, so that nobody can hand the same words in here twice, and nobody can call something else a letter of a person. */
  const text = says(worded(letter, answer ?? cited, { opening: opening(mark), item }, talks !== null, yesEverywhere));
  const sum = sumOf(text);
  if (isNoted) {
    const its = { at: now(), desk, mark, signed: answer.sum, letter: sum };
    if (!broughtHere(memory).has(sum) && await note({ journal: asked }, { kind: 'brought', ...its }) !== 'written') return 'no-memory';
    if (!isWrittenDown(into, sum, place.id) && await noteThread(brought, { ...its, thread: place.id }) !== 'written') return 'no-memory';
  }
  if (isForThread) return sends(place, text);
  const wrote = await threads.write(place.id, text);
  /** T3 may say no and have it all the same. */
  const kept = wrote === 'refused' ? await threads.holds(place.id, text) : [];
  if (wrote === 'written' || (kept !== 'could not ask' && kept.includes(text))) return ends(place);
  if (wrote === 'could not ask') return 'later';
  await letsGo(mark);
  return 'not-taken';

  /** Looks once more whether the thread asks, for it would take the words as its answer. One thread that does not take them slows no other letter. */
  async function sends(into: Listed, words: string): Promise<Went> {
    const standing = await threads.standing(into.id);
    if (standing === 'could not ask') return 'closed-threads';
    if (standing.asks) { await letsGo(mark); return 'later'; }
    await notes('sending', into.id, standing.run);
    const came = await threads.send(into.id, words);
    if (came === 'could not ask') return 'later';
    if (came === 'refused') {
      const there = await threads.holds(into.id, words);
      if (there !== 'could not ask' && there.includes(words)) return ends(into);
      await letsGo(mark);
      return 'later';
    }
    if (came.is !== 'answered') { await notes(came.is, into.id, came.run); return ends(into); }
    const turn = await threads.answeredWith(into.id, opening(mark));
    await notes('answered', into.id, typeof turn === 'string' && turn !== 'could not ask' ? turn : standing.run);
    return ends(into);
  }
}
/** The named thread, or the one that took its place, when it is closed and a message opens it again: T3 takes none for one that is archived, deleted or moved away, or whose project is. */
function reopened(facts: readonly Facts[], id: string | null, lasting: string | null, now: string): Listed | null {
  const standing = id === null ? null : standingFor(facts, id, lasting, now);
  const one = standing?.is === 'newer' ? standing.thread : facts.find((each) => each.id === id);
  return one && !one.isStarted && !one.isArchived && !one.isDeleted && !one.isProjectGone && one.moved === null ? listedOf(one, now) : null;
}
/** A thread for words: open, and nobody else started it. */
const listedOf = (one: Facts, now: string): Listed => ({ id: one.id, title: one.title, project: one.projectId, isOwn: !one.isStarted, isOpen: !one.isStarted && isOpen(one, now), asks: one.asks, since: one.since });
