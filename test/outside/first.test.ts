import assert from 'node:assert/strict';
import test from 'node:test';
import { openedPage, type OpenedPage } from '../driver/alone.ts';

const loads = (page: OpenedPage) => page.happens('load');
const says = (page: OpenedPage) => page.sentence.dataset.now === 'yes';

test('a page that stands is left alone, and forgets how often it did not', async () => {
  const page = await openedPage({ state: { tries: { 1: 2 }, talk: 'open' } });
  page.stands = true;
  await loads(page);
  await page.pass(60_000);
  assert.deepEqual([page.asked, page.loadedAnew, page.history.state], [[], 0, { talk: 'open' }]);
});
test('when all of it can be had again, it is loaded anew by itself, before it says anything', async () => {
  const page = await openedPage();
  await loads(page);
  await page.pass(399);
  assert.equal(page.loadedAnew, 0);
  await page.pass(1);
  assert.deepEqual([page.loadedAnew, says(page), page.history.state], [1, false, { tries: { 1: 1 } }]);
});
test('any one file that stays away, the document and the list too: it says so after three tries, and is loaded anew when the file is there', async () => {
  for (const file of ['/', '/look/page.css', '/start.js', '/list.json']) {
    const page = await openedPage();
    page.gone.add(file);
    await loads(page);
    await page.pass(7399);
    assert.equal(says(page), false, file);
    await page.pass(1);
    assert.deepEqual([says(page), page.loadedAnew], [true, 0], file);
    page.gone.clear();
    await page.pass(10_000);
    assert.equal(page.loadedAnew, 1, file);
  }
});
test('a page that is broken is loaded anew three times and no more, until there is another version', async () => {
  for (const [tries, more] of [[2, 1], [3, 0]] as const) {
    const page = await openedPage({ state: { tries: { 1: tries } } });
    await loads(page);
    await page.pass(200_000);
    assert.equal(page.loadedAnew, more, `after ${tries}`);
  }
  const page = await openedPage({ state: { tries: { 1: 3 } } });
  await loads(page);
  assert.equal(says(page), true, 'three have failed already');
  await page.pass(200_000);
  assert.ok(page.asked.every((address) => address === '/list.json'), 'it does not fetch all of a page that it knows to be broken');
  page.version = '2';
  await page.pass(30_000);
  assert.deepEqual([page.loadedAnew, page.history.state], [1, { tries: { 1: 3, 2: 1 } }]);
});
test('it takes the files of the version that is there now, and does not wait for those of the one before', async () => {
  const page = await openedPage();
  page.gone.add('/start.js');
  await loads(page);
  await page.pass(400);
  Object.assign(page, { version: '2', files: ['/', '/begin.js'] });
  await page.pass(2000);
  assert.equal(page.loadedAnew, 1);
});
test('what was missing is asked for alone, before all the rest', async () => {
  const page = await openedPage();
  page.gone.add('/start.js');
  await loads(page);
  await page.pass(400);
  const before = page.asked.length;
  await page.pass(2000);
  assert.deepEqual(page.asked.slice(before), ['/list.json', '/start.js']);
});
test('a file that never answers does not hold it back for ever', async () => {
  const page = await openedPage();
  page.silent.add('/start.js');
  await page.pass(8400);
  assert.ok(page.asked.includes('/start.js'), 'the browser never said "load"');
  await page.pass(10_000);
  page.silent.clear();
  await page.pass(2000);
  assert.equal(page.loadedAnew, 1);
});
test('nothing is tried while nobody looks, and at once when somebody does or the network is back', async () => {
  const page = await openedPage();
  page.hidden = true;
  await loads(page);
  await page.pass(60_000);
  assert.deepEqual([page.asked, says(page)], [[], false]);
  page.hidden = false;
  await page.happens('visibilitychange');
  assert.equal(page.loadedAnew, 1);
  const other = await openedPage();
  other.gone.add('/');
  await loads(other);
  await other.pass(10_000);
  other.gone.clear();
  await other.happens('online');
  assert.equal(other.loadedAnew, 1);
});
test('"Try again" never leaves the page for one of the browser, and says that it is trying', async () => {
  const page = await openedPage();
  page.gone.add('/');
  await loads(page);
  await page.pass(7400);
  assert.equal(await page.touched(), false);
  assert.equal(page.link.ariaBusy, 'true');
  await page.pass(400);
  assert.deepEqual([page.link.ariaBusy, page.loadedAnew], ['false', 0]);
  page.gone.clear();
  await page.touched();
  await page.pass(400);
  assert.equal(page.loadedAnew, 1);
});
test('a page that stands in the meantime is not loaded anew', async () => {
  const page = await openedPage();
  page.onAsk = () => { page.stands = true; };
  await loads(page);
  await page.pass(60_000);
  assert.deepEqual([page.asked.length, page.loadedAnew], [4, 0]);
});
