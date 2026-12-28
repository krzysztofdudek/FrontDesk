import { mayAnswer, maySee, type Seer } from '../../people/offers.ts';
import type { Asked } from '../../questions/offers.ts';
import { isMoment } from '../../shared/domain/moment.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { answerIn, nextLetter, UNTIL_THERE } from '../domain/book.ts';
import { sweep, type Answers } from './give.ts';

/** "Not now". The question stays where it is, and whoever asked goes on with the rest. `tells`: there is a thread that can hear of it. */
export async function putOff(answers: Answers, who: Seer, question: Asked | null, until: string, { now, tells }: { now: string; tells: boolean }): Promise<Result<null>> {
  if (!question || !maySee(who, question)) return refuse('gone');
  if (until !== UNTIL_THERE && !(isMoment(until) && until > now)) return refuse('bad-call');
  const [person, { item, shown: { text: title } }] = [who.name ?? '', question];
  return answers.decide((book) => {
    if (book.later.some((one) => one.person === person && one.item === item && one.until === until)) return done([]);
    /** Whoever only reads a question puts it off for themselves alone. */
    return done([{ kind: 'later', at: now, person, item, title, until }, ...tells && mayAnswer(who, question) ? [{ kind: 'later-told', at: now, person, item, n: nextLetter(book, item) } as const] : []]);
  });
}
export const bringBack = (answers: Answers, who: Seer, item: string, now: string): Promise<Result<null>> => answers.add({ kind: 'now', at: now, person: who.name ?? '', item });

/** The person has seen why an answer did not count, so its question stands open again. */
export async function open(answers: Answers, who: Seer, id: string, now: string): Promise<Result<null>> {
  const person = who.name ?? '';
  if (!answerIn(answers.book, person, id)) return refuse('unknown-answer');
  const came = await answers.add({ kind: 'opened', at: now, person, id });
  if (came.ok) await sweep(answers);
  return came;
}
