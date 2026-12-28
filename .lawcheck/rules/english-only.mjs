import { FOREIGN_TEXTS, OWN_ADDRESS } from './lib/allowed.mjs';

/** A letter that English does not have. */
const LETTER = /(?![A-Za-z])\p{L}+/u;
/** Polish is refused without its letters too, for a field or an address is often written so. */
const POLISH = new Set('nie sie oraz przez tylko zeby ktory ktora ktore kiedy trzeba moze jezeli jesli dlatego wszystkie bardzo juz teraz jest jego tutaj potem kazdy kazda'.split(' '));
/** Groups of letters that Polish words have and English ones do not. */
const SOUNDS = /prz|szcz|czn|krz|cisk|ytan|wyb|wiedz|wiad|dzi[ae]|resc$|[owy]wanie$|osci$/;
/** A long run of letters and digits without a space is a signature or a sum and no word. */
const CODED = /[A-Za-z\d+/_=-]{40,}/g;

export function check({ files: [file] }) {
  const known = FOREIGN_TEXTS[file.path] ?? [];
  return file.lines.flatMap((line, index) => {
    const named = OWN_ADDRESS.in.test(file.path) ? line.replace(OWN_ADDRESS.spelled, ' ') : line;
    const rest = known.reduce((left, text) => left.replaceAll(text, ''), named).replace(CODED, ' ');
    const words = rest.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().match(/[a-z]+/g) ?? [];
    const found = LETTER.exec(rest)?.[0] ?? words.find((word) => POLISH.has(word) || SOUNDS.test(word));
    return found ? [{ line: index + 1, message: `"${found}" is not English; everything in this repository is` }] : [];
  });
}
