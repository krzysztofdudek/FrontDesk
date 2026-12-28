import assert from 'node:assert/strict';
import test from 'node:test';
import type { InventedComputer, Told } from '../../../sim/things/computer.ts';
import { consent, decision, file, steps } from '../../../sim/worlds/agents-ask.ts';
import { COORDINATOR, LEAD, OTHER, twoAreas } from '../../../sim/worlds/two-areas.ts';
import { canonical } from '../../../src/shared/both/signed.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';

type At = Awaited<ReturnType<typeof twoAreas>>['at'];
const [SOON, MINUTE] = [20_000, 60_000];
const all = { project: null, thread: null, after: null };
const itemsOf = (came: Told | null) => (came!['questions'] as { item: number }[]).map(({ item }) => item);
const later = (at: At, ms: number) => new Date(Date.parse(at.clock.now()) + ms).toISOString();
/** Hanna opens this question, and presses this button. */
async function presses(at: At, page: Awaited<ReturnType<At['browser']>>, item: number, button: string, words: string | null = null) {
  await page.sight(true);
  await page.go(`${item}`);
  page.scrollToEnd();
  if (words !== null) await page.answer(words);
  await page.press(button);
}

test('the list of an area holds each question whole that nobody has decided, with the hour until which it was put off and the words with which somebody asked back', async () => {
  const { at, studio, attic, mill } = await twoAreas();
  const until = later(at, 12 * MINUTE);
  assert.equal((await studio.ask(decision({ short: 'Labels', files: [file('Label.png')] }), { thread: LEAD }))!.item, 1001);
  await attic.ask(consent(), { project: 'Carrier rates' });
  await studio.ask(steps(), { thread: OTHER, for: 'Hanna Wilk' });
  await studio.ask(decision({ short: 'Decided' }));
  await mill.ask(decision(), { project: 'Intake' });
  const page = await at.browser('Hanna Wilk');
  assert.deepEqual((await page.asks('hand-in', { do: 'put-off', item: '1001', until }))!.said, { done: null });
  await presses(at, page, 1002, 'Send', 'Leave out Tern Post.');
  await presses(at, page, 1004, '30 days');
  await at.pass(SOON);
  const came = await attic.call('list', all);
  assert.deepEqual(itemsOf(came), [1001, 1002, 1003]);
  const [first, second, third] = came!['questions'];
  const { shown } = (await attic.call('show', { item: 1001 }))!['question'];
  assert.deepEqual([first.shown, shown.files[0].name, first.put_off, first.answered_back, first.thread, first.project], [shown, 'Label.png', until, null, LEAD, 'Returns portal']);
  assert.deepEqual([second.put_off, second.answered_back.person, second.answered_back.words, second.thread], [null, 'Hanna Wilk', 'Leave out Tern Post.', null]);
  assert.deepEqual([third.for, third.asks, third.thread], ['Hanna Wilk', OTHER.title, OTHER]);
  assert.deepEqual([itemsOf(await mill.call('list', all)), itemsOf(await studio.call('list', { ...all, project: 'Carrier rates' })), itemsOf(await studio.call('list', { ...all, thread: OTHER.id })), itemsOf(await mill.call('list', { ...all, project: 'Carrier rates' }))], [[90001], [1002], [1003], []]);
  /** The hour passes, and all of it stands there after a restart too. */
  await at.own.start();
  assert.equal((await studio.call('list', all))!['questions'][0].put_off, until);
  await at.pass(12 * MINUTE);
  assert.equal((await studio.call('list', all))!['questions'][0].put_off, null);
});

test('a list that is too long comes in parts, and none of it is passed over', async () => {
  const { at, studio, attic } = await twoAreas();
  const big = 'a'.repeat(190_000);
  for (let n = 0; n < 45; n += 1) assert.ok((await (n % 2 ? studio : attic).ask(consent({ short: `Text ${n}`, agree: { text: `${n} ${big}`, place: 'By mail', to: 'Alder Parcel' } })))!.ok);
  const parts: number[][] = [];
  for (let after: number | null = null; ;) {
    const came: Told | null = await studio.call('list', { ...all, after });
    parts.push(itemsOf(came));
    after = parts.at(-1)!.at(-1)!;
    if (came!['more'] === false) break;
  }
  assert.ok(parts.length > 1);
  assert.deepEqual(parts.flat(), Array.from({ length: 45 }, (_, n) => 1001 + n));
  assert.deepEqual(at.own.failed, []);
});

