import assert from 'node:assert/strict';
import test from 'node:test';
import { CLOSES, entered, heard, leaves, looked, NO_KEYBOARD, OPENS, SHIFTS, wayOf } from '../../../src/page/state/keyboard.js';

/** A phone of 956 points in Safari, whose page has 797 of them, before anything is written. */
const CALM = { high: 797, top: 0, scale: 1, inner: 797, wide: 440, screen: 956, alone: false, writes: false, at: 0 };
const calm = () => heard(NO_KEYBOARD, CALM).state;
const opened = () => heard(entered(calm(), CALM), { ...CALM, high: 444, writes: true, at: 100 });
const [KEYBOARD, PAGE] = [440, 353];

test('when the keyboard opens, the field is where the keyboard is from the third frame on, and never moves back', () => {
  /** Points that the keyboard of a real iPhone still had to go, from the frame in which the page is told. */
  const RECORDED = [228, 177, 135, 101, 74, 55, 41, 29, 21, 15, 11, 8, 6, 4, 3, 2];
  const way = wayOf({ ...OPENS, reach: KEYBOARD / PAGE }).map((left) => left * PAGE);
  RECORDED.forEach((left, frame) => assert.ok(Math.abs((way[frame + 1] ?? NaN) - left) <= ([70, 40, 12][frame] ?? 2), `frame ${frame}: ${way[frame + 1]} and ${left}`));
  way.slice(2).forEach((left, frame) => assert.ok(left <= (way[frame + 1] ?? NaN)));
  assert.equal(way.at(-1), 0);
});
test('when it closes, the field begins where it stands and has caught up in three frames', () => {
  /** What the keyboard of a real iPhone had gone in the frames after the field was left. */
  const RECORDED = [121, 184, 240].map((gone) => gone / KEYBOARD);
  const way = wayOf(CLOSES).map((left) => 1 - left);
  assert.equal(way[0], 0);
  RECORDED.forEach((gone, frame) => {
    const at = ((way[frame] ?? NaN) + (way[frame + 1] ?? NaN)) / 2;
    assert.ok(gone - at < ([0.3, 0.1, 0.03][frame] ?? 0) && at - gone < 0.03, `frame ${frame}: ${at} and ${gone}`);
  });
  assert.equal(way.at(-1), 1);
});
test('the page takes the height that can be seen, and goes there with the keyboard, which comes from under the address bar', () => {
  const { lies, way, state } = opened();
  assert.deepEqual(lies, { top: 0, high: 444 });
  assert.equal(way?.phase, OPENS.phase);
  assert.ok(Math.abs((way?.reach ?? 0) - (1 + 99 / PAGE)) < 1e-9);
  assert.equal(state.up, true);
  assert.equal(heard(entered(calm(), CALM), { ...CALM, high: 444, writes: true, alone: true }).way?.reach, 1, 'an app on the Home Screen has no such bar');
});
test('the page goes as soon as the field is left, and what Safari says later moves nothing', () => {
  const left = heard(opened().state, { ...CALM, high: 444, top: 30, at: 1000 });
  assert.deepEqual([left.lies, left.way, left.state.up], [{ top: 0, high: 797 }, CLOSES, false]);
  const told = heard(left.state, { ...CALM, at: 1250 });
  assert.deepEqual([told.lies, 'way' in told], [{ top: 0, high: 797 }, false]);
});
test('a height that comes soon after the keyboard went is reached in one movement, and later at once', () => {
  const left = heard(opened().state, { ...CALM, high: 444, at: 1000 }).state;
  assert.equal(heard(left, { ...CALM, high: 740, at: 1899 }).way, SHIFTS);
  assert.equal(heard(left, { ...CALM, high: 740, at: 1900 }).way, null);
});
test('without a keyboard the page stays where it is, whatever a browser says of a finger that pulls at it', () => {
  /** What Safari on an iPhone said while a finger pulled up and down at a page that had nothing to scroll: how far it has gone, and how much can be seen. Measured were each way and the largest and smallest height; those between are worked out. The page itself never left its place on the glass. */
  const PULLED = [[0, 1061], [77, 984], [135, 944], [89, 972], [4, 1057], [0, 1061], [-52, 1061], [-80, 1061], [0, 1061]] as const;
  const whole = { ...CALM, high: 1061, inner: 1061, screen: 1200 };
  for (const writes of [false, true]) {
    let { state } = heard(NO_KEYBOARD, whole);
    for (const [top, high] of PULLED) {
      const came = heard(state, { ...whole, top, high, writes });
      assert.deepEqual([came.lies, came.state.up, 'way' in came], [{ top: 0, high: 1061 }, false, false], `${top} and ${high}, ${writes ? 'with' : 'without'} the cursor in a field`);
      state = came.state;
    }
  }
  assert.deepEqual(heard(opened().state, { ...CALM, high: 444, top: -30, writes: true, at: 1000 }).lies, { top: 0, high: 444 }, 'and over a keyboard it is never pulled down');
  assert.deepEqual(heard(opened().state, { ...CALM, high: 444, top: 30, writes: true, at: 1000 }).lies, { top: 30, high: 444 }, 'where Safari has moved what can be seen the page goes along');
});
test('the address bar is no keyboard, and a page that two fingers made larger is left alone', () => {
  const bar = heard(calm(), { ...CALM, high: 700, writes: true });
  assert.deepEqual([bar.state.up, bar.lies], [false, { top: 0, high: 700 }]);
  assert.deepEqual(heard(calm(), { ...CALM, high: 300, scale: 1.4 }), { state: calm() });
});
test('a browser that makes its window smaller for the keyboard is understood too, and a device that was turned does not go by its old height', () => {
  const smaller = { ...CALM, high: 444, inner: 444, writes: true };
  assert.equal(heard(entered(calm(), CALM), smaller).state.up, true);
  assert.equal(heard(entered(calm(), CALM), { ...smaller, wide: 797, high: 330, inner: 330 }).state.up, false);
});
test('the next view waits until the keyboard has been gone for a moment, and never for longer than a moment', () => {
  const seen = (...all: readonly (readonly [at: number, there: boolean])[]) => all.reduce((wait, [at, there]) => looked(wait, { at, there }), leaves(0)).said;
  assert.equal(seen([16, true], [300, false], [349, false]), 'wait');
  assert.equal(seen([16, true], [300, false], [350, false]), 'gone');
  assert.equal(seen([300, false], [320, true], [360, false], [400, false]), 'wait', 'it came back in between');
  assert.equal(seen([799, true]), 'wait');
  assert.equal(seen([800, true]), 'silent');
});
