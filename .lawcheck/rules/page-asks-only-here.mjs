// The page reaches the network, the memory of the browser and the screen through one file each. So a test can stand in for all
// of them, nothing of another area is kept by accident, and nobody elsewhere hears who opens the page.
import { KNOWN_PLACES } from './lib/allowed.mjs';
import { PAGE_ALONE, PAGE_WAYS } from './lib/project.mjs';
import { child, sourcesOf, textIn, walk } from './lib/tree.mjs';

const WAYS = [
  [/^(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|WebTransport|RTCPeerConnection)$/, PAGE_WAYS.network],
  [/^(localStorage|sessionStorage|indexedDB|caches|cookie|cookieStore)$/, PAGE_WAYS.storage],
];
const BROWSER = /^(window|document|navigator|location|history|self|globalThis)$/;
const OUT = /(?:https?:|wss?:)?\/\/(?=[\w-]+\.)([\w.-]+)/g;

export async function check({ files: [file] }) {
  const out = file.lines.flatMap((line, index) => [...line.matchAll(OUT)].filter(([, place]) => !KNOWN_PLACES[place]?.trim()).map(([whole]) => ({ line: index + 1, message: `names ${whole}; the page loads nothing from elsewhere, for whoever sends it would hear who opens the page and could change it` })));
  if (/\.css$/.test(file.path)) file.lines.forEach((line, index) => { if (/@import/.test(line)) out.push({ line: index + 1, message: 'takes in another style; name it in the page, which names every file it loads' }); });
  if (!file.path.endsWith('.js')) return out;
  const { root } = await file.tree();
  const text = textIn(file);
  const device = file.path.startsWith('src/page/device/');
  for (const { line, name } of await sourcesOf(file)) if (name === null || !/^\.\.?\//.test(name)) out.push({ line, message: `imports ${name ?? 'by a computed name'}; the page takes only its own files, by their names` });
  for (const { node, parent } of walk(root)) {
    if ((node.type === 'call_expression' && /(^|\.)addEventListener$/.test(text(child(node, 'function'))) && /^['"`]fetch['"`]$/.test(text(child(node, 'arguments').children.find(({ named }) => named)))) || (/identifier/.test(node.type) && text(node) === 'onfetch')) { out.push({ line: node.line, message: 'answers for the page; then a device goes on with an old one, or with that of somebody else. The page always comes from its desk' }); continue; }
    if (!/identifier/.test(node.type) || (parent?.type === 'pair' && node.field === 'key') || ['formal_parameters'].includes(parent?.type)) continue;
    const name = text(node);
    const way = WAYS.find(([names]) => names.test(name))?.[1];
    /** The first file says that the page did not load, so it cannot ask through a file that did not come. */
    if (name === 'fetch' && file.path === PAGE_ALONE[0]) continue;
    if (way && way !== file.path && (node.type === 'identifier' || parent?.type === 'member_expression')) out.push({ line: node.line, message: `uses ${name}; ${way} is the one file of the page that does` });
    else if (!device && !PAGE_ALONE.includes(file.path) && node.type === 'identifier' && BROWSER.test(name)) out.push({ line: node.line, message: `reaches ${name}; the files of src/page/device/ do, and hand in what this one needs` });
  }
  return out;
}
