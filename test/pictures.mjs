// Takes a picture of the page in the states of docs/prototype.html, beside the prototype in the same state, in a real browser.
//   node test/pictures.mjs <folder> [<state>…]    without a state: those of the six screens
//   … --devices phone,computer --looks light,dark --who hanna --browser chromium
// Each file is named after its state, device and look: the prototype on the left, the page in the middle, and what differs on the right.
// It says how much differs, the most first. It judges nothing: somebody has to look.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as playwright from 'playwright';
import { copyIn, HERE, opened, pictureIn, pictureOf, rests, scaleOf, SIZES } from './glass.mjs';
import { orderOf } from './prototype.mjs';

const SIX = ['home', 'list', 'question', 'question-long', 'consent', 'keys'];
const AT_ONCE = 4;
/** Nobody sees a difference in one colour below this, out of 255. */
const SEEN = 24;

const given = process.argv.slice(2);
const option = (name, usual) => { const at = given.indexOf(`--${name}`); return at < 0 ? usual : given.splice(at, 2)[1].split(','); };
const [devices, looks, [who], [browserName]] = [option('devices', ['phone', 'computer']), option('looks', ['light', 'dark']), option('who', ['hanna']), option('browser', ['chromium'])];
const [folder, ...named] = given;
if (!folder) { console.log('node test/pictures.mjs <folder> [<state>…]'); process.exit(2); }
const here = await copyIn(HERE);
const { reach, STATES } = here;
const states = named.includes('all') ? Object.keys(STATES) : named.length ? named : SIX;
mkdirSync(folder, { recursive: true });

const PROTOTYPE = { '/prototype': { contentType: 'text/html', body: readFileSync(new URL('../docs/prototype.html', import.meta.url)).toString() } };
const browser = await playwright[browserName].launch();
const desk = await (await browser.newContext()).newPage();
const PICTURE = await pictureIn(desk);

/** The prototype draws a bar of the phone or of the browser over the page, and the picture leaves it out. */
async function ofPrototype(state, device, look, scale) {
  const size = SIZES[device];
  const { page, go, close } = await opened(browser, HERE, PROTOTYPE, look, { width: size.width, height: size.height + size.bar }, `/prototype#${state}/${device}/${look}/${who}/bare`, scale);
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
    const scale = scaleOf(device);
    const { share, picture } = await beside(await ofPrototype(state, device, look, scale), await pictureOf(browser, here, PICTURE, { state, device, look, who }));
    const name = `${state}, ${device}, ${look}.png`;
    writeFileSync(join(folder, name), Buffer.from(picture, 'base64'));
    done.push({ name, share });
  }
}
await Promise.all(Array.from({ length: AT_ONCE }, worker));
await browser.close();
for (const { name, share } of done.sort((a, b) => b.share - a.share)) console.log(`${share.toFixed(2).padStart(6)} %  ${name}`);
