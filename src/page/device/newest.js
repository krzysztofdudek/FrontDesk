/**
 * The talk opens at its newest line, which stands lowest, and stays there while it grows. Whoever has scrolled up keeps the same
 * distance from the end when the keyboard or a longer field takes away some of its height, for both take it from below.
 */
const TALK = '.log:not(.list)';
/** So near to the end counts as there: a browser that knows whole points alone may stop short of it. */
const NEAR = 2;

/** While `isHeld` somebody is scrolling, and nothing is put right. */
export function followNewest(root, isHeld) {
  /** Of each talk, as it was when it was last looked at: how high its part of the page is, how far it was scrolled, and what was left to its end. */
  const known = new WeakMap();
  const talk = () => root.querySelector(TALK);
  const mostOf = (list) => Math.max(0, list.scrollHeight - list.clientHeight);
  /** Whoever pulls the talk over one of its ends stands at that end. */
  const topOf = (list) => Math.min(mostOf(list), Math.max(0, list.scrollTop));
  const knows = (list) => { known.set(list, { high: list.clientHeight, top: topOf(list), left: mostOf(list) - topOf(list) }); };
  /** How far from the end of then somebody stands now. A browser tells of a scrolling late, so what stands there is asked. A talk that became too short for it has moved by itself. */
  function leftOf(list) {
    const { top, left } = known.get(list) ?? { top: 0, left: 0 };
    return top > mostOf(list) ? left : Math.max(0, left + top - topOf(list));
  }
  const isAtEnd = (list) => leftOf(list) <= NEAR;
  function goes(list, left) {
    const to = Math.max(0, mostOf(list) - left);
    /** To write what stands there already would stop a finger that is just scrolling. */
    if (Math.abs(topOf(list) - to) >= 1) list.scrollTop = to;
    knows(list);
  }
  /** After its height or its lines have changed, before anybody sees it. */
  function settles() {
    const list = talk();
    if (isHeld() || !known.has(list) || list.clientHeight === 0) return;
    if (isAtEnd(list)) goes(list, 0); else if (list.clientHeight !== known.get(list).high) goes(list, leftOf(list)); else knows(list);
  }
  const sizes = new ResizeObserver(settles);
  /** Whether somebody was reading further up when the drawing began. Older lines may come over them, so it cannot be asked afterwards. */
  let reads = false;

  return {
    settles,
    /** The talk will be drawn anew. Says whether somebody reads further up in it. */
    begins() {
      settles();
      const list = talk();
      reads = known.has(list) && !isAtEnd(list);
      return reads;
    },
    /** The talk was drawn, and what somebody reads in it is where it was. One that was not there before opens at its end. */
    drawn() {
      const list = talk();
      if (!list) return;
      if (known.has(list)) { if (reads) knows(list); else goes(list, 0); return; }
      sizes.disconnect();
      for (const one of [list, ...list.children]) sizes.observe(one);
      goes(list, 0);
    },
  };
}
