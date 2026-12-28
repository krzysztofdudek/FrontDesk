// One book holds the questions of every area. So whoever reads it says for whom, and whoever writes it hands in the line.
// Whether the function then looks at the area no rule can see; the tests of every door do that.
import { SEER } from './lib/project.mjs';
import { child, textIn } from './lib/tree.mjs';

const FUNCTIONS = ['arrow_function', 'function_expression'];
const functionsOf = (made) => made?.type === 'function_declaration' ? [made] : (made?.children ?? []).filter(({ type }) => type === 'variable_declarator').map((one) => child(one, 'value')).filter((one) => FUNCTIONS.includes(one?.type));

export async function check({ files: [file] }) {
  if (!file.path.startsWith('src/questions/')) return [];
  const { root } = await file.tree();
  const text = textIn(file);
  return root.children.filter(({ type }) => type === 'export_statement').flatMap((node) => functionsOf(child(node, 'declaration'))).flatMap((one) => {
    const takes = (type) => (child(one, 'parameters')?.children ?? []).some((given) => new RegExp(`:\\s*(readonly\\s+)?${type}\\b`).test(text(given)));
    return takes('Book') && !takes(SEER) && !takes('Line') ? [{ line: one.line, message: `reads the book of all areas and does not say for whom; take a ${SEER} beside it` }] : [];
  });
}
