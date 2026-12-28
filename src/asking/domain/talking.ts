import { CALL_MOST, THERE_MOST, type CallOf } from '../../questions/offers.ts';
import { between, MINUTE } from '../../shared/domain/moment.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import type { Message } from './listed.ts';
import { blackedOut } from './secrets.ts';
import { isFromMaya, isTyped } from './turn.ts';

/** A turn as the program that runs the agents keeps it. `from`: the one that this one goes on from. `isHeld`: the queue holds it back. */
export type Run = { id: string; status: string; from: string | null; requested: string; started: string | null; completed: string | null; isHeld: boolean };
export type History = { runs: readonly Run[]; said: readonly Message[] };
/** Words that the program gave to a question of a thread, so they stand in no message there. */
export type Answered = { mark: string; turn: string; at: string };
type Turn = CallOf<'turns'>['turns'][number];
type SaidInTurn = Turn['said'][number];
/** A turn with the person's words, before anybody has read what the agent wrote in it. */
export type Heard = { id: string; runs: readonly string[]; state: Turn['state']; since: string; said: readonly SaidInTurn[]; first: string; /** When somebody else first wrote into it after them. */ other: string | null };

/** After a restart it takes a moment until the turn goes on. */
const GOES_ON = 2 * MINUTE;
const PAGE = /^\[front-desk (W\d{1,9})\]/;
const WORKS = ['preparing', 'starting', 'running'];
/** So much of an answer goes, and so much of all turns in one call, with room for the rest of it. */
const [LAST_MOST, ROOM, SHORT] = [20_000, CALL_MOST * 0.9, 10_000];

const cut = (text: string, most: number) => text.length <= most ? text : `${text.slice(0, most - 1)}\u2026`.toWellFormed();
const shown = (text: string, most: number) => { const said = cut(blackedOut(text).toWellFormed(), most); return said.trim() === '' ? '\u2026' : said; };

function saidBy(one: Message, brought: ReadonlySet<string>): SaidInTurn | null {
  const mark = one.by === 'program' ? undefined : PAGE.exec(one.text)?.[1];
  const its = { id: one.id, at: one.at };
  if (mark !== undefined) return brought.has(sumOf(one.text)) ? { ...its, by: 'page', mark, text: null } : null;
  if (isFromMaya(one)) return { ...its, by: 'maya', mark: null, text: shown(one.text, THERE_MOST.text) };
  return isTyped(one) ? { ...its, by: 'typed', mark: null, text: shown(one.text, THERE_MOST.text) } : null;
}
function stateOf(run: Run, asks: boolean, now: string): Pick<Turn, 'state' | 'since'> {
  const ended = run.completed ?? run.requested;
  if (run.status === 'queued') return { state: run.isHeld ? 'held' : 'waits', since: run.requested };
  if (run.status === 'cancelled') return { state: 'cancelled', since: ended };
  if (run.status === 'completed') return { state: 'ended', since: ended };
  const since = run.started ?? run.requested;
  if (run.status === 'waiting' || (asks && WORKS.includes(run.status))) return { state: 'asks', since };
  if (WORKS.includes(run.status) || between(ended, now) < GOES_ON) return { state: 'works', since };
  return { state: 'stopped', since: ended };
}

/**
 * The last turns in which the person said something, the oldest first. A turn that was cut counts together with those that go on from it.
 * `brought`: the letters that this computer has brought, by the sum of each.
 */
export function heardIn({ runs, said }: History, { brought, answered, asks, now, most }: { brought: ReadonlySet<string>; answered: readonly Answered[]; asks: boolean; now: string; most: number }): { turns: Heard[]; earlier: boolean } {
  const byId = new Map(runs.map((one) => [one.id, one]));
  const goesOn = new Set(runs.map(({ from }) => from));
  const into = new Map<string, Message[]>();
  for (const one of said) if (one.run !== null) into.set(one.run, [...into.get(one.run) ?? [], one]);
  const turns: Heard[] = [];
  let earlier = false;
  for (const head of runs.toReversed()) {
    if (goesOn.has(head.id)) continue;
    const chain: Run[] = [];
    for (let run: Run | undefined = head; run && !chain.includes(run); run = run.from === null ? undefined : byId.get(run.from)) chain.unshift(run);
    const all = chain.flatMap(({ id }) => into.get(id) ?? []).toSorted((one, other) => one.at.localeCompare(other.at) || one.id.localeCompare(other.id));
    const theirs = [
      ...all.flatMap((one) => saidBy(one, brought) ?? []),
      ...answered.filter(({ turn }) => chain.some(({ id }) => id === turn)).map((one): SaidInTurn => ({ id: `answered-${one.mark}`, at: one.at, by: 'page', mark: one.mark, text: null, answered: true })),
    ].toSorted((one, other) => one.at.localeCompare(other.at));
    const first = theirs[0];
    if (!first) continue;
    if (turns.length === most) { earlier = true; break; }
    const other = all.find((one) => one.at > first.at && saidBy(one, brought) === null);
    turns.unshift({ id: (chain[0] as Run).id, runs: chain.map(({ id }) => id), ...stateOf(head, asks, now), said: theirs.slice(0, THERE_MOST.said), first: first.at, other: other?.at ?? null });
  }
  return { turns, earlier };
}

/** What goes to the desk of these turns, with what the agent wrote in them. Nothing leaves here with a key or a password in it. */
export function toldOf({ turns, earlier }: { turns: readonly Heard[]; earlier: boolean }, wrote: readonly Message[]): { turns: Turn[]; earlier: boolean } {
  const written = ({ id, at, text }: Message) => ({ id, at, text: shown(text, LAST_MOST) });
  let all = turns.map(({ id, runs, state, since, said, first, other }): Turn => {
    const its = wrote.filter((one) => one.run !== null && runs.includes(one.run) && one.text.trim() !== '').toSorted((one, two) => one.at.localeCompare(two.at) || one.id.localeCompare(two.id));
    const last = state === 'ended' ? its.at(-1) : undefined;
    const before = last && other !== null ? its.findLast((one) => one.at >= first && one.at < other) : undefined;
    return { id, state, since, said, last: last ? written(last) : null, before: before && before.id !== last?.id ? written(before) : null };
  });
  const size = () => new TextEncoder().encode(JSON.stringify(all)).length;
  let cutOff = earlier;
  while (all.length > 1 && size() > ROOM) { all = all.slice(1); cutOff = true; }
  if (size() > ROOM) all = all.map((one) => ({ ...one, said: one.said.map((each) => each.text === null ? each : { ...each, text: cut(each.text, SHORT) }) }));
  return { turns: all, earlier: cutOff };
}
