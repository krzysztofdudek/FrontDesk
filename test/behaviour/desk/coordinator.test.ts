import assert from 'node:assert/strict';
import test from 'node:test';
import { ROW } from '../../../sim/worlds/hanna-asks.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import { COORDINATOR, LEAD, twoAreas } from '../../../sim/worlds/two-areas.ts';
import type { Browser } from '../../../sim/house.ts';

const MINUTE = 60_000;
const logOf = (page: Browser) => (page.state.given.log as { kind: string; id: string; at: string; text?: string; files?: { name: string }[]; state?: string }[]);
const writes = async (page: Browser, words: string) => { await page.write('say', words); await page.press(page.buttons().find((one) => one.act === 'send' && one.value === 'say')!); };
const said = (id: string, at: string, more: object = {}) => ({ id, by: 'answered' as const, at, text: `The text of ${id}.`, files: [], ...more });

test('the talk belongs to the one computer where the coordinator works: no other one brings to it, takes from it or hears that it is there', async () => {
  const { at, studio, attic, mill } = await twoAreas();
  at.coordinator.silent = true;
  const page = await at.browser('Hanna Wilk');
  await page.files('say', { name: 'Prices.txt', type: 'text/plain', text: 'one, two' });
  await writes(page, 'What went out?');
  await at.pass(1_000);
  const now = at.clock.now();
  const [begun, sum] = [{ mark: 'W1', became: 'begun', by: 'carrier', thread: COORDINATOR, doubt: null } as const, page.state.given.log[0].files.length && (await attic.call('words', { mark: 'W1' }))!['proof'].text.files[0].sha256 as string];
  const round = async (one: typeof studio) => { const came = (await one.call('round', { counts: [], doubt: null, working: null }))!; return [came['talk'], (came['letters'] as { mark: string }[]).map(({ mark }) => mark)]; };
  for (const one of [studio, mill]) {
    assert.deepEqual(await round(one), [null, []], one.name);
    assert.equal((await one.call('talk', { said: [said('from-another', now)] }))!.refused, 'not-yours');
    assert.equal((await one.call('letter', begun))!.refused, 'not-yours');
    for (const mark of ['W1', 'W77']) assert.deepEqual([(await one.call('words', { mark }))!.refused, (await one.call('release', { mark }))!.refused], ['gone', 'gone']);
    assert.equal((await one.call('say', { thread: COORDINATOR, text: 'It is all out.' }))!.refused, 'not-yours');
    assert.equal(await one.piece(sum), null);
  }
  assert.deepEqual(await round(attic), [{ title: COORDINATOR.title, since: null }, ['W1']]);
  assert.equal(await attic.piece(sum), 'one, two');
  const words = (await attic.call('words', { mark: 'W1' }))!;
  assert.deepEqual([words['person'], words['proof'].text.words, (await attic.call('words', { mark: 'W77' }))!.refused], ['Hanna Wilk', 'What went out?', 'gone']);
  await at.pass(MINUTE);
  assert.deepEqual(logOf(page).map(({ kind }) => kind), ['mine']);
});

test('what is said in the thread of the coordinator stands in the talk once, however often it is brought, and never later than now', async () => {
  const { at, attic } = await twoAreas();
  const page = await at.browser('Hanna Wilk');
  const now = at.clock.now();
  const ahead = new Date(Date.parse(now) + 60 * MINUTE).toISOString();
  const brings = (...all: ReturnType<typeof said>[]) => attic.call('talk', { said: all });
  const typed = { ...said('one', now), by: 'typed' as const, text: null, files: ['The form.png'] };
  for (let time = 0; time < 2; time += 1) assert.ok((await brings(typed as never, said('two', ahead), said('two', ahead)))!.ok);
  await at.own.start();
  assert.ok((await brings(said('two', ahead)))!.ok);
  await at.pass(MINUTE);
  assert.deepEqual(logOf(page).map(({ kind, id, text, files }) => [kind, id, text, files]), [['typed', 'one', '', [{ name: 'The form.png' }]], ['coordinator', 'two', 'The text of two.', undefined]]);
  assert.ok(logOf(page).every(({ at: when }) => when <= at.clock.now()));
  /** From there on the computer reads that thread, and a clock that ran ahead hides nothing that comes after it. */
  const { talk } = (await attic.call('round', { counts: [], doubt: null, working: null }))! as unknown as { talk: { since: string } };
  assert.ok(talk.since <= at.clock.now());
});

