import assert from 'node:assert/strict';
import test from 'node:test';
import { ROW } from '../../../sim/worlds/hanna-asks.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';

const [SOON, MINUTE] = [2_000, 60_000];
type Part = { sum: string; all?: { id: string }[] };
/** Hanna reads a long talk. Fifty things were said there before she came. */
async function long() {
  const at = await house(['returns', 'label']);
  for (let n = 1; n <= 50; n += 1) at.coordinator.tells(`Word ${n} of the coordinator.`);
  await at.pass(MINUTE);
  const page = await at.browser('Hanna Wilk', 'computer');
  await at.pass(SOON);
  const replies = () => at.own.heard.filter(({ door, to }) => door === 'look' && to === page.device).map(({ reply }) => JSON.parse(new TextDecoder().decode(reply.bytes)) as { look?: object; log?: Part[] });
  /** The talk as a page hears it that has nothing yet. */
  const whole = async () => (await page.asks('look', {}))!.said.look.log as { id: string }[];
  return { at, page, replies, whole };
}
const namesIn = (parts: readonly Part[]) => parts.flatMap(({ all = [] }) => all.map(({ id }) => id));

test('of a long talk a page gets only the part where something changed, and shows the whole of it', async () => {
  const { at, page, replies, whole } = await long();
  const first = replies().findLast(({ log }) => log)!.log!;
  assert.deepEqual([namesIn(first).length, first.length > 3], [50, true]);
  const before = replies().length;
  at.coordinator.tells('One word more.');
  await at.pass(12_000);
  const came = replies().slice(before).filter(({ look }) => look);
  assert.equal(came.length, 1);
  const [{ log }] = came as [{ log: Part[] }];
  assert.ok(namesIn(log).length <= 1 + (first.at(-1)!.all ?? []).length, `${namesIn(log).length} entries came`);
  assert.deepEqual(log.slice(0, first.length - 1), first.slice(0, -1).map(({ sum }) => ({ sum })));
  assert.deepEqual(page.state.given.log, await whole());
  assert.ok(page.says('One word more.') && page.says('Word 1 of the coordinator.'));
});

test('what becomes of an old answer comes to the page, wherever in the talk it stands', async () => {
  const { at, page, whole } = await long();
  await page.go(ROW.returns);
  await page.press('30 days');
  await at.pass(20_000);
  for (let n = 1; n <= 40; n += 1) at.coordinator.tells(`Later word ${n}.`);
  await at.pass(MINUTE);
  assert.ok((await at.projects['returns']!.computer.call('reply', { mark: `${ROW.returns}/1`, words: 'It says 30 days now.' }))!.ok);
  await at.pass(MINUTE);
  assert.deepEqual(page.state.given.log.find(({ kind }: { kind: string }) => kind === 'answer').replies.map(({ words }: { words: string }) => words), ['It says 30 days now.']);
  assert.deepEqual(page.state.given.log, await whole());
});

test('a page that has not what the desk leaves out asks for all of it, and one that gets it never does not ask for ever', async () => {
  const { at, page, replies, whole } = await long();
  const forgets = (reply: { log?: Part[] }) => { for (const one of reply.log ?? []) { delete one.all; one.sum = 'f'.repeat(16); } };
  let times = 1;
  at.own.changed.set('look', (reply: { log?: Part[] }) => { if (reply.log && times > 0) { times -= 1; forgets(reply); } });
  at.coordinator.tells('One word more.');
  await at.pass(12_000);
  assert.equal(times, 0);
  assert.deepEqual(page.state.given.log, await whole());
  const before = replies().length;
  /** The desk falls silent after so many, or a page that asks for ever would hold this test for as long. */
  at.own.changed.set('look', (reply) => { at.own.silent = replies().length - before > 20; forgets(reply); });
  at.coordinator.tells('And another one.');
  await at.pass(12_000);
  assert.ok(replies().length - before < 10, `${replies().length - before} times`);
  assert.ok(page.says('Word 1 of the coordinator.'), 'what it had stays');
});

test('whoever names no parts, or names what is none, gets the whole talk', async () => {
  const { page, whole } = await long();
  const all = await whole();
  assert.equal(all.length, 50);
  for (const parts of [[], [null, {}, 7, 'x'], 'x', { length: 3 }]) {
    const { look, log } = (await page.asks('look', { parts }))!.said as { look: { log: unknown[] }; log?: Part[] };
    assert.deepEqual(log ? log.flatMap((one) => one.all) : look.log, all);
  }
});
