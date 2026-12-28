import { wallOf } from '../../shared/both/hours.js';
import type { Device } from './device.ts';

/** Why somebody is called. `row` names what it is about, as the page names it, and `mark` which wording of it. `alone`: it is no question, so it is never counted together with others. `alarm`: something is broken, and is told together with whatever else is. */
export type Reason = { row: string; mark: string; title: string; text: string; urgent: boolean; alone: boolean; alarm?: true; /** An answer in a talk. A page that is open shows it only in that talk, and there it is read at once, so no page that looks has seen it by looking. */ inTalk?: true; /** The person has answered it before, and the answer did not go out or the agent answered beside it. It counts, and nobody is called for it. */ again?: boolean };
/** `over`: it waits no more. Its notification goes with the next call, and when it comes back it is new. */
export type Called = { row: string; mark: string; over: boolean };
/** One browser of a person that wants to be called, in the zone where it was last open. After a service refused, nobody calls there until the person switches it on again. */
export type Callee = { id: string; to: Device; zone: string; refused: boolean; called: readonly Called[] };
export type Book = readonly Callee[];

export function isZone(zone: unknown): zone is string {
  if (typeof zone !== 'string') return false;
  try { return wallOf(0, zone).year > 0; } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}
const [EVENING, MORNING] = [23, 7];
export function isNight(now: string, zone: string): boolean { const { hour } = wallOf(now, zone); return hour >= EVENING || hour < MORNING; }

/** What a device was not called for yet. */
export const newOf = ({ called }: Callee, reasons: readonly Reason[]): readonly Reason[] => reasons.filter((reason) => !reason.again && !called.some(({ row, mark, over }) => row === reason.row && mark === reason.mark && !over));

const asCalled = ({ row, mark }: Reason): Called => ({ row, mark, over: false });
export const add = (book: Book, { reasons, ...one }: Omit<Callee, 'called' | 'refused'> & { reasons: readonly Reason[] }): Book => [
  /** A browser that has lost its memory comes under another name to the same address. */
  ...book.filter(({ id, to }) => id !== one.id && to.endpoint !== one.to.endpoint),
  /** What waits already stands on the page that is open there. */
  { ...one, refused: false, called: book.find(({ id, to }) => id === one.id || to.endpoint === one.to.endpoint)?.called ?? reasons.map(asCalled) },
];
export const without = (book: Book, id: string): Book => book.filter((one) => one.id !== id);
const change = (book: Book, { id, to }: Callee, how: (one: Callee) => Partial<Callee>): Book => book.map((one) => one.id === id && one.to.endpoint === to.endpoint ? { ...one, ...how(one) } : one);
export const refusedAt = (book: Book, callee: Callee): Book => change(book, callee, () => ({ refused: true }));
/** `told`: the device has heard which of the earlier ones are over. */
export const calledFor = (book: Book, callee: Callee, reasons: readonly Reason[], told: readonly string[] = []): Book => change(book, callee, ({ called }) => ({ called: [...called.filter(({ row }) => !told.includes(row) && !reasons.some((one) => one.row === row)), ...reasons.map(asCalled)] }));
/** What waits no more is over. `unheard`: the rows of which nobody knows yet. */
export function overIn(book: Book, callee: Callee, reasons: readonly Reason[], unheard: readonly string[]): Book {
  const isOver = ({ row }: Called) => !unheard.includes(row) && !reasons.some((one) => one.row === row);
  return change(book, callee, ({ called }) => ({ called: called.map((one) => ({ ...one, over: one.over || isOver(one) })) }));
}
