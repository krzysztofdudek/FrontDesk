import { anObject, isOf, isText, isWhole, isYesOrNo, listOf, oneOf, orNull } from '../../shared/domain/fits.ts';
import { BECAME } from '../../shared/domain/letter.ts';
import { linesOf } from '../../shared/domain/lines.ts';
import type { Line } from '../domain/book.ts';

export const FORM = 1;
const NAMED = { person: isText, id: isText };
const SAID = { ...NAMED, text: isOf({ words: orNull(isText), files: listOf(anObject), key: isText, at: isText }), signed: anObject };
const FROM_THERE = { id: isText, text: isText, files: listOf(isText) };
export const { write: writeLine, read: readLine } = linesOf<Line>(FORM, {
  said: SAID,
  wrote: { ...SAID, to: isOf({ id: isText, title: isText, on: isText }) },
  heard: { mark: isText, message: orNull(isText), end: oneOf('ended', 'stopped', 'cancelled', 'answered'), thread: isText, on: isText },
  replied: { id: isText, mark: isText, text: isText, files: listOf(isOf({ sha256: isText, bytes: isWhole, name: isText })) },
  got: NAMED, again: NAMED,
  letter: { ...NAMED, became: oneOf(...BECAME), on: orNull(isText), by: orNull(isText), thread: orNull(isOf({ id: isText, title: isText })), doubt: orNull(isText) },
  told: { id: isText, text: isText },
  typed: FROM_THERE, answered: FROM_THERE,
  alarm: { on: isText, name: isText, area: isText, from: isText, since: isText, text: isText, night: isYesOrNo },
  over: { on: isText, name: isText },
});
