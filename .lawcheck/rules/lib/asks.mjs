// The one file that asks another computer. A page must not be able to tell a carrier from a phone, so it asks with
// `request`, which adds no header of its own. `request` promises nothing by itself; what it must be told stands here.
import { ASKS, HOME } from './project.mjs';
import { child, textIn, walk } from './tree.mjs';

/** What may be taken from a module that reaches the network. Types may be taken freely. Without a certificate the one file asks under a name of its own, so that no call can be taken for the other. */
const takenFrom = (path) => ({ 'node:https': ['request'], 'node:http': [path === ASKS ? 'request as askHere' : 'createServer'], 'node:net': ['connect'] });
/** What `request` may be told. Everything else there can change who answers, or whether the answer has to prove its name. */
const TOLD = ['method', 'headers', 'signal'];
/** What `askHere` may be told. The address is the number: the name `localhost` can lead to another program, which holds the same port at the other address of this computer. Without `agent: false` Node hands the call to the proxy that the surroundings name. */
const TOLD_HERE = ['port', 'path', ...TOLD];
const FIXED_HERE = { host: `'${HOME}'`, agent: 'false' };
const TRUST = /^(rejectUnauthorized|checkServerIdentity|setDefaultCACertificates|NODE_TLS_REJECT_UNAUTHORIZED|globalAgent)$/;
const LEAVES = ['break_statement', 'return_statement', 'throw_statement'];

const WITHOUT_LIMIT = 'asks without a limit; give it signal: AbortSignal.timeout(…), which counts to the end of the answer';
const isLimited = (said) => /\bAbortSignal\.timeout\(/.test(said.find(([key]) => key === 'signal')?.[1] ?? '');

/** What a file does with the network that `ask` could not vouch for. */
export async function asksIn(file) {
  const { root } = await file.tree();
  const text = textIn(file);
  const all = [...walk(root)];
  const out = [];
  const say = (node, message) => out.push({ line: node.line, message });
  const word = (node) => (/identifier/.test(node.type) ? text(node) : node.type === 'string' ? text(node).slice(1, -1) : '');

  for (const { node } of all) {
    if (TRUST.test(word(node))) say(node, `touches ${word(node)}; whoever answers proves its name by a certificate, always`);
    if (word(node) === 'location' && /^src\/(careful|[^/]+\/adapters)\//.test(file.path)) say(node, 'reads where an answer sends it; what was asked for is there, or it is not');
    const from = ['import_statement', 'export_statement'].includes(node.type) ? text(child(node, 'source')).slice(1, -1) : node.type === 'call_expression' && text(child(node, 'function')) === 'import' ? text(child(node, 'arguments')).slice(2, -2) : '';
    const may = takenFrom(file.path)[from];
    if (!may || /^import\s+type\b/.test(text(node))) continue;
    const names = [...walk(node)].filter(({ node: one }) => one.type === 'import_specifier').map(({ node: one }) => one).filter((one) => !/^type\s/.test(text(one)));
    if (node.type !== 'import_statement' || /^import\s+[^{'"\s]/.test(text(node)) || names.some((one) => !may.includes(text(one)))) say(node, `takes more than ${may} from ${from}; import { ${may} } by that name, and types`);
  }
  if (file.path !== ASKS) return out;

  let asks = null;
  for (const { node, parent } of all) {
    if (node.type === 'identifier' && ['request', 'connect', 'askHere'].includes(text(node)) && !['import_specifier', 'type_query'].includes(parent.type) && !(parent.type === 'call_expression' && node.field === 'function')) say(node, `hands ${text(node)} on under another name; call it here`);
    if (node.type !== 'call_expression') continue;
    const [called, given] = [text(child(node, 'function')), child(node, 'arguments').children.filter((one) => one.named)];
    const pairs = (object) => object.children.filter((one) => one.named && one.type !== 'comment').map((one) => (one.type === 'shorthand_property_identifier' ? [text(one), text(one)] : one.type === 'pair' ? [text(child(one, 'key')), text(child(one, 'value'))] : ['…', '']));
    if (called === 'connect' && !(given[0]?.type === 'object' && pairs(given[0]).every(([key]) => key === 'path'))) say(node, 'reaches more than this computer without a certificate; connect takes { path } alone');
    if (called === 'askHere') {
      asks ??= node;
      const said = given[0]?.type === 'object' ? pairs(given[0]) : [];
      for (const [key, value] of Object.entries(FIXED_HERE)) if (!said.some(([name]) => name === key) || said.some(([name, its]) => name === key && its !== value)) say(node, `asks without a certificate and may leave this computer; begin with { ${Object.entries(FIXED_HERE).map((one) => one.join(': ')).join(', ')} }, written out`);
      for (const [key] of said) if (!Object.hasOwn(FIXED_HERE, key) && !TOLD_HERE.includes(key)) say(node, `tells askHere ${key}; beside ${Object.keys(FIXED_HERE).join(' and ')} it may be told ${TOLD_HERE.join(', ')}`);
      if (!isLimited(said)) say(node, WITHOUT_LIMIT);
    }
    if (called === 'request') {
      asks ??= node;
      if (given[1]?.type !== 'object') { say(node, `asks with settings that cannot be read here; write { ${TOLD.join(', ')} } behind the address`); continue; }
      const said = pairs(given[1]);
      for (const [key] of said) if (!TOLD.includes(key)) say(node, `tells request ${key}; it may be told ${TOLD.join(', ')}, because the rest can change who answers and whether it is believed`);
      if (!isLimited(said)) say(node, WITHOUT_LIMIT);
    }
    if (/\.(pipe|toArray|read)$/.test(called) || (/\.(on|once|addListener)$/.test(called) && /^['"`](data|readable)['"`]$/.test(text(given[0])))) say(node, 'reads an answer without a largest size; read it with for await and leave when it is too much');
  }
  const loops = all.filter(({ node }) => node.type === 'for_in_statement' && /^for\s+await\b/.test(text(node))).map(({ node }) => node);
  const ends = (loop) => [...walk(loop)].some(({ node }) => node.type === 'if_statement' && /[<>]/.test(text(child(node, 'condition'))) && [...walk(child(node, 'consequence'))].some(({ node: one }) => LEAVES.includes(one.type)));
  for (const loop of loops) if (!ends(loop)) say(loop, 'reads an answer without a largest size; count what came and leave when it is too much');
  if (asks && !loops.length) say(asks, 'does not read its answer here; read it with for await, up to a largest size');
  return out;
}
