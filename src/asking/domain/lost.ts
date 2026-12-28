import type { ReplyTo } from '../../questions/offers.ts';
import { HOUR, later } from '../../shared/domain/moment.ts';
import type { WentBack } from '../../shared/domain/went-back.ts';
import type { Line } from './asked.ts';

/** What this computer had since the copy to which its desk went back, and the desk has no more. `used`: for what the answer was used up here. */
export type Lost = { kind: 'question'; item: string } | { kind: 'answer'; mark: string; used: string | null };
/** What stands in the files of this computer about one question around that time. `thread`: the one that asked it last, or null when none did. */
export type Around = { item: string; thread: { id: string; title: string } | null; isAsked: boolean; marks: ReadonlyMap<string, string | null> };

/** The two clocks may differ, so it looks from an hour before the copy to an hour after the return. The desk says itself what it still has. */
const APART = HOUR;
const isOfAnAnswer = (mark: string) => /^[1-9]\d*\/\d+$/.test(mark);

/** What was asked, seen and used here around that time, by the number of the question. */
export function sinceTheCopy(lines: readonly Line[], desk: string, { at, copy }: WentBack): readonly Around[] {
  const [from, until] = [later(copy, -APART), later(at, APART)];
  const threads = new Map(lines.flatMap((line) => line.kind === 'asked' && line.desk === desk ? [[line.item, line.thread] as const] : []));
  const all = new Map<string, { isAsked: boolean; marks: Map<string, string | null> }>();
  for (const line of lines) {
    if (!('desk' in line) || line.desk !== desk || line.at < from || line.at > until) continue;
    if (line.kind !== 'asked' && !isOfAnAnswer(line.mark)) continue;
    const item = 'item' in line ? line.item : line.mark.split('/')[0] as string;
    /** The desk says nothing here of a question of another area, so only what was surely taken after the copy counts as lost. */
    if (!threads.has(item) && line.at < copy) continue;
    const its = all.get(item) ?? { isAsked: false, marks: new Map() };
    all.set(item, its);
    if (line.kind === 'asked') its.isAsked = true; else its.marks.set(line.mark, line.kind === 'used' ? line.what : its.marks.get(line.mark) ?? null);
  }
  return [...all].map(([item, its]) => ({ item, thread: threads.get(item) ?? null, ...its }));
}
/** What of it the desk has no more. `there`: what it shows of the question now, or null when it has none of this number. */
export function lostOf({ item, isAsked, marks }: Around, there: Pick<ReplyTo<'show'>, 'answers'> | null, { at }: WentBack): readonly Lost[] {
  const isLost = (mark: string, used: string | null) => {
    const one = there?.answers.find((answer) => answer.mark === mark);
    return one === undefined || (one.ended?.why === 'taken-back' && one.ended.at === at) || (used !== null && (one.use === null || one.use.at === at));
  };
  return [...there === null && isAsked ? [{ kind: 'question' as const, item }] : [], ...[...marks].flatMap(([mark, used]) => isLost(mark, used) ? [{ kind: 'answer' as const, mark, used }] : [])];
}
