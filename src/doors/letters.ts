import type { LetterPorts } from '../apps/carrier.ts';
import { letter } from '../words/typed/letter.ts';

/** A letter in the words that stand in the thread. */
export const written: LetterPorts['says'] = (one, file) => letter(file, one);