test('the coordinator puts a text into the talk from its own thread, once, and no other thread does', async () => {
  const { at, attic } = await twoAreas();
  const page = await at.browser('Hanna Wilk');
  const says = (thread: typeof LEAD, text: string, id?: string) => attic.call('say', { thread, text }, id);
  assert.equal((await says(LEAD, 'It is all out.'))!.refused, 'not-yours');
  const id = attic.nextId();
  for (let time = 0; time < 2; time += 1) assert.ok((await says(COORDINATOR, 'It is all out.', id))!.ok);
  assert.equal((await says(COORDINATOR, 'Something else.', id))!.refused, 'other-call');
  assert.ok((await says(COORDINATOR, 'It is all out.'))!.ok);
  await at.pass(MINUTE);
  assert.deepEqual(logOf(page).map(({ kind, text }) => [kind, text]), [['coordinator', 'It is all out.'], ['coordinator', 'It is all out.']]);
});

test('only whoever runs the page has the talk, and nobody has one where nobody coordinates', async () => {
  const { at } = await twoAreas();
  at.coordinator.tells('It is all out.');
  const [hanna, omar, lena] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind'), await at.browser('Lena Falk')];
  await at.pass(MINUTE);
  const has = (page: Browser) => [page.state.given.you.coordinator, logOf(page).length, page.all().some(({ field }) => field === 'say')];
  assert.deepEqual([hanna, omar, lena].map(has), [[true, 1, true], [false, 0, false], [false, 0, false]]);
});

test('a talk that nobody can read stops only the talk: questions and answers go on, nothing is written behind the damage, and no file of it is cleared', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk');
  await page.files('say', { name: 'Prices.txt', type: 'text/plain', text: 'one, two' });
  await writes(page, 'What went out?');
  await at.pass(MINUTE);
  const file = 'desk/talk.jsonl';
  const damaged = `${at.disk.files.get(file)}{"form":1,"kind":"sa\n{}\n`;
  at.disk.files.set(file, damaged);
  await at.own.start();
  assert.match(at.own.noTalk.join(), /damaged-line:/);
  /** After an hour the desk clears its files. */
  await page.sight(false);
  await at.pass(61 * MINUTE);
  await page.sight(true);
  assert.deepEqual([page.state.given.noTalk, logOf(page)], ['attic', []]);
  await page.go(ROW.returns);
  await page.press('30 days');
  await at.pass(MINUTE);
  assert.equal(at.projects['returns']!.answers.length, 1);
  assert.equal((await at.own.computer('Attic').call('say', { thread: { id: 'thread-home', title: COORDINATOR.title }, text: 'It is all out.' }))!.refused, 'no-disk');
  assert.equal(at.disk.files.get(file), damaged);
  assert.ok([...at.disk.files.values()].includes('one, two'));
  /** Another person hears nothing of a talk, nor of its damage. */
  assert.equal((await at.browser('Omar Lind')).state.given.noTalk, null);
});

test('when a computer began to write words into the thread and says nothing more, the page cannot tell whether they arrived, also after the coordinator spoke, until it hears', async () => {
  const { at, attic } = await twoAreas();
  at.coordinator.silent = true;
  const page = await at.browser('Hanna Wilk');
  await writes(page, 'What went out?');
  await at.pass(1_000);
  const tells = (became: 'begun' | 'ended') => attic.call('letter', { mark: 'W1', became, by: 'carrier', thread: COORDINATOR, doubt: null });
  const state = async () => { await page.sight(true); return logOf(page).find(({ kind }) => kind === 'mine')!.state; };
  const says = /Cannot tell whether it arrived\. The computer looks in the thread and sends it again only when it is not there, so nothing can happen twice\./;
  assert.ok((await tells('begun'))!.ok);
  await at.pass(MINUTE - 10_000);
  assert.deepEqual([await state(), says.test(page.lines().join(' '))], ['on-way', false]);
  await at.pass(20_000);
  assert.deepEqual([await state(), says.test(page.lines().join(' '))], ['unsure', true]);
  assert.ok((await attic.call('talk', { said: [said('one', at.clock.now())] }))!.ok);
  assert.deepEqual([await state(), says.test(page.lines().join(' '))], ['unsure', true]);
  assert.ok((await tells('ended'))!.ok);
  assert.deepEqual([await state(), says.test(page.lines().join(' '))], ['got', false]);
});

test('the talk goes to its newest line when somebody sends words, and stays where they read when something else comes', async () => {
  const { at, attic } = await twoAreas();
  const page = await at.browser('Hanna Wilk');
  const where = () => page.state.topAt;
  await writes(page, 'What went out?');
  await at.pass(1_000);
  const first = where();
  assert.notEqual(first, null);
  assert.ok((await attic.call('talk', { said: [said('one', at.clock.now())] }))!.ok);
  await page.sight(true);
  assert.equal(where(), first);
  await writes(page, 'And the label?');
  assert.notEqual(where(), first);
});
