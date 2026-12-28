import { needsFinger as fingerFor } from '../../shared/both/answers.js';
import { printOf as printFrom, printText } from '../../shared/both/signed.js';
import { sumOf } from '../../shared/domain/sum.ts';
import type { Asked } from '../forms/wire.ts';

/** The print that a question must have, worked out from all that a person sees of it. */
export const printOf = (one: Omit<Asked, 'print'>) => printFrom(sumOf(printText(one)));
export const printed = (one: Omit<Asked, 'print'>): Asked => ({ ...one, print: printOf(one) });
/** Whether nobody changed it since its print was made. Something that no print can cover was never a question. */
export function isWhole(one: Asked): boolean {
  try { return one.print === printOf(one); } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}

export const needsFinger = (one: Pick<Asked, 'kind' | 'shown'>): boolean => fingerFor(one);
/** Where work has stopped, then the heavier, then the older. */
export const inOrder = (items: readonly Asked[]) => items.toSorted((a, b) => Number(b.shown.stands !== null) - Number(a.shown.stands !== null) || b.shown.weight - a.shown.weight || a.since.localeCompare(b.since) || Number(a.item) - Number(b.item));
