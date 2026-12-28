import type { Said, Turn } from '../../../src/asking/domain/turn.ts';
import type { Threads } from '../../../src/asking/ports/threads.ts';
import type { Facts } from '../../../src/asking/offers.ts';
import { makeThreads } from '../../things/threads.ts';

/** A turn as somebody invents it: what was said so many milliseconds before it began stands in `earlier`. */
export type InventedTurn = Omit<Turn, 'around' | 'gaveAway'> & { around: readonly Said[]; earlier: readonly (Said & { ago: number })[] };
/** `null` in place of the turns: whoever keeps them does not answer. */
export const invented = (turns: ReadonlyMap<string, InventedTurn> | null, program = makeThreads()): Threads => ({
  answers: async () => turns === null || program.silent ? 'could not ask' : 'yes',
  async turn(thread, before) {
    if (turns === null || program.silent) return 'could not ask';
    const its = turns.get(thread);
    if (!its) return null;
    const { earlier, around, ...turn } = its;
    const near = earlier.filter(({ ago }) => ago <= before).map(({ by, text }) => ({ by, text }));
    return { ...turn, around: [...around, ...near, ...turn.said], gaveAway: around };
  },
  async named({ id, title }) { return program.silent ? 'could not ask' : program.all.filter((one) => one.id === id || one.title === title).map(({ got: _, turns: __, now: ___, later: ____, kept: _k, runs: _r, said: _s, wrote: _w, answered: _a, ...one }) => { const isOpen = one.isOpen && !program.gone.has(one.project); return { ...one, isOpen, asks: isOpen && one.asks }; }); },
  async gaveAway(thread) { return turns === null || program.silent ? 'could not ask' : turns.get(thread)?.around ?? []; },
  async talk(title, since) {
    if (turns === null || program.silent || program.closedTalk) return 'could not ask';
    const own = program.all.filter((one) => one.isOwn && one.title === title);
    return { turns: own.flatMap((one) => one.turns.filter(({ ended }) => ended >= since)).toSorted((one, other) => one.ended.localeCompare(other.ended)), running: own.flatMap(({ now }) => now ? [now] : []) };
  },
  async holds(thread, beginning) { return program.silent ? 'could not ask' : program.all.filter((one) => thread === null || one.id === thread).flatMap((one) => one.got.filter((text) => text.startsWith(beginning))); },
  async write(thread, text) {
    const [its, how] = [program.all.find((one) => one.id === thread), program.next];
    program.next = null;
    if (!its || how === 'refuses') return 'refused';
    if (how !== 'drops') program.hands(its, text);
    return how === null ? 'written' : 'could not ask';
  },
  async environment() { return program.silent ? 'could not ask' : program.environment; },
  async facts(only) {
    if (only === null) program.lists += 1;
    return program.silent ? 'could not ask' : program.all.filter((one) => only === null || one.id === only.id || one.title === only.title).map((one): Facts => ({
      id: one.id, title: one.title, projectId: one.project, project: program.gone.has(one.project) ? null : one.project, since: one.since, group: null,
      isStarted: !one.isOwn, isSettled: !one.isOpen, snoozedUntil: null, isArchived: false, isDeleted: false, isProjectGone: program.gone.has(one.project), moved: null,
      working: one.runs.find(({ status }) => ['preparing', 'starting', 'running', 'waiting'].includes(status))?.started ?? null, asks: one.asks, ...one.kept,
    }));
  },
  async talked(threads) { return program.silent ? 'could not ask' : new Map(threads.map((thread) => [thread, program.all.find((one) => one.id === thread)?.said.filter(({ by, text }) => by === 'person' || text.includes('[maya] ')) ?? []])); },
  async history(thread) { const its = program.all.find((one) => one.id === thread); return program.silent ? 'could not ask' : { runs: its?.runs.filter(({ status }) => status !== 'rolled_back') ?? [], said: its?.said ?? [] }; },
  async wrote(runs) { return program.silent ? 'could not ask' : program.all.flatMap((one) => one.wrote.filter(({ run }) => run !== null && runs.includes(run))); },
  async standing(thread) { const its = program.all.find((one) => one.id === thread); return program.silent ? 'could not ask' : { asks: its?.asks ?? false, run: its?.runs.findLast(({ status }) => status !== 'queued' && status !== 'cancelled')?.id ?? null }; },
  async answeredWith(thread, beginning) { return program.silent ? 'could not ask' : program.all.find((one) => one.id === thread)?.answered.find(({ text }) => text.startsWith(beginning))?.turn ?? null; },
  async send(thread, text) {
    const [its, how] = [program.all.find((one) => one.id === thread), program.next];
    program.next = null;
    if (!its || how === 'refuses') return 'refused';
    if (how === 'drops') return 'could not ask';
    const last = its.runs.at(-1);
    if (how === 'asks') its.asks = true;
    if (its.asks) { its.answered.push({ turn: last?.id ?? '', text }); its.asks = false; return { is: 'answered' }; }
    const isBusy = its.runs.some(({ status }) => status === 'running' || status === 'queued');
    const at = its.since;
    const run = program.runs(its, { id: `${its.id} turn ${its.runs.length}`, status: isBusy ? 'queued' : 'running' }, at);
    program.writes(its, 'said', run.id, at, text, 'command');
    program.hands(its, text);
    return how === 'loses' ? 'could not ask' : { is: isBusy ? 'queued' : 'started', run: run.id };
  },
});
