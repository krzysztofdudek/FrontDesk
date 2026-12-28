import { asksIn } from './lib/asks.mjs';
import { ASKS, FILES, HOMES, ONE_WAY, SIGNS_FOR_ITSELF } from './lib/project.mjs';
import { child, isOwn, outsideNamesOf, sourcesOf, textIn, walk } from './lib/tree.mjs';

const CAREFUL = 'src/careful/';
const FS = /^node:fs(\/promises)?$/;
const READS = /^(readFile|readdir|readlink|realpath|stat|lstat|statfs|access|exists|watch|createReadStream|constants)(Sync)?$/;
const SHELL = /['"`](\/(usr\/)?bin\/)?(ba|z|da|k)?sh['"`]/;
/** What makes a private key or uses one. */
const SIGNS = /^(sign|createSign|createPrivateKey|generateKey|generateKeySync|generateKeyPair|generateKeyPairSync|createECDH)$/;
const HIDDEN = ['getBuiltinModule', 'createRequire', 'binding', 'dlopen'];

/** Where npm keeps public packages. Any other address is somebody's own, or a program nobody has published. */
const PUBLISHED = 'https://registry.npmjs.org/';

/** What `package.json` and `package-lock.json` bring in. Only the tools of development may come from outside. */
function packagesIn(file) {
  const out = [];
  let said;
  try { said = JSON.parse(file.lines.join('\n')); } catch { return [{ line: 1, message: 'cannot be read as JSON' }]; }
  const add = (key, message) => out.push({ line: Math.max(0, file.lines.findIndex((line) => line.includes(JSON.stringify(key)))) + 1, message });
  const whole = file.path === 'package-lock.json' ? said.packages?.[''] ?? {} : said;
  for (const key of ['dependencies', 'optionalDependencies', 'peerDependencies', 'bundleDependencies', 'bundledDependencies']) if (Object.keys(whole[key] ?? {}).length) add(key, `ships a package by ${key}; Front Desk takes none, and what development needs stands in devDependencies`);
  if (file.path !== 'package-lock.json') return out;
  if (!said.packages) out.push({ line: 1, message: 'lists no packages; let npm write this file' });
  for (const [place, one] of Object.entries(said.packages ?? {})) {
    if (place === '') continue;
    if (one.dev !== true) add(place, `${place} would ship; only a package of development may stand here`);
    if (!one.resolved?.startsWith(PUBLISHED) || !one.integrity) add(place, `${place} does not come from ${PUBLISHED} with its sum, so nobody can say what it is`);
  }
  return out;
}

/** Each statement that begins a change of a file and does not wait for it. No type check finds it, and what is told as done may not be. */
function notWaitedFor(all, text) {
  const first = (node) => /^(?:void\s|[\s(])*([\w$]+)/.exec(text(node))?.[1];
  const names = new Set(['Promise', 'promises']);
  for (const { node } of all) if (node.type === 'import_statement' && text(child(node, 'source')).slice(1, -1) === 'node:fs/promises') for (const { node: one } of walk(node)) if (one.type === 'identifier') names.add(text(one));
  const own = all.flatMap(({ node }) => node.type === 'function_declaration' ? [[node, node]] : node.type === 'variable_declarator' && child(node, 'value')?.type === 'arrow_function' ? [[node, child(node, 'value')]] : []);
  const later = (made) => /^async\b/.test(text(made)) || /^:\s*Promise</.test(text(child(made, 'return_type'))) || (child(made, 'body')?.type === 'call_expression' && names.has(first(child(made, 'body'))));
  for (let known = 0; known !== names.size;) { known = names.size; for (const [named, made] of own) if (later(made)) names.add(text(child(named, 'name'))); }
  return all.filter(({ node }) => node.type === 'expression_statement' && names.has(first(node))).map(({ node }) => ({ line: node.line, message: `does not wait for ${first(node)}, so a write may be told as done before it is; put await before it` }));
}

export async function check({ files: [file] }) {
  if (/^package(-lock)?\.json$/.test(file.path)) return packagesIn(file);
  const { root } = await file.tree();
  const text = textIn(file);
  const all = [...walk(root)];
  const out = [];
  for (const { line, name } of await sourcesOf(file)) {
    if (name === null) { out.push({ line, message: 'imports a module by a computed name; name it, so the law can see where it leads' }); continue; }
    if (isOwn(name)) continue;
    if (!name.startsWith('node:')) { out.push({ line, message: `imports ${name}; Front Desk takes no package, and what comes with Node is written with node:` }); continue; }
    const way = ONE_WAY[/^node:([^/]+)/.exec(name)[1]];
    if (way !== undefined && ![way].flat().includes(file.path)) out.push({ line, message: way ? `uses ${name} by itself; only ${[way].flat().join(' and ')} may` : `uses ${name}, which nothing here needs` });
  }
  out.push(...await asksIn(file));
  if (file.path.startsWith(CAREFUL)) out.push(...notWaitedFor(all, text));
  for (const { line, name } of await outsideNamesOf(file)) if (['fetch', 'WebSocket', 'EventSource'].includes(name)) out.push({ line, message: `reaches the network by ${name}, which knows no largest size and goes where an answer sends it; ${ASKS} asks with request from node:https` });
  for (const { node, parent } of all) {
    if (node.type === 'call_expression') {
      const [called, given] = [text(child(node, 'function')), child(node, 'arguments')];
      const first = given?.children.find((one) => one.named);
      const says = (name) => [...walk(given)].some(({ node: one }) => (one.type === 'shorthand_property_identifier' && text(one) === name) || (one.type === 'pair' && text(child(one, 'key')) === name && !/^(0|undefined|null|Infinity)$/.test(text(child(one, 'value')))));
      const isFile = given?.children.filter((one) => one.named).some((one) => one.type === 'object' && says('path') && !says('port'));
      if (/\.listen$/.test(called) && !isFile && !given.children.some((one) => HOMES.includes(text(one).slice(1, -1)))) out.push({ line: node.line, message: `listens to more than this computer; name '${HOMES.join("' or '")}' beside the port, or { path } for a file` });
      if (/^(execFile|spawn|fork)(Sync)?$/.test(called) && first && !says('timeout')) out.push({ line: node.line, message: `starts a program without a limit; give ${called} a timeout` });
    }
    if (file.path !== FILES && node.type === 'import_statement' && FS.test(text(child(node, 'source')).slice(1, -1))) {
      const names = [...walk(node)].filter(({ node: one }) => one.type === 'import_specifier').map(({ node: one }) => one);
      const say = `${FILES} writes beside, renames in one move, and says when there is no room`;
      if (!names.length) out.push({ line: node.line, message: `takes the whole module for files; name what you read. ${say}` });
      for (const one of names) if (!READS.test(text(child(one, 'name')))) out.push({ line: one.line, message: `changes files by itself with ${text(child(one, 'name'))}; ${say}` });
    }
    if (node.type === 'call_expression' && SHELL.test(text(child(node, 'arguments')))) out.push({ line: node.line, message: 'starts a shell; start the program itself with a list of arguments' });
    if (node.type === 'pair' && text(child(node, 'key')) === 'shell' && text(child(node, 'value')) !== 'false') out.push({ line: node.line, message: 'starts a shell; start the program itself with a list of arguments' });
    if (/identifier/.test(node.type) && SIGNS.test(text(node)) && (parent?.type === 'import_specifier' || (parent?.type === 'member_expression' && node.field === 'property') || (parent?.type === 'call_expression' && node.field === 'function')) && !SIGNS_FOR_ITSELF.some((place) => file.path.startsWith(place))) out.push({ line: node.line, message: `makes or uses a private key with ${text(node)}; ${SIGNS_FOR_ITSELF.join(' and ')} do, and hand out none` });
    if (/identifier/.test(node.type) && HIDDEN.includes(text(node))) out.push({ line: node.line, message: `takes a module by ${text(node)}, where the law cannot see it; import it by its name` });
    if (/identifier/.test(node.type) && ['exec', 'execSync'].includes(text(node)) && parent?.type === 'import_specifier') out.push({ line: node.line, message: `uses ${text(node)}, which gives a text to a shell; start a program with a list of arguments` });
  }
  return out;
}
