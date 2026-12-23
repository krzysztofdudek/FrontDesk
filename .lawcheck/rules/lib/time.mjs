import { child, sourcesOf, textIn, walk } from './tree.mjs';

const TIMERS = new Set(['setTimeout', 'setInterval', 'setImmediate', 'Atomics']);
const CHANCE = new Set(['randomUUID', 'randomBytes', 'randomInt', 'getRandomValues']);
/** These answer in the time zone of the computer they run on, which is not the person's. */
const HERE = /^get(Hours|Minutes|Day|Date|Month|FullYear|TimezoneOffset)$/;
/** These say an hour or a day in words, in the zone of this computer unless one is named. */
const WORDED = /(^Intl\.DateTimeFormat|\.toLocale(Time|Date)String)$/;
const ZONELESS = /^to(Time|Date)String$/;
const NAMED = new Set(['identifier', 'property_identifier', 'shorthand_property_identifier', 'shorthand_property_identifier_pattern']);
/** What each may do without reading the clock or rolling a die. */
const RECKONS = { Date: (name) => ['parse', 'UTC'].includes(name), Math: (name) => name !== 'random', Temporal: (name) => name !== 'Now' };

/** Whether `Date`, `Math` or `Temporal` is read here, rolled, or passed on under another name. Reckoning with it is fine. */
function reads(node, parent, text) {
  if (parent?.type === 'member_expression' && node.field === 'object') return !RECKONS[text(node)](text(child(parent, 'property')));
  if (/type_identifier|type_annotation/.test(parent?.type)) return false;
  if (text(node) !== 'Date') return true;
  if (parent?.type === 'new_expression') return !child(parent, 'arguments')?.children.some((one) => one.named);
  return parent?.type !== 'binary_expression';
}

/** Every place of a file that starts a timer, reads the clock or rolls a die: { line, kind, what }. */
export async function timeIn(file) {
  const { root } = await file.tree();
  const text = textIn(file);
  const out = new Map();
  const say = (line, kind, what) => out.set(line, { line, kind, what });
  for (const { line, name } of await sourcesOf(file)) if (name && /^(node:)?timers(\/promises)?$/.test(name)) say(line, 'timer', `imports ${name}`);
  for (const { node, parent } of walk(root)) {
    if (['call_expression', 'new_expression'].includes(node.type)) {
      const called = text(child(node, 'function') ?? child(node, 'constructor'));
      const zoned = [...walk(child(node, 'arguments'))].some(({ node: one }) => (one.type === 'pair' && text(child(one, 'key')) === 'timeZone') || (one.type === 'shorthand_property_identifier' && text(one) === 'timeZone'));
      if ((WORDED.test(called) || (/\.toLocaleString$/.test(called) && /\bDate\b/.test(called))) && !zoned) say(node.line, 'clock', `says an hour with ${called.split('.').pop()} and names no timeZone, so it is that of this computer`);
    }
    if (!NAMED.has(node.type)) continue;
    const name = text(node);
    // A socket has a `setTimeout` of its own. The machine's comes alone or from `self`.
    const owner = parent?.type === 'member_expression' && node.field === 'property' ? text(child(parent, 'object')) : undefined;
    if (TIMERS.has(name) && (node.type !== 'property_identifier' || owner === 'self' || parent?.type === 'pair_pattern')) say(node.line, 'timer', `uses ${name}`);
    else if (CHANCE.has(name)) say(node.line, 'chance', `uses ${name}`);
    else if (HERE.test(name) && owner !== undefined) say(node.line, 'clock', `asks ${name}, which answers in the time zone of this computer`);
    else if (ZONELESS.test(name) && owner !== undefined) say(node.line, 'clock', `uses ${name}, which answers in the time zone of this computer`);
    else if (name === 'hrtime') say(node.line, 'clock', 'uses hrtime');
    else if (node.type !== 'identifier') continue;
    else if (name === 'performance' && parent?.type === 'member_expression') say(node.line, 'clock', 'uses performance');
    else if (Object.hasOwn(RECKONS, name) && reads(node, parent, text)) say(node.line, name === 'Math' ? 'chance' : 'clock', `reads ${text(parent).split('\n')[0].slice(0, 40)}`);
    // The machine as one object hides which of its names is taken.
    else if (['globalThis', 'global'].includes(name) || (name === 'self' && parent?.type === 'subscript_expression')) say(node.line, 'clock', `takes something from ${name}`);
  }
  return [...out.values()];
}
