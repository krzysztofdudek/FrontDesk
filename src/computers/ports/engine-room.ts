import type { Sent, Told } from '../domain/standing.ts';

export type Answered = Told | 'could not ask';
/** What became of an act. `could not ask` says nothing about it: it may have been done, and the answer was lost. */
export type Acted = 'done' | { refused: string } | 'could not ask';
/** The queue for heavy jobs, which knows the computers. Only a question says how they stand, after an act too. */
export type EngineRoom = { ask(): Promise<Answered>; act(act: Sent): Promise<Acted> };
