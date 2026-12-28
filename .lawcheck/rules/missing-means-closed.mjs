// A missing word must never read as an open door. What is missing, unknown or misspelt has to give the strictest answer.
// So there is one right shape, and not a list of wrong ones: a yes is the outcome of a comparison with the exact word that
// opens. It is never written down by itself, and a field that closes is asked only with `=== false`.
import { CLOSING_FIELD, CLOSING_WORDS, FINAL_FIELD } from './lib/project.mjs';
import { child, textIn, walk } from './lib/tree.mjs';

const OPENS = /^(true|all\w*|every\w*|any\w*)$/i;
/** Looks at the ending or a part of a name. In the list of the print that leaves a file out, and nobody hears of it. */
/** Where it is decided what somebody may see or do. */
const DECIDES = /^src\/(?:[^/]+\/(?:domain|views|acts)|doors|page\/state)\//;
const BY_NAME = /\.(endsWith|startsWith|match|test)$/;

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
  return [...walk(root)].flatMap(({ node, parent }) => {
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
    if (isFinal(node, parent) && !isExact(parent)) return found(`asks whether ${text(node)}, and without that field it can be taken back`, `write \`${FINAL_FIELD} === false\`, for only that takes it out of what needs a finger`);
    if (file.path.startsWith('src/print/') && node.type === 'call_expression' && /\.filter$/.test(text(child(node, 'function'))) && [...walk(child(node, 'arguments'))].some(({ node: one }) => one.type === 'call_expression' && BY_NAME.test(text(child(one, 'function'))))) return found('leaves something out of the list by its name', 'and no print would cover it; whatever lies in the folders is served and compared');
    return [];
  });
}
