/**
 * What the page does about the keyboard of a phone. Safari does not make the page smaller for it: it only says how much of the
 * page can be seen, once when the keyboard is on its way already, and long after it has gone. So the page moves by itself, along the
 * way of the keyboard. That way, a critically damped spring, was measured in a recording of a real iPhone, 60 pictures a second.
 */
const OMEGA = 23.75;
export const FRAME = 1000 / 60;
const FRAMES = 24;
const rest = (ms) => (1 + (OMEGA * ms) / 1000) * Math.exp((-OMEGA * ms) / 1000);

/** `phase`: for so many ms the keyboard has been moving when the page hears of it. `first`: how much of what the page is behind by then it still is after one frame. `reach`: see `wayOf`. */
export const OPENS = { phase: 51, first: 0.55, reach: 1 };
export const CLOSES = { phase: 35, first: 0.25, reach: 1 };
export const SHIFTS = { phase: 0, first: 1, reach: 1 };

/**
 * How far it still is, frame by frame, from 1 to 0. `reach`: the keyboard goes further than the page, because the address bar of
 * Safari lies under the page and the keyboard comes from below that.
 */
export function wayOf({ phase, first, reach }) {
  const goal = (ms) => Math.min(1, reach * rest(phase + ms));
  const behind = [1, first, first * 0.4, first * 0.12];
  return Array.from({ length: FRAMES + 1 }, (_, frame) => (frame === FRAMES ? 0 : goal(frame * FRAME) + (1 - goal(0)) * (behind[frame] ?? 0)));
}

/** A keyboard is higher than this; what is lower is the address bar. */
const LIFT = 120;
/** From here on two fingers have made the page larger, and it is left alone. */
const TWO_FINGERS = 1.05;
/** So long after the field was left Safari may still tell a new height. */
export const LATE = 900;
const BAR_MOST = 110;
const STATUS_LINE = 60;

export const NO_KEYBOARD = { up: false, high: null, whole: null, until: 0 };

const wholeOf = ({ whole }, { inner, wide }) => Math.max(inner, whole?.wide === wide ? whole.high : 0);
const covers = (state, seen) => wholeOf(state, seen) - seen.high > LIFT;

/** A field was entered. Safari says the height without a keyboard all along, another browser only until the keyboard comes. */
export const entered = (state, seen) => (covers(state, seen) ? state : { ...state, whole: { wide: seen.wide, high: seen.high } });

/**
 * `seen` is what the browser says now: `high`, `top` and `scale` of the part that can be seen, `inner` and `wide` of the window,
 * `screen` its height, `alone` for an app on the Home Screen, `writes` when a field has the cursor, `at` the time in ms.
 * Gives the next state, where the page lies, and the way there: `null` when it goes at once, nothing at all when it stays.
 */
export function heard(state, seen) {
  if (seen.scale >= TWO_FINGERS) return { state };
  const covered = covers(state, seen);
  /** The field was left, and the browser has not said yet that the keyboard goes. */
  const goes = covered && !seen.writes;
  const up = seen.writes && covered;
  /**
   * Over a keyboard Safari moves what can be seen, and the page goes along. Without one it says the same of a finger that pulls at a page
   * with nothing to scroll, down or up, and takes that off the height, while the page stands still on the glass: moved by it, it would go against the finger.
   */
  const moved = Math.max(0, seen.top);
  const high = Math.round(goes ? wholeOf(state, seen) : up ? seen.high : Math.max(seen.high, Math.min(seen.inner, seen.high + moved)));
  const turns = up !== state.up;
  const lies = { top: up ? Math.round(moved) : 0, high };
  if (high === state.high && !turns) return { state, lies };
  const next = { ...state, up, high, until: turns && !up ? seen.at + LATE : state.until };
  if (turns && up) return { state: next, lies, way: { ...OPENS, reach: 1 + bar(state, seen) / Math.max(1, (state.high ?? high) - high) } };
  if (turns) return { state: next, lies, way: CLOSES };
  return { state: next, lies, way: up || seen.at < state.until ? SHIFTS : null };
}
const bar = ({ whole }, { alone, inner, screen }) => (alone ? 0 : Math.min(BAR_MOST, Math.max(0, screen - (whole?.high ?? inner) - STATUS_LINE)));

/** Before another view is drawn the keyboard has to be gone, or that view is laid out at half its height and jumps. */
const LONGEST = 800;
const STILL = 50;
export const leaves = (at) => ({ began: at, since: null, said: 'wait' });
/** `there` says whether any of the keyboard is still seen. "silent" is a browser that never says that it has gone; it is not waited for a second time. */
export function looked({ began, since }, { there, at }) {
  const still = there ? null : since ?? at;
  if (still !== null && at - still >= STILL) return { began, since: still, said: 'gone' };
  if (at - began < LONGEST) return { began, since: still, said: 'wait' };
  return { began, since: still, said: still === null ? 'silent' : 'gone' };
}
