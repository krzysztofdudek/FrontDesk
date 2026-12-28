import { isWhole, KINDS, type Asked, type ReplyTo } from '../../questions/offers.ts';
import { MINUTE } from '../../shared/domain/moment.ts';
import { askedAs, type Line } from './asked.ts';
import type { Own } from './judged.ts';

/** A question that nobody has decided, as the desk lists it. */
export type Open = ReplyTo<'list'>['questions'][number];
/** An answer can be taken back, and then its question waits again. */
export const LOOKS_AGAIN = 10 * MINUTE;
/** Whether a question out of the list of the desk reads as this computer asked it last, or null when it did not ask it. The list does not name the kind, and there are few. */
export function isAsAsked(lines: readonly Line[], { item, asks, for: whom, project, since, shown }: Pick<Asked, 'asks' | 'for' | 'project' | 'since' | 'shown'> & { item: number }, { desk, area }: Pick<Own, 'desk' | 'area'>): boolean | null {
  const its = { desk: String(desk), item: String(item) };
  const print = askedAs(lines, its);
  return print === null ? null : area !== null && KINDS.some((kind) => isWhole({ ...its, area, project, kind, print, since, asks, for: whom, shown }));
}
