import { CALL_MOST, THERE_MOST, type CallOf } from '../../questions/offers.ts';
import { latest } from '../../shared/domain/moment.ts';
import { readFrom, talkOf, worksForThem } from '../domain/talk.ts';
import type { Threads } from '../ports/threads.ts';
import type { Free, Heard } from './call.ts';

type Said = CallOf<'talk'>['said'][number];
/** What a carrier knows of the talk since its start: what it has brought, by its names, and until when it has read. */
export type Listened = { brought: Set<string>; read: string | null };
export const nothingHeard = (): Listened => ({ brought: new Set(), read: null });
type Hearing = {
  threads: Pick<Threads, 'talk'>;
  /** The whole title of the thread, out of `computer.json`. */
  title: string;
  /** Until when the desk has the talk, or null when it has nothing of it. */
  known: string | null;
  /** The letters that this computer has brought, by the sum of each. */
  brought: ReadonlySet<string>;
  now: string;
  tells(said: Free<'talk'>): Promise<Heard<unknown>>;
};

/** A call takes only so many things, and only so much. */
function parts(all: readonly Said[]): Said[][] {
  const [out, room] = [[] as Said[][], CALL_MOST * 0.9];
  let size = Infinity;
  for (const one of all) {
    const its = new TextEncoder().encode(JSON.stringify(one)).length;
    if (size + its > room || (out.at(-1)?.length ?? 0) >= THERE_MOST.said) { out.push([]); size = 0; }
    out.at(-1)?.push(one);
    size += its;
  }
  return out;
}

/** Reads what was said in the thread of the coordinator and brings it to the desk, in its order. What does not arrive there is brought with the next round. Gives whether a turn goes on there in which the person wrote. */
export async function hear({ threads, title, known, brought, now, tells }: Hearing, heard: Listened): Promise<{ works: boolean } | 'could not ask'> {
  const talk = await threads.talk(title, readFrom(known, heard.read, now));
  if (talk === 'could not ask') return talk;
  const works = worksForThem(talk, brought);
  const more = talkOf(talk.turns, brought, now, THERE_MOST).filter(({ id }) => !heard.brought.has(id));
  for (const some of parts(more)) {
    if (!(await tells({ said: some })).ok) return { works };
    for (const { id } of some) heard.brought.add(id);
  }
  heard.read = talk.turns.reduce((last, { ended }) => latest(last, ended), heard.read ?? '') || null;
  return { works };
}
