/** Whether a finger holds something that scrolls, or what it threw still runs on. Until that rests nothing is drawn and nothing scrolled, for either would stop it or throw it back under the finger. */

/** Nothing says on every browser that it has come to rest. It tells of each picture on the way, so after so much silence it has. */
const RESTS_MS = 150;
/** No browser promises to say that a finger was lifted: what lay under it may be gone, or a call came over the page. After so long without a movement the page goes on in any case. */
const FORGOTTEN_MS = 3000;

const isScrolled = (one) => one.scrollHeight > one.clientHeight && ['auto', 'scroll'].includes(getComputedStyle(one).overflowY);
const CAPTURED = { capture: true, passive: true };

/** `rests` hears each time that it is over. */
export function followFinger(root, rests) {
  let [isDown, hasScrolled, timer] = [false, false, null];
  const isBusy = () => timer !== null;
  function ends() { clearTimeout(timer); timer = null; root.toggleAttribute('data-held', false); rests(); }
  function waits() { clearTimeout(timer); timer = setTimeout(ends, isDown ? FORGOTTEN_MS : RESTS_MS); root.toggleAttribute('data-held', true); }
  const liesOnOne = (one) => { for (let at = one; at && at !== root; at = at.parentElement) if (isScrolled(at)) return true; return false; };

  root.addEventListener('touchstart', ({ target, touches }) => {
    if (isDown && touches.length > 1) return;
    [isDown, hasScrolled] = [liesOnOne(target), false];
    if (isDown) waits(); else if (isBusy()) ends();
  }, CAPTURED);
  root.addEventListener('touchmove', () => { if (isDown) waits(); }, CAPTURED);
  root.addEventListener('scroll', () => { if (!isBusy()) return; hasScrolled = true; waits(); }, CAPTURED);
  for (const lifted of ['touchend', 'touchcancel']) root.addEventListener(lifted, ({ touches }) => {
    if (!isDown || touches.length > 0) return;
    isDown = false;
    if (hasScrolled) waits(); else ends();
  }, CAPTURED);
  /** Whoever went away and comes back has no finger there any more. */
  document.addEventListener('visibilitychange', () => { isDown = false; if (isBusy()) ends(); });
  return {
    isBusy,
    /** Somebody presses something. A press ends what a finger threw, but not what one still holds. */
    stops() { if (isBusy() && !isDown) ends(); },
  };
}
