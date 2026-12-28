import { closedBy, needsFinger, type Asked, type CallOf, type Letter } from '../../questions/offers.ts';
import { between, MINUTE } from '../../shared/domain/moment.ts';
import { NOWHERE } from '../../shared/domain/letter.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import type { WentBack } from '../../shared/domain/went-back.ts';
import type { Journal } from '../../shared/ports/journal.ts';
import { askedAs, broughtHere, givenBefore, isWithoutThread, isWrittenDown, signedIn, threadsOf } from '../domain/asked.ts';
import { judged, judgedWords, type Judged, type Own } from '../domain/judged.ts';
import type { Vain } from '../domain/in-vain.ts';
import type { Lost } from '../domain/lost.ts';
import { leadOf, placeOf, type Listed } from '../domain/letters.ts';
import { NOT_ASKED } from '../domain/not-theirs.ts';
import { opening } from '../domain/turn.ts';
import type { Threads } from '../ports/threads.ts';
import type { Free, Heard } from './call.ts';
import { keepsDoubted } from './not-theirs.ts';
import { keepsGood, keepsWords } from './own.ts';
import { note, noteThread, threadsIn } from './remember.ts';

/** What stands in a letter. `opening`: its first characters, by which it is found again. `isFinal`: what they were asked cannot be undone, or is a consent. `replaces`: when the answer was given whose place it takes. */
export type Brought = { opening: string; item: string } & ({ kind: 'answer'; question: Asked; answer: Judged; isFinal: boolean; replaces: string | null } | { kind: 'back'; of: string } | { kind: 'clear'; of: string; question: Asked; answer: Judged; isFinal: boolean } | { kind: 'later'; until: string | null } | { kind: 'closed'; why: string | null; quotes: string | null; /** The answer to an earlier question because of which it was closed. */ cites: { item: string; answer: Judged } | null; /** The return of the desk that closed it, or null. */ wentBack: WentBack | null } | { kind: 'words'; words: Judged } | { /** No answer to a question that waits counts any more. This computer says so by itself, so no letter of the desk stands behind it. */ kind: 'in-vain'; /** Since when it reads so. A question that got its old words again is told of once more. */ reads: string; /** Null when the desk gives it otherwise than this computer asked it. */ question: Pick<Asked, 'shown'> | null; vain: Vain } | ({ /** The desk went back to a copy, and has lost this of the thread. This computer says that by itself too. */ kind: 'went-back'; lost: readonly Lost[] } & WentBack));
/**
 * What became of a letter. `later`: it is looked at again with the next round. `in-doubt`: it says that a doubt is over, and this computer has one. `another`: another program brings it. `no-asker`: this computer asked no such
 * question, so nothing of it goes into a thread. `closed-threads`: nobody can look into the threads. `not-taken`: the program that keeps them refused it. `other-lead`: words for another thread than the one that this
 * computer knows as the coordinator's. `no-memory`: nobody can write down here that it was brought.
 */
