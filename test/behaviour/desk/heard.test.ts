import assert from 'node:assert/strict';
import test from 'node:test';
import { decision } from '../../../sim/worlds/agents-ask.ts';
import { COORDINATOR, LEAD, twoAreas } from '../../../sim/worlds/two-areas.ts';
import { REPLIES, type Heard, type ReplyTo } from '../../../src/questions/offers.ts';

type House = Awaited<ReturnType<typeof twoAreas>>;
const ANSWERS = { answers: ['Attic', 'Mill'], alarms: [] };
const LONG_AGO = '2026-01-01T00:00:00.000Z';
const SOON = 20_000;
const all = async (on: House['attic'], since = LONG_AGO) => { const came = await on.call('answers', { since, after: null }); assert.equal(came!.ok && REPLIES.answers(came), null); return came!['answers'] as Heard[]; };
const told = (some: readonly Heard[]) => some.map(({ mark, ended }) => [mark, ended?.why ?? null]);
async function presses(page: Awaited<ReturnType<House['at']['browser']>>, item: number, button: string) { await page.sight(true); await page.go(`${item}`); await page.press(button); }

test('a program hears every answer of its area since a moment, that moment counted, with the text that was signed, and nothing of another area', async () => {
  const { at, studio, attic, mill } = await twoAreas(ANSWERS);
  const page = await at.browser('Hanna Wilk');
  const [one, two] = [(await studio.ask(decision(), { thread: LEAD }))!.item!, (await studio.ask(decision({ short: 'Another' })))!.item!];
  const theirs = (await mill.ask(decision(), { project: 'Intake' }))!.item!;
  await presses(page, one, '30 days');
  /** It may still be taken back, so nobody hears of it. */
  assert.deepEqual(await all(attic), []);
  await at.pass(SOON);
  const between = at.clock.now();
  await presses(page, two, '14 days');
  await presses(page, theirs, '30 days');
  await at.pass(1);
  const held = at.clock.now();
  await at.pass(SOON);
  /** It counts from when it went out, not from when it was pressed, for until then nobody could hear of it. */
  assert.deepEqual(told(await all(attic, held)), [[`${two}/1`, null]]);
  const { at: out } = at.disk.files.get('desk/answers.jsonl')!.split('\n').filter((line) => line.includes('"kind":"sent"')).map((line) => JSON.parse(line) as { at: string }).toSorted((a, b) => a.at.localeCompare(b.at)).at(-1)!;
  const justAfter = new Date(Date.parse(out) + 1).toISOString();
  assert.deepEqual([told(await all(mill, out)), await all(mill, justAfter)], [[[`${theirs}/1`, null]], []]);
  assert.deepEqual([told(await all(attic)), told(await all(mill)), told(await all(attic, between))], [[[`${one}/1`, null], [`${two}/1`, null]], [[`${theirs}/1`, null]], [[`${two}/1`, null]]]);
  assert.deepEqual((await all(attic))[0]!.proof, studio.answers()[0]!.proof);
  assert.equal((await studio.call('answers', { since: LONG_AGO, after: null }))!.refused, 'not-yours');
  assert.deepEqual(told(await all(attic, at.clock.now())), []);
  /** Whoever goes on from the last moment that stands there misses nothing, however long an answer was held here. */
  const { at: last } = (await all(attic)).at(-1)!;
  assert.deepEqual(told(await all(attic, last)), [[`${two}/1`, null]]);
  await at.own.start();
  assert.equal((await all(attic)).length, 2);
});

