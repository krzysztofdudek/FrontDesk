import assert from 'node:assert/strict';
import test from 'node:test';
import { contentOf } from '../../../sim/things/computer.ts';
import { whyNot } from '../../../src/answers/offers.ts';
import { sumOf } from '../../../src/shared/domain/sum.ts';
import { house, PAGE } from '../../../sim/worlds/hanna-house.ts';
import { AGENTS, ANSWER, ANSWERED, LISTED, REFUSED, SAME, TAKE_BACK, WAITING, WAITS } from '../../../src/answers/forms/maya.ts';
import type { Form } from '../../../src/shared/domain/closed.ts';
import saved from '../../saved/answers/maya/1.json' with { type: 'json' };
import areas from '../../saved/answers/maya/1-areas.json' with { type: 'json' };

const [SOON, MINUTE, TEN_SECONDS] = [20_000, 60_000, 10_000];
type House = Awaited<ReturnType<typeof house>>;
const bytes = (one: unknown) => new TextEncoder().encode(typeof one === 'string' ? one : JSON.stringify(one));
/** A program beside the page, which sends the address of the desk as its Origin. */
async function calls(at: House, door: 'waiting' | 'answer' | 'agents', said: unknown, origin = PAGE, from?: string) {
  const reply = await at.ask(`${PAGE}/${door}`, { method: 'POST', headers: { origin, 'content-type': 'application/json', ...from ? { 'x-forwarded-for': from } : {} }, body: bytes(said) });
  const text = new TextDecoder().decode(reply!.bytes);
  return { status: reply!.status, text, said: reply!.status === 200 ? JSON.parse(text) : null };
}
const fits = (form: Form<unknown>, one: unknown) => assert.equal(form(one), null, JSON.stringify(one));
async function waits(at: House) { const { said } = await calls(at, 'waiting', { form: 1, known: null }); fits(WAITS, said); return said; }
const itemIn = (list: { waits: { item: number; print: string; how: string }[] }, item: string) => list.waits.find((one) => one.item === Number(item))!;
const PLAIN = '121';
const ID = 'b7c1-0000-0000-0001';
const answer = (one: { item: number; print: string }, more: object = {}) => ({ form: 1, id: ID, item: one.item, print: one.print, pick: 1, words: null, ...more });

test('each saved call and reply fits its form', () => {
  for (const [form, all] of [[WAITING, saved.waiting], [SAME, [saved.same]], [WAITS, [saved.waits]], [ANSWER, saved.answer], [TAKE_BACK, [saved.take_back]], [ANSWERED, saved.answered], [REFUSED, saved.refused], [AGENTS, saved.agents], [LISTED, [saved.listed, areas.listed]]] as const) for (const one of all) fits(form, one);
});

test('what waits is what the page counts, in its order, and the same state is said in one word', async () => {
  const at = await house();
  const page = await at.browser('Hanna Wilk');
  const came = await waits(at);
  const { waits: shown } = page.state.given;
  assert.equal(came.count, came.waits.length);
  assert.deepEqual(came.waits.map((one: { item: number }) => one.item), shown.filter(({ for: whose }: { for: string | null }) => whose === null || whose === 'Hanna Wilk').map(({ item }: { item: string }) => Number(item)));
  const first = came.waits[0];
  assert.equal(first.link, `${PAGE}/#question/${first.item}`);
  for (const one of came.waits) assert.equal(one.how === 'pick', one.options.length > 0 || (one.kind === 'decision' && one.how === 'pick'));
  assert.ok(came.waits.some((one: { how: string }) => one.how === 'pick') && came.waits.some((one: { how: string }) => one.how === 'page'));
  assert.deepEqual((await calls(at, 'waiting', { form: 1, known: came.state })).said, { form: 1, same: true });
});

