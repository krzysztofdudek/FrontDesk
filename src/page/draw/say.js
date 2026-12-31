import { isTurning } from '../../shared/both/letters.js';
import { el } from './parts.js';
import { own } from '../../shared/both/own.js';

/** A number and its unit stay on one line. */
const knit = (text) => text.replace(/(\d) (GB|MB|KB|min|h|s)(?!\p{L})/gu, '$1\u00a0$2');

const wordingOf = (sentence, { n }) => typeof sentence === 'string' ? sentence : n === 1 ? sentence.one : sentence.many;

const partsOf = (sentence, values) => wordingOf(sentence, values).split(/\{(\w+)\}/).map((part, at) => at % 2 === 0 ? part : [own(values, part) ?? `{${part}}`].flat());
/** A value that runs from right to left would turn the words of the page beside it, so it stands apart from them. */
const apart = (value) => typeof value === 'string' && isTurning(value) ? el('bdi', '', [value]) : value;

/** A sentence with its values, as children of an element. A value may be an element itself, or several. */
export function say(sentence, values = {}) {
  const parts = partsOf(sentence, values).flatMap((part) => Array.isArray(part) ? part.map(apart) : [part]);
  const out = [];
  for (const part of parts) {
    if (typeof part === 'object') out.push(part);
    else if (typeof out.at(-1) === 'string') out[out.length - 1] += String(part);
    else out.push(String(part));
  }
  return out.map((one) => typeof one === 'string' ? knit(one) : one).filter((one) => one !== '');
}
/** The same where only a text can stand, such as a name for a screen reader. */
export const plain = (sentence, values = {}) => knit(partsOf(sentence, values).flat().join(''));

const lists = new Intl.ListFormat('en-GB');
/** Each of them, with what stands between them. */
export const inLine = (parts) => lists.formatToParts(parts).map(({ value }) => value);
/** The same where the parts may be elements. */
export const listed = (parts) => lists.formatToParts(parts.map((_, n) => String(n))).map(({ type, value }) => type === 'element' ? parts[Number(value)] : value);
