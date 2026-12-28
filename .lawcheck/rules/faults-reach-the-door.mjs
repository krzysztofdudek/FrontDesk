import { CAN_REFUSE, COULD_NOT, TYPES } from './lib/project.mjs';
import { child, textIn, walk } from './lib/tree.mjs';

/** No hole is a catch that throws again, one that refuses by a name, and one that hands the fault to a function with a name. */
const passesOn = (node, text) => [...walk(node)].some(({ node: one }) => one.type === 'throw_statement' || (one.type === 'call_expression' && text(child(one, 'function')) === 'refuse'))
  || ['identifier', 'member_expression'].includes(child(node, 'arguments')?.children.find(({ named }) => named)?.type);

export async function check({ files: [file] }) {
  const { root } = await file.tree();
  const text = textIn(file);
  const outside = TYPES.adapters.includes(file.type);
  const isOpen = (node) => passesOn(node, text) || (outside && text(node).includes(`'${COULD_NOT}'`));
  const all = [...walk(root)];
  const out = [];
  /** `said ? said.waits : []` in an adapter: a source that failed has "nothing waiting". */
  if (outside) for (const { node } of all) {
    const last = node.type === 'ternary_expression' ? child(node, 'alternative') : node.type === 'binary_expression' && /^\s*(\?\?|\|\|)\s*$/.test(file.text.slice(child(node, 'left').end, child(node, 'right').start)) ? child(node, 'right') : null;
    if (last && /^(\[\s*\]|0)$/.test(text(last))) out.push({ line: node.line, message: `makes "nothing there" out of an answer it did not understand; return '${COULD_NOT}'` });
  }
  if (TYPES.acts.includes(file.type)) for (const { node } of all.filter(({ node: one }) => one.type === 'expression_statement')) {
    const first = node.children.find(({ named }) => named);
    const call = first?.type === 'await_expression' ? first.children.find(({ named }) => named) : first;
    const called = call?.type === 'call_expression' ? child(call, 'function') : null;
    if (called?.type !== 'member_expression' || !CAN_REFUSE.includes(text(child(called, 'property')))) continue;
    if (first !== call || /(journal|source|store|files)$/i.test(text(child(called, 'object')))) out.push({ line: node.line, message: `does not look at what ${text(called)} answered; without room or without a network nothing was written` });
  }
  return [...out, ...all
    .filter(({ node }) => node.type === 'catch_clause' || (node.type === 'call_expression' && /\.catch$/.test(text(child(node, 'function')))))
    .filter(({ node }) => !isOpen(node))
    .map(({ node }) => ({ line: node.line, message: outside
      ? `makes an answer out of a failure; throw what you do not expect, or return '${COULD_NOT}'. "No" and "no answer" are said by the other side`
      : 'swallows everything, a fault and a damaged file too; throw what you do not expect, or refuse by a name' }))];
}
