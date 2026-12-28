import { codeOf } from '../../../shared/both/answers.js';

/** What cannot be undone, and a text to agree to. Only a touch chooses here, and each choice asks for the finger. Words choose nothing. */

export const touched = (item, pick, text) => ({ pick, words: text.trim(), finger: item.kind !== 'consent' ? 'final' : codeOf(item, pick) === 'approve' ? 'consent' : 'refuse' });
export const written = (_item, text) => ({ pick: null, words: text.trim(), finger: null });

/** What the page says as soon as somebody writes, adds a file or marks a paragraph. */
export const hintOf = (_item, text, more) => text.trim() !== '' || more ? { hint: 'decides-nothing', pick: null } : null;
