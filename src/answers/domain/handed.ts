import type { Proof } from '../../people/offers.ts';
import type { Asked } from '../../questions/offers.ts';
import { anObject, isOf, isText, isWhole, listOf, orNull, type Fits } from '../../shared/domain/fits.ts';
import { isSecond } from '../../shared/domain/moment.ts';

/** What a page hands in as an answer. The question comes with it as the person saw it, for it may read otherwise by now; its print is signed. */
export type HandedIn = { id: string; about: number | null; instead: string | null; question: Asked; proof: Proof };
/** Every name that comes with an answer stays here after the answer has left. */
const isName: Fits = (one) => isText(one) && (one as string).length <= 500;
const SHOWN = isOf({ kind: isName, text: isText, options: listOf(isOf({ choice: isText })), agree: orNull(isOf({ text: isText })), steps: listOf(anObject), files: listOf(anObject) });
const QUESTION = isOf({ desk: isName, area: isName, item: isName, project: isName, kind: isName, print: isName, since: isText, asks: orNull(isText), for: orNull(isText), shown: SHOWN });
const TEXT = isOf({ desk: isName, area: isName, item: isName, kind: isName, print: isName, pick: orNull(isWhole), agreed: orNull(isText), words: orNull(isText), files: listOf(isOf({ sha256: isText, bytes: isWhole, name: isText })), key: isName, person: isName, at: isSecond });
const FITS = isOf({ id: isText, about: orNull(isWhole), instead: orNull(isText), question: QUESTION, proof: isOf({ text: TEXT, signed: anObject }) });
export const isHandedIn = (one: unknown): one is HandedIn => FITS(one);
