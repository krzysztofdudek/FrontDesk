// A missing word must never read as an open door. What is missing, unknown or misspelt has to give the strictest answer.
// So there is one right shape, and not a list of wrong ones: a yes is the outcome of a comparison with the exact word that
// opens. It is never written down by itself, and a field that closes is asked only with `=== false`.
import { CLOSING_FIELD, CLOSING_WORDS, FINAL_FIELD, OPENS as SAYS_WHO } from './lib/project.mjs';
import { child, textIn, walk } from './lib/tree.mjs';

const OPENS = /^(true|all\w*|every\w*|any\w*)$/i;
/** Where it is decided what somebody may see or do. */
const DECIDES = /^src\/(?:[^/]+\/(?:domain|views|acts)|doors|page\/state)\//;

/** In the file that says for whom the page opens: a door may not open because something is missing, only the last address counts, and the page from which a call comes is compared whole. */
function opened(all, text) {
  const out = [];
  const say = (node, message) => out.push({ line: node.line, message });
  const isMissing = (node) => (node.type === 'binary_expression' && /^(null|undefined|'')$/.test(text(child(node, 'right')))) || (node.type === 'unary_expression' && /^!/.test(text(node)));
  const opens = (node) => node && [...walk(node)].some(({ node: one }) => one.type === 'string' && text(one).slice(1, -1) === 'open');
  const parents = new Map(all.map(({ node, parent }) => [node, parent]));
  for (const { node } of all) {
    const asks = ['ternary_expression', 'if_statement'].includes(node.type) ? child(node, 'condition') : null;
    if (asks && opens(child(node, 'consequence')) && [...walk(asks)].some(({ node: one }) => isMissing(one) && !/!==?/.test(text(one)))) say(node, 'opens the page because something is missing; whoever cannot be told finds nothing');
    if (node.type === 'call_expression' && /\.split$/.test(text(child(node, 'function'))) && text(child(node, 'arguments')).includes(',')) {
      const [last, called] = [parents.get(node), parents.get(parents.get(node))];
      if (!(last?.type === 'member_expression' && text(child(last, 'property')) === 'at' && called?.type === 'call_expression' && text(child(called, 'arguments')) === '(-1)')) say(node, 'takes another address than the last one; what stands before it the device wrote itself. Write .split(\',\').at(-1)');
    }
    if (['member_expression', 'identifier'].includes(node.type) && /^(origin|.*\.origin)$/.test(text(node)) && isMissing(parents.get(node) ?? node)) say(node, 'asks whether there is an origin; a call of the page always has one, and it is that of the desk');
  }
  const compares = all.some(({ node }) => node.type === 'binary_expression' && /===/.test(text(node)) && [child(node, 'left'), child(node, 'right')].some((one) => /^(.*\.)?origin$/.test(text(one))) && [child(node, 'left'), child(node, 'right')].some((one) => /^(.*\.)?address$/.test(text(one))));
  if (!compares) out.push({ message: 'never compares the origin of a call with the address of the desk (`origin === address`), so a page of a stranger could answer' });
  return out;
}

export async function check({ files: [file] }) {
  const { root } = await file.tree();
  const text = textIn(file);
  const say = 'so a missing value opens; ask whether it is exactly what opens (`=== true`, or a word of a closed list)';
  const isWord = (one) => CLOSING_WORDS.includes(text(one).slice(1, -1)) && one.type === 'string';
  const closes = (one) => (one?.type === 'member_expression' && text(child(one, 'object')) !== 'document' && CLOSING_FIELD.test(text(child(one, 'property')))) || (one?.type === 'identifier' && CLOSING_FIELD.test(text(one)));
  /** Where a value is asked for a yes or a no, and not only handed on. */
  const isAsked = (node, parent) => ['binary_expression', 'unary_expression'].includes(parent?.type) || (parent?.type === 'parenthesized_expression' && node.field !== 'body') || (parent?.type === 'ternary_expression' && node.field === 'condition') || (parent?.type === 'arguments' && file.text.slice(0, parent.start).endsWith('Boolean'));
  /** Where the field is asked, and not only handed on: beside a comparison, in a condition, behind `!`. */
  const isFinal = (node, parent) => ((node.type === 'member_expression' && text(child(node, 'property')) === FINAL_FIELD) || (node.type === 'identifier' && text(node) === FINAL_FIELD))
    && (['binary_expression', 'unary_expression', 'parenthesized_expression'].includes(parent?.type) || (parent?.type === 'ternary_expression' && node.field === 'condition') || (parent?.type === 'arguments' && file.text.slice(0, parent.start).endsWith('Boolean')));
  const isExact = (parent) => parent.type === 'binary_expression' && /^\s*===\s*$/.test(file.text.slice(child(parent, 'left').end, child(parent, 'right').start)) && [text(child(parent, 'left')), text(child(parent, 'right'))].includes('false');
  const all = [...walk(root)];
  return [...file.path === SAYS_WHO ? opened(all, text) : [], ...all.flatMap(({ node, parent }) => {
    const found = (what, why = say) => [{ line: node.line, message: `${what}, ${why}` }];
    if (node.type === 'binary_expression') {
      const [left, right] = [child(node, 'left'), child(node, 'right')];
      const between = file.text.slice(left.end, right.start).trim();
      const compares = /^[!=]==?$/.test(between);
      if (['!==', '!='].includes(between) && [text(left), text(right)].includes('false')) return found('asks whether something is not false');
      if (['??', '||'].includes(between) && OPENS.test(text(right))) return found(`takes a missing value for ${text(right)}`);
      if (compares && (isWord(left) || isWord(right))) return found(`asks for the word that closes, ${text(isWord(left) ? left : right)}`);
    }
    if (closes(node) && isAsked(node, parent) && !isExact(parent)) return found(`asks by a field that closes, ${text(node)}`, `write \`=== false\`, for only that opens; better still, name the field after what it opens`);
    if (node.type === 'return_statement' && DECIDES.test(file.path) && text(node.children.find(({ named }) => named)) === 'true') return found('says yes by itself, for whatever was not thought of', 'give back the comparison with exactly what opens');
    if (['assignment_pattern', 'object_assignment_pattern'].includes(node.type) && OPENS.test(text(child(node, 'right')))) return found('takes a missing value for true');
    if (['required_parameter', 'optional_parameter'].includes(node.type) && OPENS.test(text(child(node, 'value')))) return found('takes a missing value for true');
    if (isFinal(node, parent) && !isExact(parent)) return found(`asks whether ${text(node)}, and without that field it can be taken back`, `write \`${FINAL_FIELD} === false\`, for only that takes it out of what orders an act once`);
    return [];
  })];
}
