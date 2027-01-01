// The page on a real glass: the views, the words and the styles of one copy of this repository in a browser, with a state handed in and nothing behind it.
// test/gallery.mjs draws with it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const HERE = fileURLToPath(new URL('../', import.meta.url));
/** What is left of the glass below the bar of the phone or of the browser. */
export const SIZES = { phone: { width: 393, height: 798, bottom: 26 }, tablet: { width: 820, height: 1154, bottom: 0 }, computer: { width: 1440, height: 858, bottom: 0 } };
export const scaleOf = (device) => device === 'phone' ? 2 : 1;
/** A page that goes on measuring itself longer than this never comes to rest. */
const ROUNDS = 12;
/** What is drawn whole may grow a part inside it, so it is measured again. */
const GROWS = 4;
const TYPES = { js: 'text/javascript', css: 'text/css', html: 'text/html', woff2: 'font/woff2' };
const PLACES = { '/shared/both/': 'src/shared/both/', '/words/sentences/': 'src/words/sentences/', '/': 'src/page/' };

/** The views of the copy that lies in this folder, with the states that its worlds reach. */
export async function copyIn(root) {
  const from = (path) => import(pathToFileURL(join(root, path)).href);
  const [{ reach, STATES }, { draw, titleOf }, { next }, { seen }] = await Promise.all(['sim/worlds/hanna-states.ts', 'src/page/draw/page.js', 'src/page/state/page.js', 'src/page/state/seen.js'].map(from));
  return { root, reach, STATES, draw, titleOf, next, seen };
}

/** What a page asks for, out of that folder. `more` are addresses beside it. */
function servedFrom(root, more) {
  const file = (path) => readFileSync(join(root, path));
  const glass = file('src/page/index.html').toString().replace(/<script[^>]*><\/script>/g, '')
    .replace('</body>', "<script type=\"module\">import { openScreen, standsWhole } from '/device/screen.js'; import * as keyboard from '/state/keyboard.js'; if (!standsWhole()) throw new Error('the style did not come to its end'); window.glass = openScreen((event) => { window.told(event); return true; }, (from, kind) => window.needs(from, kind), keyboard);</script></body>");
  return (address) => {
    if (more[address]) return more[address];
    if (address === '/') return { contentType: 'text/html', body: glass };
    const [start, there] = Object.entries(PLACES).find(([one]) => address.startsWith(one));
    try { return { contentType: TYPES[address.split('.').at(-1)] ?? 'application/octet-stream', body: file(there + address.slice(start.length)) }; } catch { return { status: 404 }; }
  };
}

/** Stands in for every picture of a question. */
export async function pictureIn(page) {
  return Buffer.from(await page.evaluate(() => {
    const glass = Object.assign(document.createElement('canvas'), { width: 300, height: 400 });
    const pen = glass.getContext('2d');
    pen.fillStyle = '#f2eada'; pen.fillRect(0, 0, 300, 400);
    pen.strokeStyle = '#2a1f10'; pen.lineWidth = 2; pen.strokeRect(20, 20, 260, 360);
    return glass.toDataURL('image/png').split(',')[1];
  }), 'base64');
}

/** What moves is brought to its end first. */
const rests = (page) => page.evaluate(async () => { await document.fonts.ready; for (const one of document.getAnimations()) if (one.effect.getComputedTiming().iterations === 1) one.finish(); else one.cancel(); await new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); }); });

async function opened(browser, root, more, look, { width, height, bottom }, address, scale) {
  const served = servedFrom(root, more);
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: look, reducedMotion: 'reduce', deviceScaleFactor: scale });
  const page = await context.newPage();
  page.on('pageerror', (error) => { console.log(`the page broke: ${error.message}`); process.exitCode = 1; });
  await page.route('**/*', (route) => { const { pathname } = new URL(route.request().url()); return route.fulfill(served(decodeURIComponent(pathname))); });
  if (browser.browserType().name() === 'chromium' && bottom) await (await context.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom, bottomMax: bottom } });
  return { page, go: () => page.goto(`http://page.example${address}`), close: () => context.close() };
}

/** What the document shows when the program did not come: no state and no view draws it. */
export async function pictureOfNotLoaded(browser, copy, { device, look }) {
  /** The document alone: the script of the glass takes the sentence away, as the program does. */
  const bare = readFileSync(join(copy.root, 'src/page/index.html')).toString().replace(/<script[^>]*><\/script>/g, '').replace('id="not-loaded"', 'id="not-loaded" data-now');
  const { page, go, close } = await opened(browser, copy.root, { '/': { contentType: 'text/html', body: bare } }, look, SIZES[device], '/', scaleOf(device));
  await go();
  await rests(page);
  const drawn = await page.screenshot();
  await close();
  return drawn;
}

/** The page of that copy in one state. `isWhole`: the glass is made as high as what it holds, so nothing lies below its edge. */
export async function pictureOf(browser, copy, picture, { state: name, device, look, who, isWhole = false }) {
  const { reach, seen, titleOf, next, STATES } = copy;
  const size = SIZES[device];
  const { page, go, close } = await opened(browser, copy.root, { '/picture': { contentType: 'image/png', body: picture } }, look, size, '/', scaleOf(device));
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
  if (isWhole) await grown();
  const drawn = await page.screenshot();
  await close();
  return drawn;
  async function rested(state, hears = () => true) {
    await go();
    /** The letters are there before anything is measured with them. */
    await page.evaluate(() => Promise.all([...document.fonts].map((one) => one.load())));
    for (let round = 0; ; round += 1) {
      const now = seen(state);
      await page.evaluate(([drawn_, title]) => window.glass.show(drawn_, title), [copy.draw(now), titleOf(now)]);
      await rests(page);
      const all = told.splice(0).filter(hears);
      for (const { from, kind } of all) if (kind === 'img') await page.evaluate((one) => window.glass.give(one, '/picture'), from);
      const news = all.filter(({ what }) => what);
      if (!all.length) return state;
      if (round === ROUNDS) { console.log(`${name} on a ${device} never comes to rest: ${JSON.stringify(news)}`); process.exitCode = 1; return state; }
      for (const event of news) ({ state } = next(state, { at: state.at, ...event }));
    }
  }
  async function grown() {
    let { height } = size;
    for (let round = 0; round < GROWS; round += 1) {
      const hidden = await page.evaluate(() => Math.max(0, ...[...document.querySelectorAll('.log, .scr, .room, .next, .gate, .vb, .q > .foot, .opts')].filter((one) => one.checkVisibility() && ['auto', 'scroll'].includes(getComputedStyle(one).overflowY)).map((one) => one.scrollHeight - one.clientHeight)));
      if (hidden === 0) return;
      height += hidden;
      await page.setViewportSize({ width: size.width, height });
      await rests(page);
    }
  }
}
