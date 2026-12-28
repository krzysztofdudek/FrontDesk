import type { Said, Turn } from '../../../src/asking/domain/turn.ts';
import type { Threads } from '../../../src/asking/ports/threads.ts';
import { makeThreads } from '../../things/threads.ts';

/** A turn as somebody invents it: what was said so many milliseconds before it began stands in `earlier`. */
export type InventedTurn = Omit<Turn, 'around'> & { around: readonly Said[]; earlier: readonly (Said & { ago: number })[] };
/** `null` in place of the turns: whoever keeps them does not answer. */
export const invented = (turns: ReadonlyMap<string, InventedTurn> | null, program = makeThreads()): Threads => ({
  answers: async () => turns === null || program.silent ? 'could not ask' : 'yes',
  async turn(thread, before) {
    if (turns === null || program.silent) return 'could not ask';
    const its = turns.get(thread);
    if (!its) return null;
    const { earlier, around, ...turn } = its;
    const near = earlier.filter(({ ago }) => ago <= before).map(({ by, text }) => ({ by, text }));
    return { ...turn, around: [...around, ...near, ...turn.said] };
  },
  async named({ id, title }) { return program.silent ? 'could not ask' : program.all.filter((one) => one.id === id || one.title === title).map(({ got: _, turns: __, now: ___, later: ____, ...one }) => { const isOpen = one.isOpen && !program.gone.has(one.project); return { ...one, isOpen, asks: isOpen && one.asks }; }); },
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
});
