// The private half of a person's key never lies on a computer where agents work. So the server has no way to sign for
// anybody: what makes or uses a private key stands in the two files of the page, and in the adapters where the computer signs for itself.
import { SIGNS_FOR_ITSELF, SIGNS_ON_THE_PAGE } from './lib/project.mjs';
import { child, textIn, walk } from './lib/tree.mjs';

const SIGNS = /^(sign|createSign|createPrivateKey|generateKey|generateKeySync|generateKeyPair|generateKeyPairSync|createECDH|credentials|PublicKeyCredential)$/;

export async function check({ files: [file] }) {
  if (SIGNS_FOR_ITSELF.some((place) => file.path.startsWith(place))) return [];
  const { root } = await file.tree();
  const text = textIn(file);
  const onPage = file.path.startsWith('src/page/');
  if (SIGNS_ON_THE_PAGE.includes(file.path)) return [...walk(root)].flatMap(({ node }) => {
    const called = node.type === 'call_expression' ? /(generateKey|importKey|unwrapKey|exportKey|wrapKey)$/.exec(text(child(node, 'function')))?.[1] : null;
    if (!called) return [];
    const given = child(node, 'arguments').children.filter(({ named }) => named).map(text);
    if (['exportKey', 'wrapKey'].includes(called) ? /publicKey$/.test(given[1] ?? '') : given.includes('false')) return [];
    return [{ line: node.line, message: `makes a key that can be read out with ${called}; the third word is false, and only a publicKey is given out` }];
  });
  /** The page of an agent, let into the origin of this one, could sign with the open session. */
  const opened = [...walk(root)].filter(({ node }) => ['string', 'template_string'].includes(node.type) && text(node).includes('allow-same-origin')).map(({ node }) => ({ line: node.line, message: 'lets the page of an agent into this one, where it could sign; the frame has no allow-same-origin' }));
  return [...opened, ...[...walk(root)].flatMap(({ node, parent }) => {
    if (!/identifier/.test(node.type) || !SIGNS.test(text(node))) return [];
    const called = parent?.type === 'import_specifier' || (parent?.type === 'member_expression' && node.field === 'property') || (node.field === 'function' && parent?.type === 'call_expression');
    if (!called) return [];
    return [{ line: node.line, message: onPage ? `signs or makes a key with ${text(node)}; ${SIGNS_ON_THE_PAGE.join(' and ')} do, after the answer was drawn` : `signs or makes a key with ${text(node)}; a person signs on their own device, and the computer signs for itself in ${SIGNS_FOR_ITSELF.join(' and ')}` }];
  })];
}
