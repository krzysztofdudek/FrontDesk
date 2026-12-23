export function* walk(node, parent = null) {
  if (!node) return;
  yield { node, parent };
  for (const child of node.children) yield* walk(child, node);
}
export const child = (node, field) => node.children.find((one) => one.field === field);
export const textIn = (file) => (node) => node ? file.text.slice(node.start, node.end) : '';

/**
 * Every module a file names, with its line. Read from the tree, because Lawcheck 0.1.0 reports no use for an import
 * written with `node:`. A name that is not a plain string comes back as null.
 */
export async function sourcesOf(file) {
  const { root } = await file.tree();
  const text = textIn(file);
  const out = [];
  for (const { node } of walk(root)) {
    if (node.type === 'import_statement' || node.type === 'export_statement') {
      const source = child(node, 'source');
      if (source) out.push({ line: node.line, name: text(source).slice(1, -1) });
    }
    if (node.type !== 'call_expression' || !['import', 'require'].includes(text(child(node, 'function')))) continue;
    const first = child(node, 'arguments')?.children.find((one) => one.named);
    out.push({ line: node.line, name: first?.type === 'string' ? text(first).slice(1, -1) : null });
  }
  return out;
}
/** The names a file imports from the files whose path fits. Lawcheck follows the import, so its ending does not matter. */
export async function takenFrom(file, fits) {
  const [{ root }, { uses }] = [await file.tree(), await file.uses()];
  const text = textIn(file);
  const lines = new Set((uses ?? []).filter((use) => use.kind === 'file' && fits(use.file)).map(({ line }) => line));
  return [...walk(root)].filter(({ node }) => node.type === 'import_statement' && [...walk(node)].some(({ node: one }) => lines.has(one.line)))
    .flatMap(({ node }) => [...walk(node)]).filter(({ node, parent }) => node.type === 'identifier' && (node.field === 'alias' || !child(parent, 'alias'))).map(({ node }) => text(node));
}
export const isOwn = (name) => name.startsWith('./') || name.startsWith('../');

const WORLD = ['process', 'global', 'globalThis', 'self', 'console', 'fetch', 'WebSocket', 'XMLHttpRequest', 'EventSource', 'Deno', 'Bun'];

/** The names of the machine and the network a file uses. A name the file declares itself, such as a parameter `self`, is its own. */
export async function outsideNamesOf(file) {
  const { root } = await file.tree();
  const text = textIn(file);
  const names = new Set(WORLD);
  const all = [...walk(root)].filter(({ node }) => ['identifier', 'shorthand_property_identifier', 'shorthand_property_identifier_pattern'].includes(node.type) && names.has(text(node)));
  const declares = ({ node, parent }) => node.type === 'shorthand_property_identifier_pattern' || ['name', 'pattern', 'parameter'].includes(node.field) || parent?.type === 'import_specifier';
  const own = new Set(all.filter(declares).map(({ node }) => text(node)));
  return all.filter(({ node }) => !own.has(text(node))).map(({ node }) => ({ line: node.line, name: text(node) }));
}
