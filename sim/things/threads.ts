import type { EndedTurn, Listed, Said } from '../../src/asking/offers.ts';

type Kept = { -readonly [Name in keyof Listed]: Listed[Name] } & { /** Every message that was handed in there, in its order. */ got: string[]; /** Its turns that have ended. */ turns: EndedTurn[]; /** What was said so far in the turn that goes on in it. */ now: Said[] | null; /** What waits for its turn. */ later: Said[][] };
/** The program that runs the agents of one computer, with the threads that it lists. */
export function makeThreads() {
  const all: Kept[] = [];
  const program = {
    all,
    /** The projects that somebody took away. Their threads are closed. */
    gone: new Set<string>(),
    /** Somebody starts a thread. */
    opens(one: Pick<Listed, 'id' | 'title'> & Partial<Listed>): Kept { const made = { project: 'returns', isOwn: true, isOpen: true, asks: false, since: '2031-03-10T08:00:00.000Z', got: [], turns: [], now: null, later: [], ...one }; all.push(made); return made; },
    /** Its command hands a message in. The thread begins to work on it, or does so once it has done what it is at. Of whoever handed it in it knows only that it was no person, and whether these very words were handed in before. */
    hands(its: Kept, text: string): void {
      const said: Said[] = [{ by: all.some(({ title, got }) => title === its.title && got.includes(text)) ? 'program' : 'command', text }];
      its.got.push(text);
      if (its.now === null) its.now = said; else its.later.push(said);
    },
    /** The turn that goes on in it is over, and the next one begins. Gives what was said in it. */
    ends(its: Kept): readonly Said[] { const said = its.now ?? []; its.now = its.later.shift() ?? null; return said; },
    /** Nobody can look into it. */
    silent: false,
    /** Nobody can read what was said in a thread, though all else is there. */
    closedTalk: false,
    /** What becomes of the next message: `refuses` keeps it out, `loses` takes it and says nothing, `drops` lets it vanish on the way. */
    next: null as 'refuses' | 'loses' | 'drops' | null,
  };
  return program;
}
export type InventedThreads = ReturnType<typeof makeThreads>;
