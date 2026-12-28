import { readWords } from './read-words.js';

/** How many answers of a question have a letter. The others are picked by a touch alone. */
const lettered = ({ kind, shown }) => kind === 'decision' ? shown.options.length : 0;

/** A touched answer, with the words beside it. */
export const touched = (item, pick, text) => ({ pick, words: readWords(text, lettered(item))?.words ?? text.trim(), finger: null });
/** Words alone. A letter at their beginning is an answer. */
export const written = (item, text) => ({ ...readWords(text, lettered(item)) ?? { pick: null, words: text.trim() }, finger: null });

/** What the page says while somebody writes. */
export function hintOf(item, text) {
  const read = readWords(text, lettered(item));
  if (read) return { hint: read.words === '' ? 'as-letter' : 'as-letter-with-words', pick: read.pick };
  return text.trim() === '' ? null : { hint: 'goes-as-written', pick: null };
}
