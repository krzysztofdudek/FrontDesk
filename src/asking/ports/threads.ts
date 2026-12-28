import type { Listed, To } from '../domain/letters.ts';
import type { ThreadTalk } from '../domain/talk.ts';
import type { Turn } from '../domain/turn.ts';

/** The threads of this computer, as the program that runs the agents keeps them. */
export type Threads = {
  /** Whether a letter could be handed in: what it keeps can be read, and it answers when it is called. */
  answers(): Promise<'yes' | 'could not ask'>;
  /** The turn in which this thread is now, with what was said up to `before` milliseconds ahead of it. Null without such a thread or turn. */
  turn(thread: string, before: number): Promise<Turn | null | 'could not ask'>;
  /** What was said in the turns that have ended since this moment, the oldest first, in every thread with this title that nobody else started, open or closed. */
  talk(title: string, since: string): Promise<ThreadTalk | 'could not ask'>;
  /** This thread, also when it is closed, and all with the same title that a letter could go to in its place. */
  named(to: To): Promise<readonly Listed[] | 'could not ask'>;
  /** The messages there that begin with these words, whole, also one whose turn is still to come. Without a thread: those of all, also of one that was put away. */
  holds(thread: string | null, beginning: string): Promise<readonly string[] | 'could not ask'>;
  /** Hands a message in there. A thread that is at work gets it as its next turn. After 'could not ask' nobody knows whether it arrived. */
  write(thread: string, text: string): Promise<'written' | 'refused' | 'could not ask'>;
};
