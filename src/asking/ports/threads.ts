import type { Listed, To } from '../domain/letters.ts';
import type { Facts, Message } from '../domain/listed.ts';
import type { History } from '../domain/talking.ts';
import type { ThreadTalk } from '../domain/talk.ts';
import type { Said, Turn } from '../domain/turn.ts';

/** The threads of this computer, as the program that runs the agents keeps them. */
export type Threads = {
  /** Whether a letter could be handed in: what it keeps can be read, and it answers when it is called. */
  answers(): Promise<'yes' | 'could not ask'>;
  /** The turn in which this thread is now, with what was said up to `before` milliseconds ahead of it. Null without such a thread or turn. */
  turn(thread: string, before: number): Promise<Turn | null | 'could not ask'>;
  /** What stood in the turns of this thread that gave work away whose results came into a later turn, since this moment. */
  gaveAway(thread: string, since: string): Promise<readonly Said[] | 'could not ask'>;
  /** What was said in the turns that have ended since this moment, the oldest first, in every thread with this title that nobody else started, open or closed. */
  talk(title: string, since: string): Promise<ThreadTalk | 'could not ask'>;
  /** This thread, also when it is closed, and all with the same title that a letter could go to in its place. */
  named(to: To): Promise<readonly Listed[] | 'could not ask'>;
  /** The messages there that begin with these words, whole, also one whose turn is still to come. Without a thread: those of all, also of one that was put away. */
  holds(thread: string | null, beginning: string): Promise<readonly string[] | 'could not ask'>;
  /** Hands a message in there. A thread that is at work gets it as its next turn. After 'could not ask' nobody knows whether it arrived. */
  write(thread: string, text: string): Promise<'written' | 'refused' | 'could not ask'>;
  /** The name that T3 gave this computer. */
  environment(): Promise<string | 'could not ask'>;
  /** All threads that are kept here, or this one and all with its title. It starts no program. */
  facts(only: { id: string | null; title: string } | null): Promise<readonly Facts[] | 'could not ask'>;
  /** Of each of these threads what was lately written there that a person may have said. */
  talked(threads: readonly string[]): Promise<ReadonlyMap<string, readonly Message[]> | 'could not ask'>;
  /** All turns of a thread, the oldest first, and all that came into them. */
  history(thread: string): Promise<History | 'could not ask'>;
  /** What the agent wrote in these turns. */
  wrote(runs: readonly string[]): Promise<readonly Message[] | 'could not ask'>;
  /** Whether it asks something in its own window now, and which turn is its latest. */
  standing(thread: string): Promise<{ asks: boolean; run: string | null } | 'could not ask'>;
  /** The turn whose question was answered with a text that begins so, or null. */
  answeredWith(thread: string, beginning: string): Promise<string | null | 'could not ask'>;
  /** Hands a message in there and says what T3 did with it. A thread that waits for an answer takes it as that. */
  send(thread: string, text: string): Promise<{ is: 'queued' | 'started'; run: string | null } | { is: 'answered' } | 'refused' | 'could not ask'>;
};
