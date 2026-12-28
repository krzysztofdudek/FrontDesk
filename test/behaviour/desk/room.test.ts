import assert from 'node:assert/strict';
import test from 'node:test';
import type { Browser } from '../../../sim/house.ts';
import { answers, answerTo, byFinger, hand, meIn, moment, waiting } from '../../../sim/past-the-page.ts';
import { after, EMPTY, shortened, type Line } from '../../../src/answers/domain/book.ts';
import { deskText } from '../../../src/shared/both/signed.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';
import { ROW } from '../../../sim/worlds/hanna-asks.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';

const [SECOND, MINUTE, TEN_SECONDS] = [1000, 60_000, 12_000];
const JOURNAL = 'desk/answers.jsonl';
const WORDS = 'only in the attic';
const entries = (page: Browser) => page.state.given.log.filter(({ kind }: { kind: string }) => kind === 'answer').map(({ id, state }: { id: string; state: string }) => [id, state]);

/** A question that changes while the page looks away, so an answer to what stood there before does not count. */
async function changed(most?: number) {
  const at = await house(['returns']);
  if (most !== undefined) { at.own.words = most; await at.own.start(); }
  const page = await at.browser('Hanna Wilk');
  await page.sight(false);
  await at.projects['returns']!.changes(ROW.returns, (shown) => { shown.text = 'Another question?'; });
  await at.pass(2 * MINUTE);
  const answer = async (id: string, words = WORDS, by = page) => { await at.pass(SECOND); return answers(at, by, id, answerTo(at, by, ROW.returns, { words })); };
  return { at, page, answer, stands: () => at.disk.files.get(JOURNAL) ?? '' };
}

test('an answer that did not count stays until its person has seen why, and then it leaves the disk with its words and its question', async () => {
  const { at, page, answer, stands } = await changed();
  const old = waiting(page, ROW.returns).shown.text;
  const text = answerTo(at, page, ROW.returns, { words: WORDS });
  const again = () => answers(at, page, 'one', text);
  assert.deepEqual([await again(), await answer('two', 'another word')], [{ done: null }, { done: null }]);
  await at.own.start();
  assert.ok(stands().includes(WORDS) && stands().includes(old));
  const lines = stands().split('\n').slice(0, -1).map((line): Line => JSON.parse(line));
  const [was, seen] = [lines.length, { kind: 'opened', at: at.clock.now(), person: 'Hanna Wilk', id: 'one' } as const];
  const [book, whole] = [[...lines, seen].reduce(after, EMPTY), JSON.stringify([...lines, seen].reduce(after, EMPTY))];
  assert.ok(!whole.includes(WORDS) && whole.includes('another word'), 'nothing of it stays in memory');
  assert.deepEqual([...lines, seen].map((line) => shortened(line, book)).reduce(after, EMPTY), book, 'the shorter lines say the same');
  assert.deepEqual(await hand(page, { do: 'opened', id: 'one' }), { done: null });
  assert.ok(!stands().includes(WORDS) && stands().includes('another word'), 'the other one still waits to be seen');
  assert.deepEqual(await hand(page, { do: 'opened', id: 'two' }), { done: null });
  assert.ok(!stands().includes('another word') && !stands().includes(old));
  assert.equal(stands().split('\n').length - 1, was + 2, 'that they were here stays written');
  /** The page sends it once more when it never heard the reply. */
  assert.deepEqual(await again(), { done: null });
  for (const start of [false, true]) {
    if (start) await at.own.start();
    await page.sight(false);
    await page.sight(true);
    assert.deepEqual([entries(page), page.state.given.waits.map(({ item, shown }: { item: string; shown: { text: string } }) => [item, shown.text])], [[], [[ROW.returns, 'Another question?']]]);
  }
  assert.deepEqual(at.own.failed, []);
});

test('an answer that was taken back leaves the disk at once, and one that a disk without room kept leaves with the next', async () => {
  const at = await house(['returns', 'mail']);
  const page = await at.browser('Hanna Wilk');
  const stands = () => at.disk.files.get(JOURNAL) ?? '';
  assert.deepEqual(await answers(at, page, 'one', answerTo(at, page, ROW.returns, { words: WORDS })), { done: null });
  const { change } = at.disk;
  let changes = 0;
  at.disk.change = async (...what) => (changes += 1) === 2 ? 'no room' : change(...what);
  assert.deepEqual(await hand(page, { do: 'take-back', id: 'one' }), { done: null });
  at.disk.change = change;
  assert.ok(stands().includes(WORDS));
  await at.pass(SECOND);
  assert.deepEqual(await answers(at, page, 'two', answerTo(at, page, ROW.returns, { words: 'another word' })), { done: null });
  assert.deepEqual(await hand(page, { do: 'take-back', id: 'two' }), { done: null });
  assert.ok(!stands().includes(WORDS) && !stands().includes('another word'));
  await at.own.start();
  await at.pass(TEN_SECONDS);
  await page.sight(false);
  await page.sight(true);
  assert.deepEqual([entries(page), at.projects['returns']!.answers, page.state.given.waits.some(({ item }: { item: string }) => item === ROW.returns)], [[], [], true]);
});

