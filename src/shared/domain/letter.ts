import { later, MINUTE } from './moment.ts';
import type { Thread } from './thread.ts';

/**
 * How far something has come that has to stand in a thread once. `begun` is written down before anybody writes into the thread,
 * so whoever finds it later looks there first. `by` is the program on that computer that has it, and nobody else may write it. `lost` says since when nobody finds a thread for it, `read` when its agent began on it,
 * and `doubt` why the computer that carries it does not call it signed.
 * `taken-back`: its person took it back before anybody began. `moved`: its thread is on another computer now, which `on` and `thread` name, so it waits like one without a thread.
 */
export type Post = { state: 'waits' | 'begun' | 'ended' | 'taken-back'; at: string; on: string | null; by: string | null; thread: Thread | null; lost: string | null; read: string | null; doubt: string | null };
export const BECAME = ['begun', 'ended', 'read', 'no-thread', 'released', 'taken-back', 'moved'] as const;
/** No thread is open for it. */
export const NOWHERE = 'no-thread' satisfies (typeof BECAME)[number];
export type Became = { became: (typeof BECAME)[number]; at: string; on: string | null; by: string | null; thread: Thread | null; doubt: string | null };

export const posted = (at: string): Post => ({ state: 'waits', at, on: null, by: null, thread: null, lost: null, read: null, doubt: null });
/** What says that a computer lets go of a letter that it began, so that it is written after all. */
export const letGo = (at: string, on: string | null): Became => ({ became: 'released', at, on, by: null, thread: null, doubt: null });
/** Who has it, when somebody else than this one began to write it. */
export const holderOf = ({ state, at, on, by, thread }: Post, who: Pick<Became, 'on' | 'by'>) =>
  state !== 'begun' || on === null || by === null || (on === who.on && by === who.by) ? null : { on, by, since: at, thread };
/** So long after a computer began to write it into the thread somebody hears that nothing has come of it. */
const UNHEARD_MS = MINUTE;
/** Nobody can tell whether it stands in the thread, until that computer has looked there. */
export const isUnheard = ({ state, at }: Post, now: string) => state === 'begun' && later(at, UNHEARD_MS) <= now;
/** Where one stands that has not arrived, as its computer hears of it. */
export const wayOf = ({ state, at, on, by, thread }: Post) => ({ state: state === 'begun' ? 'begun' : 'waits', at, on, by, thread } as const);
/** Why a letter that nobody can write lies here, and since when. */
export const unwritten = ({ lost }: Post) => lost === null ? null : { why: 'no-thread', since: lost } as const;
/** Whether it waits because its thread is on another computer. `on` and `thread` then say where. */
export const isMoved = ({ lost, on, by }: Post) => lost !== null && on !== null && by === null;
/** The next step, or the same one when this says nothing new: what comes late or twice takes nothing back. */
export function moved(post: Post, { became, at, on, by, thread, doubt }: Became): Post {
  const { state } = post;
  switch (became) {
    case 'begun': return state === 'waits' ? { ...post, state: 'begun', at, on, by, thread, lost: null, doubt } : post;
    case 'ended': return state === 'begun' ? { ...post, state: 'ended', at, on, by, thread: thread ?? post.thread } : post;
    case 'read': return state === 'ended' && post.read === null ? { ...post, read: at } : post;
    case 'no-thread': return (state === 'waits' || state === 'begun') && post.lost === null ? { ...post, state: 'waits', lost: at } : post;
    case 'released': return state === 'begun' ? { ...post, state: 'waits', at, on: null, by: null, thread: null } : post;
    case 'taken-back': return state === 'waits' ? { ...post, state: 'taken-back', at } : post;
    case 'moved': return (state === 'waits' || state === 'begun') && !(isMoved(post) && post.on === on && post.thread?.id === thread?.id) ? { ...post, state: 'waits', at, on, by: null, thread, lost: at } : post;
  }
}
