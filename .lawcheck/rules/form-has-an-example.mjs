import { TYPES } from './lib/project.mjs';
import { child, textIn, walk } from './lib/tree.mjs';

export async function check({ files: [file], repo }) {
  const [, area, name] = /^src\/([^/]+)\/forms\/([^/]+)\.ts$/.exec(file.path) ?? [];
  if (!name) return [{ message: 'does not lie at src/<area>/forms/<form>.ts, so nobody can tell which examples are its own' }];
  const { root } = await file.tree();
  const text = textIn(file);
  const said = [...walk(root)].filter(({ node }) => node.type === 'export_statement').flatMap(({ node }) => [...walk(node)]).find(({ node }) => node.type === 'variable_declarator' && text(child(node, 'name')) === 'FORM');
  const number = Number(said && text(child(said.node, 'value')));
  if (!Number.isInteger(number) || number < 1) return [{ message: 'says no number; write: export const FORM = 1' }];
  const saved = repo.filesOf(TYPES.saved);
  return [number, number - 1].filter((one) => one > 0 && !saved.some((path) => path.startsWith(`test/saved/${area}/${name}/${one}.`)))
    .map((one) => ({ line: said.node.line, message: `has no example of its number ${one}; put one, as that version wrote it, at test/saved/${area}/${name}/${one}.json` }));
}
