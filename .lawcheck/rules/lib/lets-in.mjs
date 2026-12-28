// The page of an agent runs in a frame, or by its own address, outside of the origin of this one. Let into it, that page could
// press every button for the person: whatever the page of the desk sends counts as their word.
/** Each place where a text lets it in. */
export const letsIn = (all, text) => all.filter(({ node }) => ['string', 'template_string'].includes(node.type) && text(node).includes('allow-same-origin'))
  .map(({ node }) => ({ line: node.line, message: 'lets the page of an agent into this one, where it could answer for the person; write no allow-same-origin' }));
