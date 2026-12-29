import { isOwn, mayAnswer, maySee, whoseOf, type Seer } from '../../people/offers.ts';
import type { Asked } from '../../questions/offers.ts';
import { isMoment } from '../../shared/domain/moment.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { answerNamed, nextLetter, placedIn, UNTIL_THERE } from '../domain/book.ts';
import { isAskedBack } from '../domain/state.ts';
import { sweep, type Answers } from './give.ts';

/** "Not now". The question stays where it is, and whoever asked goes on with the rest. `tells`: there is a thread that can hear of it. */
export async function putOff(answers: Answers, who: Seer, question: Asked | null, until: string, { now, tells }: { now: string; tells: boolean }): Promise<Result<null>> {
  if (!question || !maySee(who, question)) return refuse('gone');
  if (until !== UNTIL_THERE && !(isMoment(until) && until > now)) return refuse('bad-call');
  const [person, { item, shown: { text: title } }] = [whoseOf(who, question), question];
  return answers.decide((book) => {
    if (book.later.some((one) => one.person === person && one.item === item && one.until === until)) return done([]);
    /** Whoever only reads a question puts it off for themselves alone. */
    return done([{ kind: 'later', at: now, person, item, title, until }, ...tells && mayAnswer(who, question) ? [{ kind: 'later-told', at: now, person, item, n: nextLetter(book, item) } as const] : []]);
  });
}
export const bringBack = (answers: Answers, who: Seer, question: Asked, now: string): Promise<Result<null>> => answers.add({ kind: 'now', at: now, person: whoseOf(who, question), item: question.item });

/** The person has seen why an answer did not count, so its question stands open again. */
export async function open(answers: Answers, who: Seer, id: string, now: string): Promise<Result<null>> {
  const one = answerNamed(answers.book, id);
  if (!one || !isOwn(who, one.person)) return refuse('unknown-answer');
  const came = await answers.add({ kind: 'opened', at: now, person: one.person, id });
  if (came.ok) await sweep(answers);
  return came;
}

/** "Nothing more to say", to a question that waits again because of what was said beside the answer. Nothing is answered anew, and whoever asked hears that the answer stands. */
export async function standBy(answers: Answers, who: Seer, id: string, shown: number, question: (item: string) => Asked | null, now: string): Promise<Result<null>> {
  return answers.decide((book) => {
    const one = answerNamed(book, id);
    if (!one || !isOwn(who, one.person)) return refuse('unknown-answer');
    if (one.way.over === 'closed') return done([]);
    if (placedIn(book, one.text.item).some((other) => other.by !== null && other.one.id === id)) return refuse('answered');
    const asked = question(one.text.item);
    if (!asked || !mayAnswer(who, asked) || !isAskedBack(one.way)) return refuse('gone');
    if (asked.print !== one.text.print || one.way.replies.length > shown) return refuse('changed');
    return done([{ kind: 'clear', at: now, person: one.person, id, n: nextLetter(book, one.text.item), stands: true }]);
  });
}