test('an answer can be taken back for ten seconds, the same id twice is one answer, and then it goes to its agent as one of the page does', async () => {
  const at = await house();
  const one = itemIn(await waits(at), PLAIN);
  const first = (await calls(at, 'answer', answer(one))).said;
  fits(ANSWERED, first);
  assert.deepEqual((await calls(at, 'answer', answer(one))).said, first);
  assert.ok(!(await waits(at)).waits.some(({ item }: { item: number }) => item === one.item));
  assert.deepEqual((await calls(at, 'answer', { form: 1, take_back: ID })).said, { form: 1, ok: true, until: null });
  assert.deepEqual((await calls(at, 'answer', { form: 1, take_back: ID })).said, { form: 1, ok: true, until: null });
  assert.ok(itemIn(await waits(at), PLAIN));
  const again = answer(one, { id: 'b7c1-0000-0000-0002', pick: null, words: 'As a date.' });
  assert.equal((await calls(at, 'answer', again)).said.ok, true);
  await at.pass(TEN_SECONDS + SOON);
  assert.deepEqual((await calls(at, 'answer', again)).said, { form: 1, ok: true, until: null });
  assert.equal(at.disk.files.get('desk/answers.jsonl')!.split('"kind":"sent"').length - 1, 1);
});

test('what is refused says why, and writes nothing', async () => {
  const at = await house();
  const list = await waits(at);
  const [pick, page] = [itemIn(list, PLAIN), list.waits.find((each: { how: string }) => each.how === 'page')];
  const wrong = [
    [answer(pick, { print: '1:other' }), 'changed'], [answer(pick, { item: 9999 }), 'gone'], [answer(page), 'page-only'],
    [answer(pick, { pick: null }), 'bad-call'], [answer(pick, { pick: null, words: '  ' }), 'bad-call'], [answer(pick, { pick: null, words: '' }), 'bad-call'], [answer(pick, { pick: 9 }), 'bad-call'], [answer(pick, { id: 'short' }), 'bad-call'], [answer(pick, { extra: 1 }), 'bad-call'],
    ['not json', 'bad-call'], [{ form: 1, take_back: ID }, 'gone'],
  ] as const;
  for (const [said, why] of wrong) assert.deepEqual((await calls(at, 'answer', said)).said, { form: 1, ok: false, why }, JSON.stringify(said));
  for (const door of ['waiting', 'agents'] as const) assert.deepEqual((await calls(at, door, { form: 2 })).said, { form: 1, ok: false, why: 'bad-call' });
  assert.ok(!at.disk.files.has('desk/answers.jsonl'));
});

test('after the ten seconds an answer that no computer has fetched can still be taken back, and one that was fetched is too late', async () => {
  const at = await house(['returns']);
  const one = itemIn(await waits(at), PLAIN);
  assert.equal((await calls(at, 'answer', answer(one))).said.ok, true);
  await at.pass(TEN_SECONDS + SOON);
  assert.deepEqual((await calls(at, 'answer', { form: 1, take_back: ID })).said, { form: 1, ok: false, why: 'too-late' });
});

test('words that say nothing beside a choice count as none', async () => {
  for (const words of ['', '  \n ']) {
    const at = await house(['returns']);
    const one = itemIn(await waits(at), PLAIN);
    assert.equal((await calls(at, 'answer', answer(one, { words }))).said.ok, true, JSON.stringify(words));
    assert.match(at.disk.files.get('desk/answers.jsonl')!, /"words":null/);
  }
});

test('the id of an answer that was taken back is gone when it comes again', async () => {
  const at = await house(['returns']);
  const one = itemIn(await waits(at), PLAIN);
  await calls(at, 'answer', answer(one));
  await calls(at, 'answer', { form: 1, take_back: ID });
  assert.deepEqual((await calls(at, 'answer', answer(one))).said, { form: 1, ok: false, why: 'gone' });
});

test('an answer of the page with files of its own is taken back on the page alone', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk');
  const asked = page.state.given.waits.find(({ item }: { item: string }) => item === PLAIN);
  const file = { sha256: sumOf(contentOf('notes.txt')), bytes: contentOf('notes.txt').length, name: 'notes.txt', type: 'text/plain', says: null };
  await page.asks('bring', bytes(`${JSON.stringify({ sha256: file.sha256, part: 0 })}\n${new TextDecoder().decode(contentOf('notes.txt'))}`));
  const came = await page.asks('hand-in', { do: 'answer', id: ID, about: null, instead: null, question: asked, pick: 1, words: null, files: [file] });
  assert.equal(came!.said.done, null, JSON.stringify(came!.said));
  assert.deepEqual((await calls(at, 'answer', { form: 1, take_back: ID })).said, { form: 1, ok: false, why: 'page-only' });
});

