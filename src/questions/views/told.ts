import { isComputer, isOfArea, type Seer } from '../../people/offers.ts';
import type { Refusal } from '../../shared/domain/result.ts';
import { wayOf } from '../../shared/domain/letter.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import { isInCopy, saysOf, type WentBackLine } from '../../shared/domain/went-back.ts';
import { closingOf, isEndedByReturn, type Question } from '../domain/book.ts';
import { FORM, REFUSALS, type Answer, type Asked, type Letter, type Refused, type ReplyTo } from '../forms/wire.ts';

/** What stands in a refusal beside its word: the place that does not fit, the files that are not here yet, or who has the letter. */
export type Why = { at?: string; why?: Refused['why']; files?: readonly string[]; holder?: Refused['holder'] };
const OK = { form: FORM, ok: true } as const;

/** The answer to a call of a computer. Nobody else gets one. */
export function toldTo<Said extends object>(who: Seer, came: { ok: true; value: Said } | (Refusal & Why)): (typeof OK & Said) | Refused | null {
  if (!isComputer(who)) return null;
  if (came.ok) return { ...OK, ...came.value };
  const { refused, at = null, why = null, files = [], holder = null } = came;
  const [word, place] = refused.split(':');
  return { form: FORM, ok: false, refused: REFUSALS.find((one) => one === word) ?? 'no-disk', at: place ?? at, why: place === undefined ? why : 'kind', files, holder };
}

/** How many questions wait in the area of this computer. */
export const countFor = (who: Seer, waits: readonly Question[]): number => waits.filter(({ asked }) => isOfArea(who, asked.area)).length;
const lineOf = ({ item, project, kind, since, asks, shown }: Asked) => ({ item: Number(item), project, kind, short: shown.short, text: shown.text, since, asks, was: shown.was });
type Listed = ReplyTo<'list'>['questions'][number];
/** What the answers say of a question that nobody has decided. */
export type Beside = Pick<Listed, 'put_off' | 'answered_back'>;
/** The questions that nobody has decided, by their numbers, of one project or of one thread when somebody asks for that. */
export const listFor = (who: Seer, all: readonly Question[], { project, thread, after }: { project: string | null; thread: string | null; after: number | null }, besideOf: (asked: Asked) => Beside): readonly Listed[] => all
  .filter((one) => isOfArea(who, one.asked.area) && (project === null || one.asked.project === project) && (thread === null || one.thread?.id === thread) && (after === null || Number(one.asked.item) > after))
  .toSorted((one, other) => Number(one.asked.item) - Number(other.asked.item))
  .map(({ asked, thread: from }) => ({ item: Number(asked.item), project: asked.project, asks: asked.asks, for: asked.for, since: asked.since, thread: from, shown: asked.shown, state: sumOf(asked.print), ...besideOf(asked) }));
/** The letters that say to askers on this computer that somebody else closed their question. `answerOf` gives the answer that was cited. */
export const closingsFor = (who: Seer, all: Iterable<Question>, answerOf: (mark: string) => Answer | null, back: WentBackLine | null): readonly Letter[] => [...all].flatMap(({ asked, on, thread, ended }): Letter[] => {
  if (!isOfArea(who, asked.area) || on !== who.computer || thread === null || !ended?.post || ended.post.state === 'ended') return [];
  return [{ kind: 'closed', mark: closingOf(asked.item), at: ended.at, to: thread, way: wayOf(ended.post), item: Number(asked.item), title: asked.shown.text, why: ended.why, quotes: ended.cites === null ? ended.quotes : null, cites: ended.cites === null ? null : answerOf(ended.cites), ...isEndedByReturn(ended) ? saysOf(back) : {} }];
});
/** The answer that ended a question as it reads now, or null while it waits. */
const lastOf = (asked: Asked, answers: ReplyTo<'show'>['answers']) => answers.findLast(({ ended, question }) => ended === null && question.print === asked.print) ?? null;
/** One question with everything that became of it, whoever of this area asked it. */
export function wholeFor(who: Seer, { asked, thread, ended }: Question, answers: ReplyTo<'show'>['answers'], back: WentBackLine | null): Omit<ReplyTo<'show'>, 'form' | 'ok'> | null {
  const last = lastOf(asked, answers);
  return !isOfArea(who, asked.area) ? null : {
    question: asked, thread, answers, ...saysOf(back), ...isInCopy(back, asked.item) ? { question_went_back: true as const } : {},
    /** An answer that was given after the coordinator had closed it is the one that counts. */
    ended: ended && !(ended.cites !== null && last && last.at > ended.at) ? { at: ended.at, why: ended.cites !== null ? 'answered-before' : ended.quotes === null ? 'withdrawn' : 'settled-in-a-chat', says: ended.why, quotes: ended.quotes, cites: ended.cites === null ? null : Number(ended.cites.split('/')[0]) } : last && { at: last.at, why: 'answered', says: null, quotes: null, cites: null },
  };
}
const FOUND_MOST = 20;
type Short = ReplyTo<'find'>['found'][number]['answered'];
/** The questions of this area in which each of these words stands, in the question or in its answer, the newest first. `before` goes on behind the last one that came. */
export function foundFor(who: Seer, all: Iterable<Question>, { words, before }: { words: string; before: number | null }, answerTo: (item: string) => Short): Omit<ReplyTo<'find'>, 'form' | 'ok'> {
  const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
  const found: Omit<ReplyTo<'find'>, 'form' | 'ok'>['found'][number][] = [];
  for (const { asked } of [...all].filter((one) => isOfArea(who, one.asked.area)).toSorted((one, other) => Number(other.asked.item) - Number(one.asked.item))) {
    if (before !== null && Number(asked.item) >= before) continue;
    const answered = answerTo(asked.item);
    const { item, project, shown: { short, text, context, details, options, agree, steps, was } } = asked;
    const all = [item, was, project, short, text, context, details, ...options.map(({ choice }) => choice), agree?.text, ...steps.map((step) => step.text), answered?.choice, answered?.words].filter(Boolean).join('\n').toLowerCase();
    if (!wanted.every((word) => all.includes(word))) continue;
    if (found.length === FOUND_MOST) return { found, more: true };
    found.push({ ...lineOf(asked), answered });
  }
  return { found, more: false };
}
