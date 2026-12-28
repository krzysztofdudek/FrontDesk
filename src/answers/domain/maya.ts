import { isFinal, type Asked } from '../../questions/offers.ts';
import type { Why } from '../forms/maya.ts';

/** Only what one touch can settle and take back: no consent, no steps, no files. */
export const isPickable = (one: Asked): boolean => one.kind === 'decision' && !isFinal(one) && one.shown.files.length === 0;

/** Words of spaces alone say nothing. */
export const saidIn = (words: string | null): string | null => words === null || words.trim() === '' ? null : words;

/** A journal that cannot be read says so, or names its first bad line, as `unknown:3`. Later it may be whole again. */
const isLater = (code: string | null) => code === 'no-room' || code === 'no-disk' || code === 'cannot-read' || /:\d+$/.test(code ?? '');
/** By the code with which an answer was not taken. */
export const whyNot = (code: string | null): Why =>
  code === 'answered' || code === 'used' ? 'answered' : code === 'changed' || code === 'gone' || code === 'bad-call' ? code : isLater(code) ? 'no-room' : 'page-only';
