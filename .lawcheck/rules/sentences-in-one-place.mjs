import { SENTENCES } from './lib/project.mjs';
import { child, textIn, walk } from './lib/tree.mjs';

/** Four words in a row are a sentence. A code, a name or an argument has fewer. */
const SENTENCE = /[A-Za-z][\w'-]*(,? [A-Za-z][\w'-]*){3}/;

export async function check({ files: [file] }) {
  const { root } = await file.tree();
  const text = textIn(file);
  /** What only a defect can cause is told to whoever mends the program. */
  const inFault = new Set([...walk(root)].filter(({ node }) => node.type === 'call_expression' && text(child(node, 'function')) === 'fault').flatMap(({ node }) => [...walk(node)].map(({ node: one }) => one)));
  return [...walk(root)].filter(({ node }) => ['string', 'template_string'].includes(node.type) && !inFault.has(node) && SENTENCE.test(text(node).slice(1, -1).replace(/\$\{[^}]*\}/g, 'x')))
    .map(({ node }) => ({ line: node.line, message: `holds a sentence (${text(node).slice(0, 30)}); give a code with its values, and let ${SENTENCES} say it, or no other language can` }));
}
