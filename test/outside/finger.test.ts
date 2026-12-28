import assert from 'node:assert/strict';
import test from 'node:test';
import { fingerHere } from '../driver/alone.ts';

type Here = Awaited<ReturnType<typeof fingerHere>>;
async function scrolling() {
  const here = await fingerHere();
  here.happens('touchstart', here.line);
  here.happens('scroll');
  assert.deepEqual([here.isBusy(), here.held], [true, true]);
  return here;
}
const goesOn = (here: Here, why: string) => assert.deepEqual([here.isBusy(), here.held, here.rested], [false, false, 1], why);

test('the page waits for a finger that scrolls and for what runs on after it, and goes on once that has come to rest', async () => {
  const here = await scrolling();
  for (let n = 0; n < 100; n += 1) { here.pass(100); here.happens('touchmove', here.line, 1); }
  assert.equal(here.isBusy(), true, 'however long it scrolls');
  here.happens('touchend', here.line);
  for (let n = 0; n < 20; n += 1) { here.pass(16); here.happens('scroll'); }
  assert.equal(here.isBusy(), true, 'it runs on');
  here.pass(150);
  goesOn(here, 'nothing has said that it rests');
});
test('a touch that scrolls nothing, or that lies where nothing scrolls, holds nothing up', async () => {
  const [tap, head] = [await fingerHere(), await fingerHere()];
  tap.happens('touchstart', tap.line);
  tap.happens('touchend', tap.line);
  goesOn(tap, 'before the press of the button counts');
  head.happens('touchstart', head.head);
  assert.deepEqual([head.isBusy(), head.rested], [false, 0]);
});
test('a press right after a scroll counts at once, also while the list still runs on', async () => {
  for (const where of ['head', 'line'] as const) {
    const here = await scrolling();
    here.happens('touchend', here.line);
    here.happens('touchstart', here[where]);
    here.happens('touchend', here[where]);
    goesOn(here, where);
  }
});
test('a press ends what a finger threw, however late the browser tells of the scrolling, but not what a finger still holds', async () => {
  const thrown = await scrolling();
  thrown.happens('touchend', thrown.line);
  thrown.happens('touchstart', thrown.line);
  thrown.happens('scroll');
  thrown.happens('touchend', thrown.line);
  thrown.stops();
  goesOn(thrown, 'before the press is weighed');
  const two = await scrolling();
  two.stops();
  assert.deepEqual([two.isBusy(), two.rested], [true, 0], 'a mouse beside the finger');
});
test('the page never stands still for good when nobody says that the finger has gone', async () => {
  const lost = await scrolling();
  lost.pass(2999);
  assert.equal(lost.isBusy(), true, 'it may lie there');
  lost.pass(1);
  goesOn(lost, 'what lay under it is gone, so no end is told');
  const taken = await scrolling();
  taken.happens('touchcancel', taken.line);
  taken.pass(150);
  goesOn(taken, 'the device took the touch away');
  const away = await scrolling();
  away.happens('visibilitychange');
  goesOn(away, 'the page went to the background and came back');
  away.happens('touchmove', away.line, 1);
  assert.equal(away.isBusy(), false, 'and a movement of before counts no more');
});
test('of two fingers the last one counts, and one that is never lifted is forgotten too', async () => {
  const two = await scrolling();
  two.happens('touchstart', two.line, 2);
  two.happens('touchend', two.line, 1);
  two.pass(150);
  assert.equal(two.isBusy(), true, 'one is still there');
  two.happens('touchend', two.line);
  two.pass(150);
  goesOn(two, 'both are lifted');
  const one = await scrolling();
  one.happens('touchstart', one.line, 2);
  one.happens('touchend', one.line, 1);
  one.pass(3000);
  goesOn(one, 'the other was lifted without a word');
});
