// Takes a picture of the page in the states of docs/prototype.html, beside the prototype in the same state, in a real browser.
//   node test/pictures.mjs <folder> [<state>…]    without a state: those of the six screens
//   … --devices phone,computer --looks light,dark --who hanna --browser chromium
// Each file is named after its state, device and look: the prototype on the left, the page in the middle, and what differs on the right.
// It says how much differs, the most first. It judges nothing: somebody has to look.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as playwright from 'playwright';
import { reach, STATES } from '../sim/worlds/hanna-states.ts';
import { draw, titleOf } from '../src/page/draw/page.js';
import { next } from '../src/page/state/page.js';
import { seen } from '../src/page/state/seen.js';
import { orderOf } from './prototype.mjs';

const SIX = ['home', 'list', 'question', 'question-long', 'consent', 'keys'];
/** The prototype draws a bar of the phone or of the browser over the page. This is what is left below it. */
const SIZES = { phone: { width: 393, height: 798, bar: 54, bottom: 26 }, tablet: { width: 820, height: 1154, bar: 26, bottom: 0 }, computer: { width: 1440, height: 858, bar: 42, bottom: 0 } };
const AT_ONCE = 4;
/** Nobody sees a difference in one colour below this, out of 255. */
const SEEN = 24;
/** A page that goes on measuring itself longer than this never comes to rest. */
const ROUNDS = 12;

const given = process.argv.slice(2);
const option = (name, usual) => { const at = given.indexOf(`--${name}`); return at < 0 ? usual : given.splice(at, 2)[1].split(','); };
const [devices, looks, [who], [browserName]] = [option('devices', ['phone', 'computer']), option('looks', ['light', 'dark']), option('who', ['hanna']), option('browser', ['chromium'])];
const [folder, ...named] = given;
if (!folder) { console.log('node test/pictures.mjs <folder> [<state>…]'); process.exit(2); }
const states = named.includes('all') ? Object.keys(STATES) : named.length ? named : SIX;
mkdirSync(folder, { recursive: true });

const file = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const prototype = file('docs/prototype.html').toString();
const GLASS = file('src/page/index.html').toString().replace(/<script[^>]*><\/script>/g, '')
  .replace('</body>', "<script type=\"module\">import { openScreen, standsWhole } from '/device/screen.js'; import * as keyboard from '/state/keyboard.js'; if (!standsWhole()) throw new Error('the style did not come to its end'); window.glass = openScreen((event) => { window.told(event); return true; }, (from, kind) => window.needs(from, kind), keyboard);</script></body>");
const TYPES = { js: 'text/javascript', css: 'text/css', html: 'text/html', woff2: 'font/woff2' };
const PLACES = { '/shared/both/': 'src/shared/both/', '/words/sentences/': 'src/words/sentences/', '/': 'src/page/' };
function served(address) {
  if (address === '/') return { contentType: 'text/html', body: GLASS };
  if (address === '/picture') return { contentType: 'image/png', body: PICTURE };
  if (address === '/prototype') return { contentType: 'text/html', body: prototype };
  const [start, there] = Object.entries(PLACES).find(([one]) => address.startsWith(one));
  try { return { contentType: TYPES[address.split('.').at(-1)] ?? 'application/octet-stream', body: file(there + address.slice(start.length)) }; } catch { return { status: 404 }; }
}

const browser = await playwright[browserName].launch();
const isChromium = browserName === 'chromium';
const desk = await (await browser.newContext()).newPage();
/** Stands in for every picture of a question. */
const PICTURE = Buffer.from(await desk.evaluate(() => {
  const glass = Object.assign(document.createElement('canvas'), { width: 300, height: 400 });
  const pen = glass.getContext('2d');
  pen.fillStyle = '#f2eada'; pen.fillRect(0, 0, 300, 400);
  pen.strokeStyle = '#2a1f10'; pen.lineWidth = 2; pen.strokeRect(20, 20, 260, 360);
  return glass.toDataURL('image/png').split(',')[1];
}), 'base64');
async function opened(look, { width, height, bottom }, address, scale) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: look, reducedMotion: 'reduce', deviceScaleFactor: scale });
  const page = await context.newPage();
  page.on('pageerror', (error) => { console.log(`the page broke: ${error.message}`); process.exitCode = 1; });
  await page.route('**/*', (route) => { const { pathname } = new URL(route.request().url()); return route.fulfill(served(decodeURIComponent(pathname))); });
  if (isChromium && bottom) await (await context.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom, bottomMax: bottom } });
  return { page, go: () => page.goto(`http://page.example${address}`), close: () => context.close() };
}
/** The prototype moves a little even where movement is off, so what moves is brought to its end first. */
const rests = (page) => page.evaluate(async () => { await document.fonts.ready; for (const one of document.getAnimations()) if (one.effect.getComputedTiming().iterations === 1) one.finish(); else one.cancel(); await new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); }); });