test('#no-room: when so many files of one person wait, the page takes no other one, and does again when an agent has them', async () => {
  const at = await house(['returns', 'money']);
  at.own.ownFiles = 1000;
  await at.own.start();
  const [page, omar] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind')];
  const adds = (name: string, text = 'x'.repeat(600)) => page.files(page.state.open.id, { name, type: 'text/plain', text });
  const says = () => page.says('There is no room for another file, because 500 MB of your files still wait to be handed over.');
  await page.go(ROW.returns);
  await adds('one.txt');
  assert.ok(!says());
  /** The first one has not left the page yet. */
  await adds('two.txt', 'y'.repeat(600));
  assert.ok(says() && page.says('one.txt') && !page.says('two.txt'));
  await page.press('send');
  await page.go(ROW.money);
  assert.equal(page.state.given.files.left, 400);
  await adds('two.txt', 'y'.repeat(600));
  assert.ok(says());
  await omar.sight(true);
  assert.equal(omar.state.given.files.left, 1000);
  await at.pass(TEN_SECONDS + 2 * SECOND);
  await at.pass(MINUTE);
  assert.deepEqual([page.state.given.files.left, says()], [1000, false]);
  await adds('two.txt', 'y'.repeat(600));
  assert.ok(page.says('two.txt') && !says());
});

test('the desk counts the files of a person itself, those for the coordinator too, whatever a page does', async () => {
  const at = await house(['returns']);
  at.own.ownFiles = 1000;
  at.own.coordinator.silent = true;
  await at.own.start();
  const page = await at.browser('Hanna Wilk');
  const brings = async (name: string) => { const text = name.repeat(600); await page.asks('bring', new TextEncoder().encode(`${JSON.stringify({ sha256: sumOf(text), part: 0 })}\n${text}`)); return [{ name, type: 'text/plain', bytes: 600, sha256: sumOf(text), says: null }] as never[]; };
  const [first, second] = [await brings('a'), await brings('b')];
  const says = async (id: string, files: never[]) => { await at.pass(SECOND); const text = deskText({ what: 'say', words: id, files, ...meIn(page), at: moment(at) }); return hand(page, { do: 'say', id, proof: { text, signed: await byFinger(at, page, text) } }); };
  assert.deepEqual([await says('one', first), await says('two', second), await says('the same file', first), await says('no file', [])], [{ done: null }, { refused: 'no-room' }, { done: null }, { done: null }]);
});

test('under five gigabytes no file comes any more and every word still does, and the page says why', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk');
  await page.go(ROW.returns);
  await page.files(page.state.open.id, { name: 'early.txt', type: 'text/plain', text: 'early' });
  at.disk.free = 4_900_000_000;
  await at.pass(MINUTE);
  await page.files(page.state.open.id, { name: 'late.txt', type: 'text/plain', text: 'late' });
  assert.ok(page.says('the disk that Front Desk runs on is nearly full') && !page.says('late.txt'));
  /** One that was added before stays here with its answer until there is room. */
  await page.press('send');
  await at.pass(TEN_SECONDS + 2 * SECOND);
  assert.deepEqual([at.projects['returns']!.answers.length, page.says('Front Desk has no room for your answer yet.'), at.own.room], [0, true, ['short']]);
  assert.deepEqual(await answers(at, page, 'words alone', answerTo(at, page, ROW.returns, { words: WORDS })), { done: null });
  at.disk.free = 5_000_000_000;
  await at.pass(MINUTE);
  assert.deepEqual(at.own.room, ['short', 'enough']);
});

test('so much of one person waits at the desk and no more: what an agent has and what they have seen makes room, and nobody takes it from another', async () => {
  const { at, page, answer } = await changed(30_000);
  const omar = await at.browser('Omar Lind');
  await omar.sight(false);
  const long = 'x'.repeat(10_000);
  assert.deepEqual([await answer('one', long), await answer('two', long), await answer('three', long)], [{ done: null }, { done: null }, { refused: 'no-room' }]);
  /** His own arrives, and what an agent has takes no room. */
  assert.deepEqual(await answer('his', long, omar), { done: null });
  await at.pass(TEN_SECONDS + 2 * SECOND);
  assert.equal(at.projects['returns']!.answers.length, 1);
  assert.deepEqual([await answer('his second', long, omar), await answer('his third', long, omar), await answer('his fourth', long, omar)], [{ done: null }, { done: null }, { refused: 'no-room' }]);
  assert.deepEqual(await hand(page, { do: 'opened', id: 'one' }), { done: null });
  assert.deepEqual([await answer('three', long), await answer('four', long)], [{ done: null }, { refused: 'no-room' }]);
  await at.own.start();
  assert.deepEqual(await answer('four', long), { refused: 'no-room' });
});
