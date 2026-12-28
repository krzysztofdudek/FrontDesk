import { DECIDED, SAID_IN } from './lib/project.mjs';
import { child, textIn, walk } from './lib/tree.mjs';

const placesOf = (word) => [DECIDED[word]].flat();

/** A type that lists the words says nothing about a thing, and neither does a `case`. */
const LISTS = new Set(['switch_case', 'literal_type', 'pair_pattern']);

export async function check({ files: [file] }) {
  const { root } = await file.tree();
  const text = textIn(file);
  /** `word === 'arrived'` asks. `answer ?? 'arrived'` says it. */
  const asks = (parent) => parent?.type === 'binary_expression' && /^\s*[=!]==?\s*$/.test(file.text.slice(child(parent, 'left').end, child(parent, 'right').start));
  const parents = new Map([...walk(root)].map(({ node, parent }) => [node, parent]));
  /** `const OVER = ['arrived', 'refused']` lists the words to ask by them. */
  const isListed = (parent) => parent?.type === 'array' && ['variable_declarator', 'as_expression'].includes(parents.get(parent)?.type);
  /** What a version up to 0.1.8 found good after it had checked a signature. */
  const good = !file.path.startsWith('src/asking/') ? [] : [...walk(root)].filter(({ node }) => node.type === 'pair' && text(child(node, 'key')) === 'kind' && /^['"`]good['"`]$/.test(text(child(node, 'value')))).map(({ node }) => ({ line: node.line, message: 'writes down that an answer was found good; nobody checks one on this computer, so no line may say that somebody did' }));
  return [...good, ...[...walk(root)].filter(({ node, parent }) => ['string', 'template_string'].includes(node.type) && !LISTS.has(parent?.type) && !asks(parent) && !isListed(parent) && node.field !== 'key').flatMap(({ node }) => {
    const word = text(node).slice(1, -1);
    return Object.hasOwn(DECIDED, word) && !placesOf(word).includes(file.path) && (SAID_IN[word]?.test(file.path) ?? true) ? [{ line: node.line, message: `says "${word}" by itself; hand what you know to ${placesOf(word)[0]}, the one file that says it` }] : [];
  })];
}