async function ofPrototype(state, device, look, scale) {
  const size = SIZES[device];
  const { page, go, close } = await opened(look, { width: size.width, height: size.height + size.bar }, `/prototype#${state}/${device}/${look}/${who}/bare`, scale);
  await go();
  await page.evaluate(({ order, open }) => {
    const { S, draw } = window.FD;
    const place = (id) => { const at = order.indexOf(id); return at < 0 ? order.length : at; };
    const isFirst = S.waits[0] === S.q && S.changing === null;
    S.waits.sort((one, other) => place(one) - place(other));
    if (isFirst && open !== null) S.q = open;
    Object.assign(S, { fit: {}, long: {}, near: {} });
    draw();
  }, orderOf(reach(state, device, who).state));
  await rests(page);
  const picture = await page.screenshot({ clip: { x: 0, y: size.bar, width: size.width, height: size.height } });
  await close();
  return picture;
}
async function ofPage(name, device, look, scale) {
  const { page, go, close } = await opened(look, SIZES[device], '/', scale);
  const told = [];
  await page.exposeFunction('told', (event) => { told.push(event); });
  await page.exposeFunction('needs', (from, kind) => { told.push({ from, kind }); });
  const { state: reached } = reach(name, device, who);
  /** The invented glass has measured it already. This one is real and measures by itself, as the question was opened and before anything happened to it. */
  const fresh = { ...reached, fits: {}, below: {}, open: reached.open && { ...reached.open, end: null }, drafts: {}, asksWhen: false, finger: null, viewer: null };
  const isOpen = Boolean(reached.open?.item);
  const { fits } = isOpen ? await rested(fresh) : fresh;
  /** Whether it fits was decided as it was opened, and what happened since does not change that. */
  await rested({ ...reached, fits, below: {} }, ({ what }) => !(isOpen && what === 'measured'));
  const picture = await page.screenshot();
  await close();
  return picture;
  async function rested(state, hears = () => true) {
    await go();
    /** The letters are there before anything is measured with them. */
    await page.evaluate(() => Promise.all([...document.fonts].map((one) => one.load())));
    for (let round = 0; ; round += 1) {
      const now = seen(state);
      await page.evaluate(([drawn, title]) => window.glass.show(drawn, title), [draw(now), titleOf(now)]);
      await rests(page);
      const all = told.splice(0).filter(hears);
      for (const { from, kind } of all) if (kind === 'img') await page.evaluate((one) => window.glass.give(one, '/picture'), from);
      const news = all.filter(({ what }) => what);
      if (!all.length) return state;
      if (round === ROUNDS) { console.log(`${name} on a ${device} never comes to rest: ${JSON.stringify(news)}`); process.exitCode = 1; return state; }
      for (const event of news) ({ state } = next(state, { at: state.at, ...event }));
    }
  }
}

/** Puts both beside each other, marks what differs, and says how many points in a hundred that are. */
const beside = (one, other) => desk.evaluate(async ([pictures, seenFrom]) => {
  const images = await Promise.all(pictures.map(async (text) => { const image = new Image(); image.src = `data:image/png;base64,${text}`; await image.decode(); return image; }));
  const [{ width, height }] = images;
  const glass = Object.assign(document.createElement('canvas'), { width: width * 3 + 40, height });
  const pen = glass.getContext('2d', { willReadFrequently: true });
  pen.fillStyle = '#888'; pen.fillRect(0, 0, glass.width, height);
  images.forEach((image, n) => pen.drawImage(image, n * (width + 20), 0));
  const [was, is] = [0, 1].map((n) => pen.getImageData(n * (width + 20), 0, width, height));
  let count = 0;
  for (let at = 0; at < is.data.length; at += 4) {
    const differs = [0, 1, 2].some((n) => Math.abs(is.data[at + n] - was.data[at + n]) > seenFrom);
    if (differs) count += 1;
    const pale = 235 + (is.data[at] + is.data[at + 1] + is.data[at + 2]) / 40;
    [is.data[at], is.data[at + 1], is.data[at + 2]] = differs ? [210, 0, 60] : [pale, pale, pale];
  }
  pen.putImageData(is, 2 * (width + 20), 0);
  return { share: (100 * count) / (width * height), picture: glass.toDataURL('image/png').split(',')[1] };
}, [[one, other].map((picture) => picture.toString('base64')), SEEN]);

const work = states.flatMap((state) => devices.flatMap((device) => looks.map((look) => ({ state, device, look })))).filter(({ state, device }) => STATES[state].who.includes(who) && (!STATES[state].computerOnly || device === 'computer'));
const done = [];
async function worker() {
  for (let one = work.shift(); one; one = work.shift()) {
    const { state, device, look } = one;
    const scale = device === 'phone' ? 2 : 1;
    const { share, picture } = await beside(await ofPrototype(state, device, look, scale), await ofPage(state, device, look, scale));
    const name = `${state}, ${device}, ${look}.png`;
    writeFileSync(join(folder, name), Buffer.from(picture, 'base64'));
    done.push({ name, share });
  }
}
await Promise.all(Array.from({ length: AT_ONCE }, worker));
await browser.close();
for (const { name, share } of done.sort((a, b) => b.share - a.share)) console.log(`${share.toFixed(2).padStart(6)} %  ${name}`);
