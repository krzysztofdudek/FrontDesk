import type { Came, Listed } from '../forms/settings.ts';
import type { Change } from '../domain/settings.ts';
import type { Sent, Told } from '../domain/standing.ts';

export type Answered = Told | 'could not ask';
/** What became of an act. `could not ask` says nothing about it: it may have been done, and the answer was lost. */
export type Acted = 'done' | { refused: string } | 'could not ask';
/** The queue for heavy jobs, which knows the computers. Only a question says how they stand, after an act too. `set` with `tries` changes nothing and says what would follow, and `tryAll` says it of several as one change. */
export type EngineRoom = { ask(): Promise<Answered>; act(act: Sent): Promise<Acted>; settings(): Promise<Listed | 'could not ask'>; set(change: Change, tries: boolean): Promise<Came | 'could not ask'>; tryAll(changes: readonly Change[]): Promise<Came | 'could not ask'> };
