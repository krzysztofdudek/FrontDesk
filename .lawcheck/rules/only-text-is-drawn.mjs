// What an agent wrote reaches the screen as text. No file of the page makes elements out of a text, and an address that an
// agent wrote goes through one file, which lets only https out and never into the page.
import { letsIn } from './lib/lets-in.mjs';
import { PAGE_WAYS } from './lib/project.mjs';
import { child, textIn, walk } from './lib/tree.mjs';

const MAKES = new Set(['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'srcdoc', 'DOMParser', 'createContextualFragment', 'setHTMLUnsafe', 'parseHTMLUnsafe', 'eval', 'Function', 'createAttribute', 'createAttributeNS', 'write', 'writeln']);
/** Chrome registers no worker whose address is a plain text. This gives back one address, whatever it is handed, and the policy of the page allows no second one. */
const WORKER = "globalThis.trustedTypes?.createPolicy('worker', { createScriptURL: () => '/worker.js' })";
const LEADS = /^(href|src|action|formaction|poster|style)$/;
/** A place inside the page, and one value handed to the styles; `screen.js` sets it with setProperty, so it cannot bring a second one. */
const HARMLESS = { href: /^[`'"]#/, style: /^`--[\w-]+: ?\$\{[^}]*\}`$/ };

export async function check({ files: [file] }) {
  if (!file.path.endsWith('.js')) return file.lines.flatMap((line, index) => (/\son\w+\s*=|javascript:|<script(?![^>]*\ssrc=)/i.test(line) ? [{ line: index + 1, message: 'holds a script inside the page; every script is a file of its own' }] : []));
  const { root } = await file.tree();
  const text = textIn(file);
  const all = [...walk(root)];
  const worker = file.path === PAGE_WAYS.notices ? all.find(({ node }) => node.type === 'call_expression' && text(node).replace(/\s+/g, ' ') === WORKER)?.node : undefined;
  return [...letsIn(all, text), ...all.flatMap(({ node, parent }) => {
    const at = { line: node.line };
    if (/identifier/.test(node.type) && text(node) === 'trustedTypes' && !(worker && node.start >= worker.start && node.end <= worker.end)) return [{ ...at, message: `uses trustedTypes, which can let a text run; ${PAGE_WAYS.notices} alone does, once, as ${WORKER}` }];
    if (/identifier/.test(node.type) && MAKES.has(text(node)) && !(parent?.type === 'pair' && node.field === 'key' && /^write/.test(text(node)))) return [{ ...at, message: `uses ${text(node)}, which makes elements or code out of a text; describe the element, and ${PAGE_WAYS.screen} makes it` }];
    if (['string', 'template_string'].includes(node.type) && /^.\s*<\/?[a-z][^>]*>/i.test(text(node))) return [{ ...at, message: `holds an element as text (${text(node).slice(0, 20)}); describe it, and ${PAGE_WAYS.screen} makes it` }];
    if (node.type === 'shorthand_property_identifier' && LEADS.test(text(node))) return [{ ...at, message: `gives ${text(node)} a value that an agent could have written; take it from outside(…) or fileOf(…) of ${PAGE_WAYS.address}` }];
    if (file.path === PAGE_WAYS.screen && node.type === 'call_expression' && /^(Object\.(assign|defineProperty|defineProperties)|Reflect\.set)$/.test(text(child(node, 'function')))) return [{ ...at, message: 'copies whatever the drawing holds into an element; set each attribute by its name' }];
    if (file.path === PAGE_WAYS.screen && node.type === 'assignment_expression' && child(node, 'left')?.type === 'subscript_expression') return [{ ...at, message: 'sets a field of an element by a computed name; set each attribute by its name' }];
    if (node.type === 'call_expression' && /\.(set|toggle)Attribute(NS)?$/.test(text(child(node, 'function')))) {
      const named = child(node, 'arguments').children.filter((one) => one.named)[/NS$/.test(text(child(node, 'function'))) ? 1 : 0];
      if (named?.type !== 'string' || /^.(on|srcdoc)/i.test(text(named))) return [{ ...at, message: `sets an attribute by a computed name, or one that runs a text (${text(named).slice(0, 20)}); write each harmless name by itself` }];
    }
    if (node.type !== 'pair') return [];
    const [key, value] = [text(child(node, 'key')).replace(/['"]/g, ''), child(node, 'value')];
    if (/^on(?!e$|ly$|ce$)[a-z]/.test(key) && ['string', 'template_string'].includes(value.type)) return [{ ...at, message: `gives ${key} a text to run; name the act, and ${PAGE_WAYS.screen} listens` }];
    if (key === 'tag' && /^['"`](object|embed|script|base|meta|link)['"`]$/.test(text(value))) return [{ ...at, message: `draws ${text(value)}, which can load or run something; the page has no use for it` }];
    if (!LEADS.test(key) || value.type === 'string' || HARMLESS[key]?.test(text(value)) || (value.type === 'call_expression' && /^(outside|fileOf)$/.test(text(child(value, 'function'))))) return [];
    return [{ ...at, message: `gives ${key} a value that an agent could have written; take it from outside(…) or fileOf(…) of ${PAGE_WAYS.address}` }];
  })];
}