export type Went = 'brought' | 'later' | 'in-doubt' | 'another' | 'no-asker' | 'nowhere' | 'closed-threads' | 'not-taken' | 'other-lead' | 'no-memory';
export type Bringing = {
  /** The name under which this program says to the desk that it has a letter. */
  by: string;
  threads: Pick<Threads, 'named' | 'holds' | 'write'>;
  asked: Journal; /** `brought.jsonl`, beside the one before it. */ brought: Journal; /** `not-theirs.jsonl`, there too. */ notTheirs: Journal; own: Own;
  /** How the titles of threads end here that stay. */
  lasting: string | null;
  /** The whole title of the thread that takes words, out of `computer.json`. Without it none are brought. */
  coordinator: string | null;
  /** The hour of the desk, by which its letters are dated. */
  at: string;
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
export async function heardBy(by: string, { mark, why }: Pick<Judged, 'mark' | 'why'>, tells: Bringing['tells']): Promise<void> {
  const begun = await tells({ mark, became: 'begun', by, thread: null, doubt: why });
  if (begun.ok) await tells({ mark, became: 'ended', by, thread: null, doubt: null });
}

/** Nothing that was handed to the threads can still arrive after this time. */
export const UNSURE = 2 * MINUTE;

/** What stands in a letter, by its kind. `answer`: what this computer makes of the one that came with it, or that it cites. */
function worded(letter: Exclude<Letter, { kind: 'news' }>, answer: Judged | null, its: { opening: string; item: string }, own: Pick<Own, 'memory'>): Brought {
  switch (letter.kind) {
    case 'words': return { ...its, kind: 'words', words: answer as Judged };
    case 'back': return { ...its, kind: 'back', of: letter.of };
    case 'later': return { ...its, kind: 'later', until: letter.until };
    case 'closed': { const { why, quotes, cites } = letter; return { ...its, kind: 'closed', why, quotes, wentBack: letter.went_back ?? null, cites: cites && { item: cites.question.item, answer: answer as Judged } }; }
    case 'clear': return { ...its, kind: 'clear', of: letter.of, question: letter.answer.question, answer: answer as Judged, isFinal: needsFinger(letter.answer.question) };
    case 'answer': {
      const { question, proof } = letter.answer;
      return { ...its, kind: 'answer', question, answer: answer as Judged, isFinal: needsFinger(question), replaces: typeof own.memory === 'string' ? null : givenBefore(own.memory, question, String(proof.text['at'])) };
    }
  }
}

/** Brings one letter into its thread, once. The desk hears of it before and after, so whoever goes on after a cut looks into the thread first. */
export async function bring({ by, threads, asked, brought, notTheirs, own, lasting, coordinator, at, says, tells, letsGo }: Bringing, letter: Letter): Promise<Went> {
  const { mark, way } = letter;
  if (letter.kind === 'news') return 'later';
  const isWords = letter.kind === 'words';
  if (isWords && (coordinator === null || letter.to.title !== coordinator)) return 'other-lead';
  const item = isWords ? mark : closedBy(mark) ?? mark.split('/')[0] as string;
  const { memory, desk } = own;
  if (typeof memory === 'string') return 'later';
  const answered = letter.kind === 'answer' || letter.kind === 'clear' ? letter.answer : null;
  const answer = isWords ? judgedWords(letter, own) : answered && judged(answered, Number(item), own);
  const isAskedHere = isWords || (desk !== null && askedAs(memory, { desk, item }) !== null);
  /** Whatever this computer does not take is written down before anything else can end the way of the letter. */
  const cited = letter.kind === 'closed' && letter.cites ? judged(letter.cites, Number(letter.cites.question.item), own) : null;
  const weighed = [answer, cited].filter((one) => one !== null).map((one) => isAskedHere ? one : { ...one, why: NOT_ASKED });
  if (weighed.length > 0 && await keepsDoubted(notTheirs, own, weighed, isAskedHere) !== 'written') return 'no-memory';
  if (!isAskedHere) return NOT_ASKED;
  if (way.state === 'begun' && way.by !== by) return 'another';
  if (letter.kind === 'clear' && way.state === 'waits' && answer?.doubt && (answer.doubt.again === null || answer.doubt.again > own.now)) return 'in-doubt';

  const into = await threadsIn(brought);
  if (typeof into === 'string') return 'no-memory';
  const tell = (became: CallOf<'letter'>['became'], thread: Pick<Listed, 'id' | 'title'> | null, doubt: string | null = null) => tells({ mark, became, by, thread: thread && { id: thread.id, title: thread.title }, doubt });
  const ends = async (thread: Pick<Listed, 'id' | 'title'>): Promise<Went> => (await tell('ended', thread)).ok ? 'brought' : 'later';
  /** A letter that repeats what somebody signed is written down here before it goes in. */
  const isNoted = desk !== null && answer !== null && (answer.why === null || answer.inDoubt !== null);
  /** Whether this text is the letter. A desk that lost its folder counts from the first mark again, so what went in here for something else that was signed is another letter with the same mark. */
  const isThis = (text: string) => { const signed = desk === null ? null : signedIn(memory, desk, sumOf(text)); return signed === null ? isNoted === false : signed === answer?.sum; };
  /** Whether it stands there, or in another thread into which it went from here: a new thread of the same title gets nothing that the one before it had. Words that came before under another mark stand there too, whatever the desk calls them now. */
  const stands = async (thread: string) => {
    const cameBefore = isWords && answer?.why === 'came-before';
    const isAnywhere = desk !== null && answer !== null && isWithoutThread(memory, into, { desk, mark }, answer.sum);
    const all = isAnywhere ? [null] : new Set([thread, ...desk === null || answer === null ? [] : threadsOf(into, { desk, mark }, answer.sum)]);
    const there = cameBefore ? [] : await Promise.all([...all].map((one) => threads.holds(one, opening(mark))));
    return there.includes('could not ask') ? 'could not ask' : cameBefore || there.flat().some(isThis);
  };
  const named = await threads.named(letter.to);
  if (named === 'could not ask') return 'closed-threads';
  const place = isWords ? leadOf(letter.to.title, named) : placeOf(letter.to, named, lasting);
  const begun = way.state === 'begun' ? way.thread : null;
  if (begun) {
    const there = await stands(begun.id);
    if (there === 'could not ask') return 'closed-threads';
    if (there) return ends(begun);
    if (Math.abs(between(way.at, at)) < UNSURE) return 'later';
  }
  if (place === null) { await tell(NOWHERE, null); return 'nowhere'; }
  if (place.asks) return 'later';
  if (begun && begun.id !== place.id) { await letsGo(mark); return 'later'; }

  if (answer && answered) await keepsGood(asked, own, answered.question, [answer]);
  if (answer && isWords) await keepsWords(asked, own, answer);
  if (!begun) {
    const said = await tell('begun', place, letter.kind === 'answer' || isWords ? answer?.why ?? null : null);
    if (!said.ok) return said.not.is === 'refused' ? 'another' : 'later';
    /** A desk that forgot gives a letter out once more. */
    const there = await stands(place.id);
    if (there === 'could not ask') return 'closed-threads';
    if (there) return ends(place);
  }
  /** Written down first, so that nobody can hand the same words in here twice, and nobody can call something else a letter of a person. */
  const text = says(worded(letter, answer ?? cited, { opening: opening(mark), item }, own));
  const sum = sumOf(text);
  if (isNoted) {
    const its = { at: own.now, desk, mark, signed: answer.sum, letter: sum };
    if (!broughtHere(memory).has(sum) && await note({ journal: asked }, { kind: 'brought', ...its }) !== 'written') return 'no-memory';
    if (!isWrittenDown(into, sum, place.id) && await noteThread(brought, { ...its, thread: place.id }) !== 'written') return 'no-memory';
  }
  const wrote = await threads.write(place.id, text);
  /** T3 may say no and have it all the same. */
  const kept = wrote === 'refused' ? await threads.holds(place.id, text) : [];
  if (wrote === 'written' || (kept !== 'could not ask' && kept.includes(text))) return ends(place);
  if (wrote === 'could not ask') return 'later';
  await letsGo(mark);
  return 'not-taken';
}
