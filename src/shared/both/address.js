/** The one way from a text that an agent wrote to an address that opens. */

/** An address outside the page, as a browser spells it, or nothing. Whoever is named before an `@` is not the one who answers there, so such an address does not open. */
export function outside(text) {
  if (typeof text !== 'string' || !URL.canParse(text)) return null;
  const { protocol, username, password, href } = new URL(text);
  return protocol === 'https:' && username === '' && password === '' ? href : null;
}

/** Where a file lies, by its sum. */
export const fileOf = ({ sha256 }) => typeof sha256 === 'string' && /^[\da-f]{64}$/.test(sha256) ? `/files/${sha256}` : null;
