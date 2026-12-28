import { anObject, isOf, isText, isYesOrNo, listOf, orNull, type Fits } from '../../shared/domain/fits.ts';
import { linesOf } from '../../shared/domain/lines.ts';
import type { Line } from '../domain/book.ts';

/** A line from before the devices were told apart names none. */
const DEVICE: Fits = (one) => one === undefined || isText(one);
/** A line from before there were areas names none, and opens none. */
const AREAS: Fits = (one) => one === undefined || listOf(isText)(one);
const ENTRY = isOf({ id: isText, public: isText, site: isText, pages: listOf(isText), from: isText, until: orNull(isText) });
const ABOUT = isOf({ device: isText, name: orNull(isText), keeper: orNull(isText), copies: isYesOrNo });

export const FORM = 1;
export const { write: writeLine, read: readLine } = linesOf<Line>(FORM, {
  person: { person: isOf({ name: isText, runsThePage: isYesOrNo, projects: listOf(isText), areas: AREAS }) },
  key: { person: orNull(isText), entry: ENTRY, about: ABOUT, waits: isYesOrNo },
  'let-in': { key: isText, vouched: anObject },
  wrong: { person: isText, device: DEVICE },
  away: { key: isText, device: isText },
  compared: { key: isText, person: isText },
  thrown: { key: isText },
  end: { key: isText, end: isOf({ by: isText, at: isText, signed: anObject }) },
  gone: { key: isText, confirmed: listOf(isText) },
  mine: { key: isText },
  device: { device: isText, key: isText, person: orNull(isText) },
  expects: { person: isText, until: orNull(isText) },
  'second-key': { person: isText, offered: isYesOrNo },
  read: { person: isText, news: isText },
  digits: { person: isText, sum: isText, until: isText, taken: listOf(isText), call: isOf({ on: isText, id: isText, sum: isText }) },
  'wrong-digits': {},
  'first-key': { person: isText, entry: ENTRY, about: ABOUT },
});