test('the coordinator closes a question that was answered before, whoever asked it, and the asker gets a letter with that answer as it was signed', async () => {
  const { at, studio, attic, mill } = await twoAreas();
  const page = await at.browser('Hanna Wilk');
  const before = (await attic.ask(decision(), { thread: COORDINATOR }))!.item!;
  const [again, alone, open] = [(await studio.ask(decision({ short: 'Sale items' }), { thread: LEAD }))!.item!, (await studio.ask(decision({ short: 'Outside T3' })))!.item!, (await studio.ask(decision({ short: 'Still open' }), { thread: LEAD }))!.item!];
  const halden = (await mill.ask(decision(), { project: 'Intake', thread: LEAD }))!.item!;
  const close = (on: InventedComputer, item: number, cites: number, thread: typeof LEAD | null = COORDINATOR) => on.call('close', { item, thread, cites });
  const cited = ({ refused, at: place }: Told) => [refused, place];
  assert.deepEqual(cited((await close(attic, again, before))!), ['gone', 'cites']);
  await presses(at, page, before, '30 days', 'Also for sale items.');
  await presses(at, page, halden, '14 days');
  await at.pass(SOON);
  for (const [on, thread] of [[attic, LEAD], [attic, null], [studio, COORDINATOR], [studio, LEAD]] as const) assert.equal((await close(on, again, before, thread))!.refused, 'not-yours');
  /** Of the other area it hears neither that there is such a question nor that there is such an answer. */
  assert.deepEqual([await close(attic, halden, before), await close(mill, again, before)].map((one) => cited(one!)), [['gone', null], ['gone', null]]);
  assert.deepEqual([cited((await close(attic, again, halden))!), cited((await close(attic, again, again))!), cited((await close(attic, before, again))!)[0]], [['gone', 'cites'], ['gone', 'cites'], 'gone']);
  for (const item of [again, alone]) assert.deepEqual(await close(attic, item, before), { form: 1, ok: true });
  studio.loses = true;
  await at.pass(SOON);
  studio.loses = false;
  await at.own.start();
  await at.pass(3 * MINUTE);
  const letters = studio.got.filter(({ kind }) => kind === 'closed') as Extract<(typeof studio.got)[number], { kind: 'closed' }>[];
  assert.deepEqual(letters.map(({ mark, to, item, why, quotes }) => [mark, to, item, why, quotes]), [[`C${again}`, LEAD, again, null, null]]);
  const { cites } = letters[0]!;
  assert.deepEqual([cites!.proof, cites!.question.item], [attic.answers()[0]!.proof, `${before}`]);
  /** And the desk has nothing more to bring there. */
  assert.deepEqual((await studio.call('round', { counts: [], doubt: null, working: null }))!['letters'], []);
  const { why, quotes, cites: number } = (await studio.call('show', { item: again }))!['ended'];
  assert.deepEqual([why, quotes, number], ['answered-before', '30 days\nAlso for sale items.', before]);
  assert.deepEqual(itemsOf(await studio.call('list', all)), [open]);
});

test('when the coordinator takes a question back its asker hears why, and whoever takes back their own hears nothing', async () => {
  const { at, studio, attic } = await twoAreas();
  const [one, own] = [(await studio.ask(decision(), { thread: LEAD }))!.item!, (await studio.ask(consent(), { thread: LEAD }))!.item!];
  const back = (on: InventedComputer, item: number, thread: typeof LEAD, quotes: string | null) => on.call('withdraw', { item, thread, why: 'It was settled in the talk.', quotes, crossing: null });
  assert.ok((await back(attic, one, COORDINATOR, 'Make it 30 days.'))!.ok);
  assert.ok((await back(studio, own, LEAD, null))!.ok);
  await at.pass(3 * MINUTE);
  assert.deepEqual(studio.got.map((letter) => letter.kind === 'closed' && [letter.mark, letter.why, letter.quotes, letter.cites]), [[`C${one}`, 'It was settled in the talk.', 'Make it 30 days.', null]]);
  /** What becomes of that letter is said by the computer of its asker alone, and it can go out once more. */
  const says = (on: InventedComputer) => on.call('letter', { mark: `C${one}`, became: 'read', by: 'carrier', thread: LEAD, doubt: null });
  assert.deepEqual([(await says(attic))!.refused, (await says(studio))!.ok, (await studio.call('letter', { mark: `C${own}`, became: 'read', by: 'carrier', thread: LEAD, doubt: null }))!.refused], ['not-yours', true, 'gone']);
});

test('whoever sees that their question was closed with an earlier answer can answer it all the same, and that answer counts', async () => {
  const { at, studio, attic } = await twoAreas();
  const page = await at.browser('Hanna Wilk');
  const before = (await attic.ask(decision(), { thread: COORDINATOR }))!.item!;
  const again = (await studio.ask(decision({ permanent: true, permanent_says: 'Money that was paid back stays there.' }), { thread: LEAD }))!.item!;
  await presses(at, page, before, '30 days', 'Also for sale items.');
  await at.pass(SOON);
  await page.go(`${again}`);
  assert.ok((await attic.call('close', { item: again, thread: COORDINATOR, cites: before }))!.ok);
  await at.pass(SOON);
  assert.ok(page.says('You answered this today: “30 days, Also for sale items.”. The coordinator closed it with that answer.'), page.lines().join('\n'));
  await page.press('Answer anyway');
  await page.press('14 days');
  await at.pass(SOON);
  const [answer] = studio.answers();
  assert.deepEqual([answer?.mark, answer?.proof.text.pick], [`${again}/1`, 2]);
  const { ended } = (await studio.call('show', { item: again }))!;
  assert.equal(ended.why, 'answered');
  assert.equal((await studio.call('use', { mark: `${again}/1`, agreed: null, answer: sumOf(canonical(answer!.proof.text)), what: 'The money goes back.' }))!.ok, true);
  /** One that was only taken back takes nothing any more. */
  const gone = (await studio.ask(decision(), { thread: LEAD }))!.item!;
  await at.pass(SOON);
  await page.go(`${gone}`);
  assert.ok((await studio.call('withdraw', { item: gone, thread: LEAD, why: 'It was settled.', quotes: null, crossing: null }))!.ok);
  await at.pass(SOON);
  assert.ok(!page.has('anyway') && !page.has('14 days'));
});