test('a desk that cannot read what it has written says that it takes nothing now', () => {
  for (const code of ['cannot-read', 'unknown:3', 'no-room', 'no-disk']) assert.equal(whyNot(code), 'no-room', code);
});

test('a thread that no reply to a computer can carry is not asked of it', async () => {
  const at = await house(['returns']);
  const studio = at.own.computer('Studio');
  studio.talks = { environment: 'environment-studio', list: null };
  await studio.round(at.clock.now());
  const page = await at.browser('Hanna Wilk');
  for (const thread of ['x'.repeat(201), '  ', 'thread-returns']) await page.asks('look', { talk: { on: 'Studio', thread } });
  await studio.round(at.clock.now());
  assert.deepEqual(studio.asked!.read.map(({ thread }) => thread), ['thread-returns']);
});

test('another web page, and a computer that finds no page, get the bytes of an address that is not there', async () => {
  const at = await house();
  const nothing = await at.ask(`${PAGE}/nothing-of-the-kind`, { method: 'GET', headers: {}, body: new Uint8Array() });
  for (const [door, said] of [['waiting', saved.waiting[0]], ['answer', saved.answer[0]], ['agents', saved.agents[0]]] as const) {
    const reply = await calls(at, door, said, 'https://elsewhere.example');
    assert.deepEqual([reply.status, reply.text], [404, new TextDecoder().decode(nothing!.bytes)]);
  }
});

const ROW_OF = { id: 'thread-returns', title: 'Returns portal • Lead', group: { id: 'group-shop', name: 'Shop' }, project: 'Returns portal', lead: true, child: false, closed: false, working: null, asks: true, talked: null };

test('a row of the list names its area, and none for the area of the page', async () => {
  const at = await house(['returns']);
  const computers = ['Studio', 'Mill'].map((one) => at.own.computer(one));
  for (const one of computers) one.talks = { environment: `environment-${one === computers[0] ? 'studio' : 'mill'}`, list: null };
  await calls(at, 'agents', { form: 1, find: false });
  for (const one of computers) { await one.round(at.clock.now()); assert.equal((await one.call('threads', { list: 'open', rows: [ROW_OF] }))!.ok, true); }
  const came = (await calls(at, 'agents', { form: 1, find: false })).said;
  fits(LISTED, came);
  const rows = came.groups.flatMap((group: { rows: { computer: string; area: string | null }[] }) => group.rows);
  assert.deepEqual(rows.map(({ computer, area }: { computer: string; area: string | null }) => [computer, area]).sort(), [['Mill', 'Halden'], ['Studio', null]]);
});

test('the list of threads is that of the page, keeps the computers reading for a minute, and holds no text of a message', async () => {
  const at = await house(['returns']);
  const studio = at.own.computer('Studio');
  studio.talks = { environment: 'environment-studio', list: null };
  await studio.round(at.clock.now());
  assert.equal(studio.asked!.list, 'no');
  assert.deepEqual((await calls(at, 'agents', { form: 1, find: false })).said, { form: 1, groups: [] });
  await studio.round(at.clock.now());
  assert.equal(studio.asked!.list, 'open');
  assert.equal((await studio.call('threads', { list: 'open', rows: [ROW_OF] }))!.ok, true);
  const came = (await calls(at, 'agents', { form: 1, find: false })).said;
  fits(LISTED, came);
  assert.deepEqual(came.groups.map((group: { id: string | null; name: string | null }) => [group.id, group.name]), [['group-shop', 'Shop']]);
  assert.deepEqual(came.groups[0].rows, [{ environment: 'environment-studio', thread: ROW_OF.id, computer: 'Studio', area: null, title: ROW_OF.title, lead: true, works: false, asks: true, talked: null, closed: false, silent: false }]);
  assert.deepEqual((await calls(at, 'agents', { form: 1, find: true })).said, { form: 1, ok: false, why: 'no-search' });
  await at.pass(2 * MINUTE);
  await studio.round(at.clock.now());
  assert.equal(studio.asked!.list, 'no');
});
