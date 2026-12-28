// A door that nobody listed is open to whoever finds it. All of them stand in one list, each with who may ask.
import { ANYBODY } from './lib/allowed.mjs';
import { ANYBODY_BEFORE, isBefore, WHO_BEFORE } from './lib/leaving.mjs';
import { letsIn } from './lib/lets-in.mjs';
import { DOORS, LISTENS, WHO } from './lib/project.mjs';
import { child, sourcesOf, textIn, walk } from './lib/tree.mjs';

const ADDRESS = /^(address|path|pathname|url|route)$/i;
const TELLS = /forbidden|not[- _](your|allowed|permitted|for[- _]you)|no[- _](access|permission|rights)|denied/i;

export async function check({ files: [file], repo }) {
  const { root } = await file.tree();
  const text = textIn(file);
  const all = [...walk(root)];
  const [before, asks] = [isBefore(repo), all.some(({ node }) => node.type === 'call_expression' && /(^|\.)opens$/.test(text(child(node, 'function'))))];
  const say = (node, message) => ({ line: node.line, message });
  const members = (node) => node.children.filter(({ type }) => ['pair', 'shorthand_property_identifier', 'spread_element'].includes(type));
  const value = (node, key) => child(members(node).find((one) => text(child(one, 'key')) === key) ?? { children: [] }, 'value');
  const out = all.flatMap(({ node }) => {
    if (node.type === 'number' && text(node) === '403') return [say(node, 'says "forbidden", which tells that something is there; answer as if it did not exist')];
    if (['string', 'template_string'].includes(node.type) && TELLS.test(text(node))) return [say(node, `tells that something is there (${text(node).slice(0, 30)}); answer as if it did not exist`)];
    if (node.type === 'object' && text(value(node, 'status')) === '404' && members(node).length > 1) return [say(node, 'answers "nothing here" with more than that; every such answer is the same, or the difference tells what is hidden')];
    return [];
  });
  out.push(...letsIn(all, text));
  if (file.path === LISTENS && !before && !asks) out.push({ message: `opens the doors of the page and never asks opens(…); a computer that must not see it, and a page of a stranger, get in` });
  if (file.path !== DOORS) {
    const isAddress = (node) => ADDRESS.test(text(node?.type === 'member_expression' ? child(node, 'property') : node));
    if (file.path !== LISTENS) for (const { line, name } of await sourcesOf(file)) if (/careful\/hears\.ts$/.test(name ?? '')) out.push({ line, message: `listens by itself; ${LISTENS} does, and looks into ${DOORS}` });
    for (const { node } of all) {
      if (['string', 'template_string'].includes(node.type) && /^.\/[\w-]/.test(text(node))) out.push(say(node, `names the address ${text(node)}; a door stands in ${DOORS}, with who may ask`));
      const asked = node.type === 'member_expression' ? child(node, 'object') : node.type === 'binary_expression' ? [child(node, 'left'), child(node, 'right')].find(isAddress) : node.type === 'switch_statement' ? child(node, 'value')?.children.find(({ named }) => named) : node.type === 'subscript_expression' ? child(node, 'object') : null;
      if (asked && isAddress(asked)) out.push(say(node, `looks into the address by itself (${text(node).slice(0, 30)}); ask doorOf(…) of ${DOORS}`));
    }
    return out;
  }
  const doors = all.filter(({ node }) => node.type === 'object' && node.children.some((one) => text(child(one, 'key')) === 'path'));
  if (!doors.length) out.push({ message: 'lists no door, so nothing says who may ask' });
  for (const { node } of doors) {
    const [name, who] = ['name', 'who'].map((key) => text(value(node, key)).slice(1, -1));
    if (value(node, 'who')?.type !== 'string' || !(before ? [...WHO, ...WHO_BEFORE] : WHO).includes(who)) out.push(say(node, `the door ${name || text(value(node, 'path'))} does not say who may ask; write one of ${WHO.join(', ')}`));
    else if (who === 'anybody' && !ANYBODY[name]?.trim() && !(before && ANYBODY_BEFORE.includes(name))) out.push(say(node, `the door ${name} is open to anybody; that is the owner's decision, with its reason in ANYBODY, .lawcheck/rules/lib/allowed.mjs`));
  }
  return out;
}
