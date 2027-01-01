// The gallery: every state of sim/worlds drawn by the views that ship, in a real browser, each as one picture of the whole page.
//   node test/gallery.mjs <folder> [<state>…]                  the files as they are now
//   node test/gallery.mjs <folder> --from <commit> [<state>…]  the same states of that commit beside them, and what differs first
//   … --to <commit>     that commit in place of the files as they are now
//   … --devices phone,tablet,computer --looks light,dark --at-once 4
// A name may end with * for every state that begins so. The folder lies outside the repository, and `index.html` in it shows all of it.
// It judges nothing: somebody has to open what differs.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve } from 'node:path';
import * as playwright from 'playwright';
import { copyIn, HERE, pictureIn, pictureOf, pictureOfNotLoaded, SIZES } from './glass.mjs';

const given = process.argv.slice(2);
const option = (name, usual) => { const at = given.indexOf(`--${name}`); return at < 0 ? usual : given.splice(at, 2)[1]; };
const [from, to, devices, looks, atOnce] = [option('from', null), option('to', null), option('devices', 'phone,tablet,computer').split(','), option('looks', 'light,dark').split(','), Number(option('at-once', '4'))];
const [folder, ...asked] = given;
const isInside = (path) => { const way = relative(HERE, resolve(path)); return !way.startsWith('..') && !isAbsolute(way); };
if (!folder || isInside(folder) || devices.some((one) => !SIZES[one]) || looks.some((one) => !['light', 'dark'].includes(one)) || !(atOnce > 0)) {
  console.log('node test/gallery.mjs <folder outside the repository> [--from <commit>] [--to <commit>] [--devices phone,tablet,computer] [--looks light,dark] [<state>…]');
  process.exit(2);
}
const begun = performance.now();
const isAsked = (name) => !asked.length || asked.some((one) => one.endsWith('*') ? name.startsWith(one.slice(0, -1)) : name === one);

/** The files of a commit, in a folder of their own that goes at the end. */
const made = [];
process.on('exit', () => { for (const one of made) rmSync(one, { recursive: true, force: true }); });
function filesOf(commit) {
  const there = mkdtempSync(join(tmpdir(), 'gallery-'));
  made.push(there);
  /** `package.json` says that the scripts are modules. */
  const packed = execFileSync('git', ['archive', '--format=tar', commit, 'package.json', 'src', 'sim'], { cwd: HERE, maxBuffer: 2 ** 30 });
  execFileSync('tar', ['-x', '-C', there], { input: packed });
  return there;
}
const [before, now] = [from && await copyIn(filesOf(from)), await copyIn(to ? filesOf(to) : HERE)];
const NOT_LOADED = 'not-loaded';
const statesIn = (copy) => copy ? { ...copy.STATES, [NOT_LOADED]: { who: [null] } } : {};
const workOf = (copy) => Object.entries(statesIn(copy)).filter(([name]) => isAsked(name)).flatMap(([state, { who, computerOnly }]) => devices.filter((device) => !computerOnly || device === 'computer').flatMap((device) => looks.map((look) => ({ state, device, look, who: who[0] }))));
const nameOf = ({ state, device, look }) => `${state}, ${device}, ${look}.png`;
const [was, is] = [new Map(workOf(before).map((one) => [nameOf(one), one])), new Map(workOf(now).map((one) => [nameOf(one), one]))];
const names = [...new Set([...is.keys(), ...was.keys()])];
if (!names.length) { console.log('No state is called so.'); process.exit(2); }

const browser = await playwright.chromium.launch();
const desk = await (await browser.newContext()).newPage();
const PICTURE = await pictureIn(desk);
for (const one of ['differs', 'alone', 'same']) { rmSync(join(folder, one), { recursive: true, force: true }); mkdirSync(join(folder, one), { recursive: true }); }

