import { done, refuse, type Result } from './result.ts';

/** What each call that changed something was, by the name that its computer gave it, with what it was answered. */
export type Calls<Gives> = ReadonlyMap<string, { sum: string; gives: Gives }>;
/** A call by its computer, its name there and the sum of all that it says. */
export type Once = { on: string; id: string; sum: string };

const nameOf = ({ on, id }: Pick<Once, 'on' | 'id'>) => JSON.stringify([on, id]);
/** The answer that this very call got before, or null when it is new. The same name for something else is refused. */
export function before<Gives>(calls: Calls<Gives>, once: Once): Result<{ gives: Gives } | null> {
  const one = calls.get(nameOf(once));
  return one === undefined ? done(null) : one.sum === once.sum ? done({ gives: one.gives }) : refuse('other-call');
}
export const answered = <Gives>(calls: Calls<Gives>, once: Once, gives: Gives): Calls<Gives> => new Map(calls).set(nameOf(once), { sum: once.sum, gives });
