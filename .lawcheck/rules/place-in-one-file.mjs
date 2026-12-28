// Where the files of a computer lie stands in one file, PLACE in lib/project.mjs, for both programs and for every sentence
// with a path in it. As long as nobody has written that file, no other can ask it, so nothing is found.
import { OWN_PLACES, PLACE } from './lib/project.mjs';
import { textIn, walk } from './lib/tree.mjs';

export async function check({ files: [file], repo }) {
  if (file.path === PLACE || !repo.filesOf('domain').includes(PLACE)) return [];
  const { root } = await file.tree();
  const text = textIn(file);
  return [...walk(root)].filter(({ node, parent }) => ['string', 'template_string'].includes(node.type) && parent?.type !== 'template_substitution' && OWN_PLACES.test(text(node)))
    .map(({ node }) => ({ line: node.line, message: `names a place of the files of this computer by itself; take it from ${PLACE}, or as a value where a sentence says it` }));
}