test('a program hears again of an answer that a later one replaced, that was taken back, or that vanished before its agent had it', async () => {
  const { at, studio, attic } = await twoAreas(ANSWERS);
  const page = await at.browser('Hanna Wilk');
  const takesBack = async (of: number) => { const { id } = page.state.given.log.findLast((one: { item?: string }) => one.item === `${of}`); assert.equal((await page.asks('hand-in', { do: 'take-back', id }))!.said.done, null); };
  const [item, final] = [(await studio.ask(decision(), { thread: LEAD }))!.item!, (await studio.ask(decision({ permanent: true, permanent_says: 'The form is printed today.' }), { thread: LEAD }))!.item!];
  for (const one of [item, final]) { await presses(page, one, '30 days'); await at.pass(SOON); }
  const since = at.clock.now();
  await at.pass(1000);
  assert.deepEqual(told(await all(attic, since)), []);
  await takesBack(final);
  const [ended] = await all(attic, since);
  assert.deepEqual([told([ended!]), ended!.proof === null], [[[`${final}/1`, 'taken-back']], false]);
  studio.silent = true;
  await at.pass(1000);
  const next = at.clock.now();
  await page.press(page.buttons().find((one) => one.act === 'change')!);
  await page.press(page.buttons().find((one) => one.act === 'pick' && one.value === '2')!);
  await at.pass(SOON);
  assert.deepEqual(told(await all(attic, next)), [[`${item}/1`, 'replaced'], [`${item}/2`, null]]);
  /** Its agent has not had the later one. So it goes without a trace there and the one before holds again, and whoever heard otherwise has to hear both. */
  await takesBack(item);
  const both = await all(attic, next);
  const [, gone] = both;
  assert.deepEqual(told(both), [[`${item}/1`, null], [`${item}/2`, 'taken-back']]);
  assert.deepEqual([gone!.question, gone!.proof], [null, null]);
  /** Beside its question it is no answer at all, and whoever asks for that question still gets a reply that fits. */
  const shown = await studio.call('show', { item });
  assert.deepEqual([REPLIES.show(shown), told(shown!['answers']), shown!['ended'].why], [null, [[`${item}/1`, null]], 'answered']);
});

test('words to the coordinator stand in the same list, for the area to which the talk belongs', async () => {
  const { at, attic, mill } = await twoAreas(ANSWERS);
  const page = await at.browser('Hanna Wilk');
  await page.write('say', 'The crates are blue.');
  await page.press(page.buttons().find((one) => one.act === 'send' && one.value === 'say')!);
  await at.pass(SOON);
  const [words, ...others] = await all(attic);
  assert.ok(words && 'to' in words);
  assert.deepEqual([words.mark, words.question, words.to, (words.proof!.text as { words?: string }).words, others, await all(mill)], ['W1', null, { id: null, title: COORDINATOR.title }, 'The crates are blue.', [], []]);
});

test('more answers than fit into one reply come in parts, and none is passed over, also of those that came at one moment', async () => {
  const { at, studio, attic } = await twoAreas(ANSWERS);
  const page = await at.browser('Hanna Wilk');
  await presses(page, (await studio.ask(decision()))!.item!, '30 days');
  await at.pass(SOON);
  const [given, sent] = at.disk.files.get('desk/answers.jsonl')!.split('\n').filter((line) => /"kind":"(given|sent)"/.test(line)) as [string, string];
  const { id } = JSON.parse(sent) as { id: string };
  /** As if many had been given long ago, each to a question of its own. */
  const MANY = 230;
  at.disk.files.set('desk/answers.jsonl', Array.from({ length: MANY }, (_, n) => [given, sent].map((line) => `${line.replaceAll(id, `${id}-${n}`).replaceAll('"item":"1001"', `"item":"${2000 + n}"`)}\n`).join('')).join(''));
  await at.own.start();
  const parts: string[][] = [];
  for (let after: { at: string; mark: string } | null = null; ;) {
    const came: ReplyTo<'answers'> = (await attic.call('answers', { since: LONG_AGO, after })) as never;
    parts.push(came.answers.map(({ mark }) => mark));
    after = came.next;
    if (after === null) break;
  }
  assert.deepEqual([parts.length, parts.flat().sort()], [3, Array.from({ length: MANY }, (_, n) => `${2000 + n}/1`)]);
});
