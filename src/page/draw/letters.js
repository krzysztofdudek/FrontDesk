import { isTurning, marked, pieces } from '../../shared/both/letters.js';
import { el, span } from './parts.js';

/** In place of a letter that nobody sees, or that turns the writing around, stands a mark. */
export const unseenMark = (code = null) => span('unseen', [], code === null ? {} : { label: code });

const drawnText = (text) => pieces(text).map((one) => typeof one === 'string' ? one : unseenMark(one.unseen));
/** What runs from right to left stands apart from everything beside it. */
const lettersOf = (text, parent) => isTurning(text) && parent !== 'bdi' ? [el('bdi', '', drawnText(text))] : drawnText(text);
const NAMES = ['label', 'alt', 'placeholder'];

/** What is finished for good, because nothing in it can be pressed. */
const forGood = new WeakSet();
export function finishedForGood(one) { const out = finished(one, []); forGood.add(out); return out; }

/** The last hand on the whole screen: every text shows what it holds, and every button that needs the desk rests while nobody answers. */
export function finished(one, resting) {
  if (forGood.has(one)) return one;
  /** Most of a screen stays as it is, and only what does not is made anew. */
  let children = one.children;
  one.children.forEach((child, n) => {
    const now = typeof child === 'string' ? lettersOf(child, one.tag) : finished(child, resting);
    if (children === one.children) { if (now === child || (now.length === 1 && now[0] === child)) return; children = one.children.slice(0, n); }
    if (Array.isArray(now)) children.push(...now); else children.push(now);
  });
  const more = {};
  for (const name of NAMES) if (typeof one[name] === 'string') { const said = marked(one[name]); if (said !== one[name]) more[name] = said; }
  if (one.act !== undefined && one.off !== true && resting.includes(one.act)) more.off = true;
  return children === one.children && Object.keys(more).length === 0 ? one : { ...one, ...more, children };
}
