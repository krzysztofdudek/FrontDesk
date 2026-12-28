/** Letters that a person cannot see for what they are: those that show nothing, and those that turn the direction of the writing around them. */

/** Where such a sign belongs to what is seen: inside a picture and between two of them, and behind a sign of which it chooses the shape. */
const BELONGS = '\\p{RGI_Emoji}|(?<=\\p{Extended_Pictographic}[\\uFE0F\\p{Emoji_Modifier}]?)\\u200D(?=\\p{Extended_Pictographic})|\\p{Emoji}[\\uFE0E\\uFE0F]|\\p{Ideographic}[\\u{E0100}-\\u{E01EF}]';
const UNSEEN = '\\p{Default_Ignorable_Code_Point}|\\p{Zl}|\\p{Zp}|[\\p{Cc}--[\\t\\n\\r]]|\\r(?!\\n)|[\\u{FFF9}-\\u{FFFB}\\u2800]';
const FOUND = new RegExp(`${BELONGS}|(?<unseen>${UNSEEN})`, 'gv');
/** Most texts hold nothing of the kind, and this says so at once, also where a black bar stands for a password. */
const PLAIN = /^[\t\n -~\u00a0-\u00ac\u00ae-\u034e\u2010-\u2027\u2030-\u205e\u2580-\u259f]*$/;
/** Hebrew, Arabic and the others that run from right to left. */
const TURNING = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefe\u{10800}-\u{10fff}\u{1e800}-\u{1efff}]/u;

const codeOf = (letter) => `U+${letter.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`;

/** The text in pieces: what can be seen as it stands, and in place of every other letter `{ unseen }` with its number. */
export function pieces(text) {
  if (PLAIN.test(text)) return [text];
  const out = [];
  let from = 0;
  for (const found of text.matchAll(FOUND)) {
    if (found.groups.unseen === undefined) continue;
    if (found.index > from) out.push(text.slice(from, found.index));
    out.push({ unseen: codeOf(found[0]) });
    from = found.index + found[0].length;
  }
  if (from < text.length) out.push(text.slice(from));
  return out;
}
export const unseenIn = (text) => pieces(text).filter((one) => typeof one !== 'string').length;
/** The same as one text, for where only a text can stand. */
export const marked = (text) => pieces(text).map((one) => typeof one === 'string' ? one : `[${one.unseen}]`).join('');
/** Only what can be seen, to look for a name in it. */
export const seenOnly = (text) => pieces(text.normalize('NFKC')).filter((one) => typeof one === 'string').join('');
export const isTurning = (text) => TURNING.test(text);
