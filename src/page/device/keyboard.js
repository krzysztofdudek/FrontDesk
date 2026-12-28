/** Moves the page with the keyboard of a phone. What is right to do says `state/keyboard.js`, which is handed in; here it is measured and done. */

/** What stands on the lower edge of its part of the page, and goes up and down with it. An outer one stands before what lies in it. */
const MOVES = '.talk, .foot, .log > .in';
/** What gets shorter from below. */
const SHORTENS = '.ask';
/** With movement off the page goes at once, but not before the keyboard is about there, or an empty strip shows. */
const NO_MOVEMENT_MS = 80;
const isStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** `shell` holds the whole page. `rests` hears when a movement has come to its end, and `laid` each time that the page got another height, before anything is measured. */
export function followKeyboard(shell, { entered, heard, wayOf, leaves, looked, NO_KEYBOARD, FRAME, LATE }, { rests, laid }) {
  /** Without a finger there is no such keyboard. */
  if (!matchMedia('(any-pointer: coarse)').matches) return { isMoving: () => false, isUp: () => false, leave: () => Promise.resolve() };
  const glass = window.visualViewport;
  let isSilent = false;
  let [state, lies, moving, waits] = [NO_KEYBOARD, null, null, null];
  const writes = () => document.activeElement?.matches('textarea, input') === true;
  const seen = () => ({
    high: glass.height, top: glass.offsetTop, scale: glass.scale, inner: innerHeight, wide: innerWidth, screen: screen.height,
    alone: matchMedia('(display-mode: standalone)').matches, writes: writes(), at: performance.now(),
  });
  const lay = ({ top, high }) => { shell.toggleAttribute('data-keyboard', state.up); shell.style.top = `${top}px`; shell.style.bottom = 'auto'; shell.style.height = `${high}px`; laid(); };
  const boxes = (all) => all.map((one) => one.getBoundingClientRect());

  /** Goes on to where it was going, at once. */
  function ends() {
    if (!moving) return;
    const { all, timer } = moving;
    moving = null;
    clearTimeout(timer);
    lay(lies);
    for (const one of all) one.cancel();
    rests();
  }
  /** The page stays as high as it is at the higher end of the way, so that no empty strip shows. Only what moves is moved. */
  function goes(to, way) {
    const from = lies ?? { top: 0, high: innerHeight };
    const [movers, cut] = [MOVES, SHORTENS].map((what) => [...shell.querySelectorAll(what)].filter((one) => one.checkVisibility()));
    const parts = [...movers, ...cut];
    const were = boxes(parts);
    if (moving) { const { all, timer } = moving; clearTimeout(timer); for (const one of all) one.cancel(); }
    lay(to);
    const will = boxes(parts);
    lay(from.high > to.high ? { top: to.top, high: from.high } : to);
    const stand = boxes(parts);
    lies = to;
    if (isStill()) { moving = { all: [], timer: setTimeout(ends, from.high > to.high ? NO_MOVEMENT_MS : 0) }; return; }
    /** Where a part is at each picture, seen from where it stands. */
    const paths = parts.map((_part, n) => { const edge = n < movers.length ? 'top' : 'bottom'; return way.map((left) => will[n][edge] + (were[n][edge] - will[n][edge]) * left - stand[n][edge]); });
    const outer = (part) => movers.findLastIndex((one) => one !== part && one.contains(part));
    const timing = { duration: (way.length - 1) * FRAME, fill: 'forwards' };
    const all = parts.map((part, n) => {
      const over = paths[outer(part)];
      return part.animate(way.map((_left, at) => {
        const by = paths[n][at] - (over?.[at] ?? 0);
        return n < movers.length ? { transform: `translateY(${by}px)` } : { clipPath: `inset(0 0 ${Math.max(0, -by)}px)` };
      }), timing);
    });
    moving = { all, timer: null };
    if (all.length === 0) return ends();
    all[0].onfinish = ends;
  }

  function hears() {
    const came = heard(state, seen());
    state = came.state;
    if (!came.lies || (lies !== null && came.lies.top === lies.top && came.lies.high === lies.high)) return;
    if (came.way) return goes(came.lies, wayOf(came.way));
    lies = came.lies;
    if (!moving) { lay(lies); rests(); } else if (came.way === null) ends();
  }

  document.addEventListener('focusin', () => { if (writes()) state = entered(state, seen()); hears(); });
  /** Between two fields nothing has the cursor for a moment, and that is no closing. */
  document.addEventListener('focusout', ({ relatedTarget: next }) => { if (next?.matches('textarea, input')) return; queueMicrotask(hears); setTimeout(hears, LATE); });
  for (const what of ['resize', 'scroll']) glass.addEventListener(what, hears);
  hears();
  /** Safari scrolls the page to a field that gets the cursor by itself. */
  shell.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || !event.target.matches('textarea, input') || event.target === document.activeElement) return;
    event.preventDefault();
    event.target.focus({ preventScroll: true });
  });
  /** A button that is touched beside the field leaves the cursor there, or the keyboard goes and takes the button from under the finger. */
  shell.addEventListener('mousedown', (event) => { if (state.up && event.target.closest('button')) event.preventDefault(); });

  return {
    isMoving: () => moving !== null,
    isUp: () => state.up,
    /** Leaves the field, and says when nothing of the keyboard is seen any more. A browser that never says so is waited for once. */
    leave() {
      waits ??= new Promise((done) => {
        let wait = leaves(performance.now());
        const whole = state.whole?.high ?? innerHeight;
        const look = () => {
          wait = looked(wait, { there: whole - glass.height > 1, at: performance.now() });
          if (wait.said === 'wait' && !isSilent) return requestAnimationFrame(look);
          isSilent ||= wait.said === 'silent';
          waits = null;
          return done();
        };
        document.activeElement?.blur();
        requestAnimationFrame(look);
      });
      return waits;
    },
  };
}