/** Both beside each other, and on the right what differs. A page that became longer differs by all that it has more. */
const beside = (pair) => desk.evaluate(async (pictures) => {
  const images = await Promise.all(pictures.map(async (text) => { const image = new Image(); image.src = `data:image/png;base64,${text}`; await image.decode(); return image; }));
  const [width, height, gap] = [Math.max(...images.map((one) => one.width)), Math.max(...images.map((one) => one.height)), 20];
  const glass = Object.assign(document.createElement('canvas'), { width: width * 3 + gap * 2, height });
  const pen = glass.getContext('2d', { willReadFrequently: true });
  pen.fillStyle = '#888'; pen.fillRect(0, 0, glass.width, height);
  images.forEach((image, n) => pen.drawImage(image, n * (width + gap), 0));
  const [one, other] = [0, 1].map((n) => pen.getImageData(n * (width + gap), 0, width, height));
  let count = 0;
  for (let at = 0; at < other.data.length; at += 4) {
    const differs = [0, 1, 2].some((n) => other.data[at + n] !== one.data[at + n]);
    if (differs) count += 1;
    const pale = 235 + (other.data[at] + other.data[at + 1] + other.data[at + 2]) / 40;
    [other.data[at], other.data[at + 1], other.data[at + 2]] = differs ? [210, 0, 60] : [pale, pale, pale];
  }
  pen.putImageData(other, 2 * (width + gap), 0);
  return { share: (100 * count) / (width * height), picture: glass.toDataURL('image/png').split(',')[1] };
}, pair.map((picture) => picture.toString('base64')));

const done = [];
const left = [...names];
async function worker() {
  for (let name = left.shift(); name; name = left.shift()) {
    const drawn = [];
    for (const [copy, one] of [[before, was.get(name)], [now, is.get(name)]]) if (one) drawn.push(one.state === NOT_LOADED ? await pictureOfNotLoaded(browser, copy, one) : await pictureOf(browser, copy, PICTURE, { ...one, isWhole: true }));
    if (drawn.length === 1) { done.push({ name, in: 'alone', share: 0, only: is.has(name) ? 'to' : 'from' }); writeFileSync(join(folder, 'alone', name), drawn[0]); continue; }
    if (drawn[0].equals(drawn[1])) { done.push({ name, in: 'same', share: 0 }); writeFileSync(join(folder, 'same', name), drawn[1]); continue; }
    const { share, picture } = await beside(drawn);
    /** Two files may hold the same points. */
    done.push({ name, in: share === 0 ? 'same' : 'differs', share });
    writeFileSync(join(folder, share === 0 ? 'same' : 'differs', name), share === 0 ? drawn[1] : Buffer.from(picture, 'base64'));
  }
}
await Promise.all(Array.from({ length: atOnce }, worker));
await browser.close();

const all = (where) => done.filter((one) => one.in === where).toSorted((one, other) => other.share - one.share || names.indexOf(one.name) - names.indexOf(other.name));
const [differs, alone, same] = ['differs', 'alone', 'same'].map(all);
const safe = (text) => text.replace(/[&<>"]/g, (one) => `&#${one.codePointAt(0)};`);
const shown = (title, list, wide) => list.length ? `<h2>${title}: ${list.length}</h2><div class="${wide ? 'wide' : 'grid'}">${list.map((one) => { const at = `${one.in}/${encodeURIComponent(one.name)}`; return `<a href="${at}"><img loading="lazy" src="${at}" alt=""><span>${safe(one.name.replace('.png', ''))}${one.share ? `, ${one.share.toFixed(2)} %` : ''}${one.only === 'from' ? ', gone' : ''}</span></a>`; }).join('')}</div>` : '';
writeFileSync(join(folder, 'index.html'), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Gallery</title><style>body{margin:20px;background:#777;color:#fff;font:15px system-ui}a{color:inherit;text-decoration:none}img{display:block;max-width:100%;margin-bottom:4px}.wide{display:grid;gap:24px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px;align-items:start}</style>
${shown('Differ: before, after, and where', differs, true)}${shown(before ? 'Without a pair' : 'All states', alone, false)}${shown('The same', same, false)}`);

for (const { name, share } of differs) console.log(`${share.toFixed(2).padStart(6)} %  ${name}`);
const statesOf = (list) => new Set(list.map(({ name }) => name.split(', ')[0])).size;
console.log(`${names.length} pictures of ${statesOf(done)} states in ${((performance.now() - begun) / 1000).toFixed(0)} s.${before ? ` ${differs.length} pairs of ${statesOf(differs)} states differ, ${same.length} are the same, and ${alone.length} pictures of ${statesOf(alone)} states have no pair.` : ''}`);
