// Runs the script of docs/prototype.html without a browser, and gives what it draws in each of its states as text.
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { ASKS, ROW } from '../sim/worlds/hanna-asks.ts';
import { rowsOf } from '../src/page/state/waits.js';

const PAGE = new URL('../docs/prototype.html', import.meta.url);
/** What stands inside a line. Any other element begins a new one. */
const INLINE = /^(b|i|em|u|q|span)$/;
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"' };

const NAMES = Object.fromEntries(Object.entries(ROW).map(([name, row]) => [row, name]));
/** The prototype names the questions by a word of its own, and the ones that only fill a list by a number. */
const nameOf = ({ id, item }) => (item.shown.text === ASKS.money().shown.text ? 'money' : NAMES[id]) ?? (/^2\d\d$/.test(item.item) ? `x${Number(item.item) - 200}` : id);
/** In which order the page has the questions, and which one is open, in the words of the prototype. The prototype has its own order. */
export function orderOf(state) {
  const rows = rowsOf(state);
  const row = rows.find(({ id }) => id === state.open?.id);
  return { order: rows.map(nameOf), open: row ? nameOf(row) : null };
}

/** An element that takes everything and says nothing. */
const nothing = () => new Proxy(function none() {}, {
  get: (_target, name) => name === Symbol.toPrimitive ? () => '' : name === Symbol.iterator ? function* none() {} : name === 'length' ? 0 : nothing(),
  set: () => true, apply: () => nothing(), construct: () => nothing(),
});

export function openPrototype() {
  const text = readFileSync(PAGE, 'utf8');
  const script = text.slice(text.lastIndexOf('<script>') + 8, text.lastIndexOf('</script>'));
  let drawn = '';
  const element = () => new Proxy({ dataset: {}, style: nothing(), classList: nothing(), querySelectorAll: () => [], querySelector: () => null, childNodes: [], attributes: [], children: [], firstChild: null, getAttribute: () => null, hasAttribute: () => false, cloneNode: () => element() }, {
    get: (own, name) => name in own ? own[name] : nothing(),
    set: (own, name, value) => { if (name === 'innerHTML') drawn = String(value) || drawn; own[name] = value; return true; },
  });
  const app = element();
  const document = new Proxy({ querySelector: (what) => what === '#app' ? app : element(), documentElement: element(), body: element(), fonts: { addEventListener() {} } }, { get: (own, name) => name in own ? own[name] : nothing() });
  const world = { document, location: { hash: '#home/bare' }, history: { replaceState() {} }, addEventListener() {}, innerWidth: 1600, innerHeight: 1000, performance: { now: () => 0 }, setTimeout: () => 0, clearTimeout() {}, decodeURIComponent, Intl, Date };
  world.window = world;
  createContext(world);
  runInContext(script, world);
  const { FD } = world;
  return {
    states: FD.STATES.map(([name, group, title, who]) => ({ name, group, title, who: [...who] })),
    /** The page of one state, as the prototype writes it. `order` puts the questions into another order first, and `open` is the one that then stands open where the state itself only takes the first. */
    drawn(state, who, dev, { order = null, open = null } = {}) {
      FD.setL({ state, who, dev, look: 'dark' });
      if (order === null) return drawn;
      const place = (id) => { const at = order.indexOf(id); return at < 0 ? order.length : at; };
      const { S } = FD;
      const isFirst = S.waits[0] === S.q && S.changing === null;
      S.waits.sort((a, b) => place(a) - place(b));
      if (isFirst && open !== null) S.q = open;
      FD.draw();
      return drawn;
    },
    /** The lines of that state, with what is only said to a screen reader. */
    lines(state, who, dev, how) { return linesOf(this.drawn(state, who, dev, how)); },
  };
}

export function linesOf(html) {
  const lines = [''];
  /** Bold inside a sentence stays in its line; a title of the same element is one of its own. */
  const text = html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/(<(?:p|li)>[^<]*)<strong>(.*?)<\/strong>/g, '$1$2');
  for (const [part, tag, more] of text.matchAll(/<\/?([a-z\d]+)([^>]*)>|[^<]+/g)) {
    if (tag === undefined) { lines[lines.length - 1] += part; continue; }
    if (INLINE.test(tag)) continue;
    for (const [, said] of (more ?? '').matchAll(/(?:aria-label|placeholder)="([^"]*)"/g)) lines.push(said);
    lines.push('');
  }
  return lines.map((line) => line.replace(/&\w+;/g, (one) => ENTITIES[one] ?? one).replace(/\s+/g, ' ').trim()).filter(Boolean);
}
