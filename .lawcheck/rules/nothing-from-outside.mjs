import { INVENTED_KEYS, PURE_NAMES, PURE_PACKAGES } from './lib/allowed.mjs';
import { isBefore, KEYS_BEFORE } from './lib/leaving.mjs';
import { child, isOwn, outsideNamesOf, sourcesOf, textIn, walk } from './lib/tree.mjs';

export async function check({ files: [file], repo }) {
  const { root } = await file.tree();
  const text = textIn(file);
  /** A signature is checked and a sum is made without asking anybody. The browser has no such module, so only the domain may, and one file of the simulator for its invented keys. */
  const may = /^src\/[^/]+\/domain\//.test(file.path) ? PURE_NAMES : INVENTED_KEYS[file.path] ?? (file.path === KEYS_BEFORE && isBefore(repo) ? Object.values(INVENTED_KEYS)[0] : {});
  const reckons = (at) => {
    const here = [...walk(root)].filter(({ node }) => node.type === 'import_statement' && node.line === at.line);
    return here.length > 0 && here.every(({ node }) => { const names = [...walk(node)].filter(({ node: one }) => one.type === 'import_specifier').map(({ node: one }) => text(child(one, 'name'))); return names.length > 0 && names.every((name) => may[at.name]?.includes(name)); });
  };
  const imports = (await sourcesOf(file)).filter((one) => !(one.name && may[one.name] && reckons(one))).filter(({ name }) => name === null || (!isOwn(name) && !PURE_PACKAGES.includes(name)));
  return [
    ...imports.map(({ line, name }) => ({ line, message: name === null ? 'imports a module by a computed name; name it, so the law can see where it leads' : `imports ${name}; put it behind a port, and import it in the port's adapter` })),
    ...(await outsideNamesOf(file)).map(({ line, name }) => ({ line, message: `reaches ${name}; take what you need from a port or an argument` })),
  ];
}
