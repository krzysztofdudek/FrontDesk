import { BECAME } from '../../shared/domain/letter.ts';
import { anObject, isOf, isText, isYesOrNo, listOf, oneOf, orNull, isWhole, type Fields, type Fits } from '../../shared/domain/fits.ts';
import { linesOf } from '../../shared/domain/lines.ts';
import { isMoment } from '../../shared/domain/moment.ts';
import type { Line } from '../domain/book.ts';

export const FORM = 1;
const ONCE = isOf({ on: isText, id: isText, sum: isText });
const THREAD = orNull(isOf({ id: isText, title: isText }));
const ASKED = isOf({
  desk: isText, area: isText, item: isText, project: isText, kind: isText, print: isText, since: isText, asks: orNull(isText), for: orNull(isText),
  shown: isOf({ short: isText, text: isText, context: isText, options: listOf(anObject), agree: orNull(anObject), steps: listOf(anObject), files: listOf(isOf({ sha256: isText, bytes: isWhole, name: isText })), stands: orNull(isText), weight: isWhole, permanent: isYesOrNo }),
});
const LETTER: Fields = { item: isText, became: oneOf(...BECAME), on: orNull(isText), by: orNull(isText), thread: THREAD, doubt: orNull(isText) };
/** What a line from before this field does not say. */
const orAbsent = (fits: Fits): Fits => (one) => one === undefined || fits(one);
export const { write: writeLine, read: readLine } = linesOf<Line>(FORM, {
  asked: { once: ONCE, question: ASKED, thread: THREAD, tells: isYesOrNo },
  same: { once: ONCE, item: isText },
  changed: { once: ONCE, question: ASKED },
  withdrawn: { once: ONCE, item: isText, why: orNull(isText), quotes: orNull(isText), cites: orAbsent(orNull(isText)), tells: orAbsent(isYesOrNo), crossing: orAbsent(isYesOrNo) },
  closing: LETTER,
  news: LETTER,
  'went-back': { copy: isMoment, last: isWhole },
});
