import { also, closed, moment, type Form } from './closed.ts';
import { between, MINUTE } from './moment.ts';

/** A desk that went back to a copy: when it did, and when that copy was begun. It is known by both from then on. */
export type WentBack = { at: string; copy: string };
export const WENT_BACK: Form<WentBack> = also(closed({ at: moment, copy: moment }), ({ at, copy }) => at < copy ? 'at' : null);
/** The line that says it, last of what was copied. `last`: the highest number of a question that the copy held, in any area. */
export type WentBackLine = { kind: 'went-back'; last: number } & WentBack;

/** What moves the numbers: whole minutes from the copy to the return. */
export const minutesOf = ({ at, copy }: WentBack): number => Math.floor(between(copy, at) / MINUTE);
/** So much higher the numbers go on after a return, beside its minutes: those of the questions, and those of the letters to each question of the copy. */
export const [QUESTIONS_ON, LETTERS_ON] = [1000, 100];
/** Whether a question was in the copy: by its number alone, for no clock says it surely. */
export const isInCopy = (back: WentBackLine | null, item: string | number): boolean => back !== null && Number(item) <= back.last;
/** The word of it on the wire, and nothing at all from a desk that never went back. */
export const saysOf = (back: WentBackLine | null): { went_back?: WentBack } => back === null ? {} : { went_back: { at: back.at, copy: back.copy } };
