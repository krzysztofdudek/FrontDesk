import { BECAME } from '../../shared/domain/letter.ts';
import { anObject, isOf, isText, isWhole, isYesOrNo, listOf, oneOf, orNull, type Fields } from '../../shared/domain/fits.ts';
import { linesOf } from '../../shared/domain/lines.ts';
import { isMoment } from '../../shared/domain/moment.ts';
import type { Line } from '../domain/book.ts';

export const FORM = 1;
const QUESTION = isOf({ desk: isText, area: isText, item: isText, project: isText, kind: isText, print: isText, since: isText, shown: anObject });
const TEXT = isOf({ desk: isText, area: isText, item: isText, print: isText, pick: orNull(isWhole), agreed: orNull(isText), words: orNull(isText), files: listOf(anObject), key: isText, at: isText });
const GIVEN = isOf({ id: isText, person: isText, question: QUESTION, text: TEXT, signed: isOf({ key: isText, proof: anObject }), about: orNull(isWhole), instead: orNull(isText) });
const ONCE = isOf({ on: isText, id: isText, sum: isText });
const NAMED: Fields = { person: isText, id: isText };
const CAME: Fields = { became: oneOf(...BECAME), on: orNull(isText), by: orNull(isText), thread: orNull(isOf({ id: isText, title: isText })), doubt: orNull(isText) };
export const { write: writeLine, read: readLine } = linesOf<Line>(FORM, {
  given: { answer: GIVEN, until: isText },
  refused: { answer: GIVEN, code: isText, first: orNull(isOf({ at: isText, person: isText, pick: orNull(isWhole) })) },
  sent: { ...NAMED, n: isWhole },
  letter: { ...NAMED, back: isYesOrNo, ...CAME },
  back: { ...NAMED, n: orNull(isWhole) },
  unsaid: NAMED, late: NAMED, opened: NAMED,
  used: { ...NAMED, once: ONCE, what: isText }, 'used-there': { ...NAMED, area: isText, once: ONCE, what: isText }, done: { ...NAMED, once: ONCE, known: isYesOrNo }, replied: { ...NAMED, once: ONCE, words: isText },
  later: { person: isText, item: isText, title: isText, until: isText },
  'later-told': { person: isText, item: isText, n: isWhole }, 'later-letter': { person: isText, item: isText, n: isWhole, ...CAME },
  now: { person: isText, item: isText },
  note: { ...NAMED, area: isText, what: isText },
  clear: { ...NAMED, n: isWhole }, 'clear-letter': { ...NAMED, ...CAME },
  'went-back': { copy: isMoment, last: isWhole },
});
