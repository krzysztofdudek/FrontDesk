import type { CallOf, ReplyTo } from '../../questions/offers.ts';
import { between, DAY, latest, SECOND } from '../../shared/domain/moment.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import type { Journal } from '../../shared/ports/journal.ts';
import { broughtHere } from '../domain/asked.ts';
import { listable, rowsOf, standingFor, sumOfRows, talkedAt } from '../domain/listed.ts';
import { heardIn, toldOf } from '../domain/talking.ts';
import { opening } from '../domain/turn.ts';
import type { Note } from '../forms/talks.ts';
import type { Threads } from '../ports/threads.ts';
import type { Brought } from './bring.ts';
import type { Free, Heard } from './call.ts';
import { noteTalk, remembered, talksIn, threadsIn } from './remember.ts';

/** What the desk has of this computer, as far as the carrier knows: the list by its sum, and each thread that it reads. */
export type Told = { list: string | null; next: number; turns: Map<string, { sum: string; next: number }> };
export const nothingTold = (): Told => ({ list: null, next: 0, turns: new Map() });
/** So often the list is read, and so long after one that took more than a second. Turns that have not changed go again after the first. */
const [OFTEN, SELDOM] = [10 * SECOND, 60 * SECOND];
type Ordered = NonNullable<ReplyTo<'round'>['talks']>;
type Telling = {
  threads: Pick<Threads, 'facts' | 'talked' | 'history' | 'wrote' | 'standing'>;
  asked: Journal; brought: Journal; talks: Journal;
  lasting: string | null;
  now(): string; passed(): number;
  lists(said: Free<'threads'>): Promise<Heard<unknown>>;
  /** `about`: the thread and how it stands. */
  turns(said: Free<'turns'>, about: string): Promise<Heard<unknown>>;
  /** Notes when the list was read, for whoever asks on this computer. */
  readList(at: string): Promise<unknown>;
};

/** Reads and sends what the desk asked for, each only when it has changed. Nothing is read of what nobody asked. */
export async function tellsDesk(to: Telling, ordered: Ordered, told: Told): Promise<'told' | 'could not ask' | 'no-memory'> {
  if (ordered.list === 'no') { told.list = null; told.next = 0; }
  const reads = new Set(ordered.read.map(({ thread }) => thread));
  for (const thread of told.turns.keys()) if (!reads.has(thread)) told.turns.delete(thread);
  const isDue = ordered.list !== 'no' && (told.list === null || to.passed() >= told.next);
  if (!isDue && ordered.read.length === 0) return 'told';
  const [known, into, notes] = [await remembered(to.asked), await threadsIn(to.brought), await talksIn(to.talks)];
  if (typeof known === 'string' || typeof into === 'string' || typeof notes === 'string') return 'no-memory';

  if (isDue) {
    const began = to.passed();
    const facts = await to.threads.facts(null);
    if (facts === 'could not ask') return facts;
    await to.readList(to.now());
    const listed = listable(facts, to.now());
    const talked = await to.threads.talked(listed.map(({ id }) => id));
    if (talked === 'could not ask') return talked;
    const fromPage = new Map<string, string>();
    for (const { mark, thread, at } of into) if (mark.startsWith('W')) fromPage.set(thread, latest(fromPage.get(thread) ?? at, at));
    const rows = rowsOf(listed, new Map(listed.map(({ id }) => [id, talkedAt(talked.get(id) ?? [], fromPage.get(id) ?? null)])), to.lasting);
    const sum = sumOfRows(rows);
    told.next = to.passed() + (to.passed() - began > SECOND ? SELDOM : OFTEN);
    if (sum !== told.list && (await to.lists({ list: 'open', rows })).ok) told.list = sum;
  }

  const brought = broughtHere(known);
  const all = ordered.read.length === 0 ? [] : await to.threads.facts(null);
  if (all === 'could not ask') return all;
  for (const { thread, turns: most } of ordered.read) {
    const [history, standing] = [await to.threads.history(thread), await to.threads.standing(thread)];
    if (history === 'could not ask' || standing === 'could not ask') return 'could not ask';
    const answered = notes.flatMap((one) => one.delivery === 'answered' && one.thread === thread && one.turn !== null ? [{ mark: one.mark, turn: one.turn, at: one.at }] : []);
    const heard = heardIn(history, { brought, answered, asks: standing.asks, now: to.now(), most });
    const wrote = await to.threads.wrote(heard.turns.flatMap(({ runs }) => runs));
    if (wrote === 'could not ask') return wrote;
    const said: Omit<CallOf<'turns'>, 'do' | 'form'> = { thread, ...toldOf(heard, wrote) };
    const standsFor = standingFor(all, thread, to.lasting, to.now());
    const parts = [thread, standsFor.is, ...standsFor.is === 'newer' ? [standsFor.thread.id] : []];
    /** A header carries plain signs alone, which the ids of T3 are. */
    const about = parts.every((one) => /^[!-~]+$/.test(one)) ? parts.join(' ') : '';
    const sum = sumOf(`${about}\n${JSON.stringify(said)}`);
    const sent = told.turns.get(thread);
    /** The desk always asks for them whole, and may have dropped them meanwhile. */
    if (sent?.sum === sum && to.passed() < sent.next) continue;
    if ((await to.turns(said, about)).ok) told.turns.set(thread, { sum, next: to.passed() + OFTEN });
  }
  return 'told';
}

/** Whoever got words as the answer to their question hears that it was none, once their thread asks nothing any more. */
export async function tellsUnanswered({ threads, talks, now, says }: { threads: Pick<Threads, 'standing' | 'holds' | 'send'>; talks: Journal; now(): string; says(letter: Brought): string }): Promise<void> {
  const notes = await talksIn(talks);
  if (notes === 'could not ask') return;
  const isTold = (one: Note) => notes.some((other) => other.delivery === 'told' && other.mark === one.mark && other.thread === one.thread);
  for (const one of notes.filter((note) => note.delivery === 'answered' && !isTold(note) && between(note.at, now()) < DAY)) {
    const standing = await threads.standing(one.thread);
    if (standing === 'could not ask' || standing.asks) continue;
    /** Not the mark alone, which would pass for the letter itself. */
    const begins = opening(`${one.mark} no answer`);
    const text = says({ kind: 'unanswered', opening: begins, item: one.mark });
    const there = await threads.holds(one.thread, begins);
    if (there === 'could not ask') continue;
    const came = there.length > 0 ? null : await threads.send(one.thread, text);
    if (came === null || (typeof came === 'object' && came.is !== 'answered')) await noteTalk(talks, { ...one, at: now(), delivery: 'told' });
  }
}
