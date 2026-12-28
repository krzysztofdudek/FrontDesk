/** What cannot be undone, and a text to agree to. Only a touch chooses here, no letter and no key. Words choose nothing. */

export const touched = (_item, pick, text) => ({ pick, words: text.trim() });
export const written = (_item, text) => ({ pick: null, words: text.trim() });

/** What the page says as soon as somebody writes, adds a file or marks a paragraph. */
/** Words that stand beside an answer hold it up, which is said before anybody touches one. A text to agree to has no such button while somebody writes. */
export const hintOf = (item, text, more) => text.trim() !== '' || more ? { hint: item.kind === 'consent' ? 'decides-nothing' : 'holds-up', pick: null } : null;
