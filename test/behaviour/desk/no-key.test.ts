import assert from 'node:assert/strict';
import test from 'node:test';
import { request, type OpenHouse } from '../../../sim/house.ts';
import { ROW } from '../../../sim/worlds/hanna-asks.ts';
import { house, PAGE } from '../../../sim/worlds/hanna-house.ts';
import { sentText } from '../../../src/shared/both/text.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';

const [SOON, GONE_OUT, HOUR] = [4_000, 12_000, 3_600_000];
/** A call of a page that shows no key at all. */
const says = async (at: OpenHouse, door: string, what: unknown) => {
  const came = (await at.ask(`${PAGE}/${door}`, await request(door, what, at.clock.now())))!;
  return came.status === 200 ? JSON.parse(new TextDecoder().decode(came.bytes)) : { status: came.status };
};
const waits = async (at: OpenHouse, item: string) => (await says(at, 'look', {})).look.waits.find((one: { item: string }) => one.item === item);
const answer = async (at: OpenHouse, id: string, item: string, more: object = {}, question?: unknown) => says(at, 'hand-in', { do: 'answer', id, about: null, instead: null, question: question ?? await waits(at, item), pick: 1, words: null, files: [], ...more });
const stored = (at: OpenHouse) => (at.disk.files.get('desk/answers.jsonl') ?? '').split('\n').filter(Boolean).map((line) => JSON.parse(line));

test('the desk says itself who answered, when and for how much, under no key', async () => {
  const at = await house(['mail']);
  const question = await waits(at, ROW.mail);
  const { agree, files } = question.shown;
  assert.deepEqual(await answer(at, 'one', ROW.mail), { done: null });
  const [{ answer: { text, signed, person } }] = stored(at);
  assert.deepEqual([person, text.person, text.key, text.at, text.print, signed], ['Hanna Wilk', 'Hanna Wilk', 'none', `${at.clock.now().slice(0, 19)}Z`, question.print, { key: 'none', proof: {} }]);
  assert.equal(text.agreed, sumOf(sentText({ ...agree, files: files.filter(({ goes_out }: { goes_out: boolean }) => goes_out).map(({ sha256 }: { sha256: string }) => sha256) })));
  await at.pass(GONE_OUT);
  assert.equal(at.projects['rates']!.answers.length, 1);
});

test('a page that says who, when or for how much is refused, and so is one that sends both forms, or half a letter', async () => {
  const at = await house(['returns']);
  const file = { sha256: sumOf('x'), bytes: 1, name: 'a\ud800', type: 'text/plain', says: null };
  for (const more of [{ person: 'Omar Lind' }, { at: '2031-01-01T00:00:00Z' }, { agreed: sumOf('x') }, { key: 'none' }, { proof: { text: { print: 'x', pick: 1, words: null, files: [] } } }, { words: 'a\ud800' }, { files: [file] }, { pick: 9 }]) {
    assert.deepEqual(await answer(at, 'one', ROW.returns, more), { refused: 'bad-call' }, JSON.stringify(more));
  }
  assert.deepEqual(stored(at), []);
});

test('the same answer is known by its name, two presses in one second are two, and the place in the journal says which is later, however the clock was set', async () => {
  const at = await house(['returns', 'label']);
  const [question, other] = [await waits(at, ROW.returns), await waits(at, ROW.label)];
  assert.deepEqual([await answer(at, 'one', ROW.returns), await answer(at, 'two', ROW.label)], [{ done: null }, { done: null }]);
  assert.deepEqual([await answer(at, 'one', ROW.returns, {}, question), await answer(at, 'one', ROW.label, {}, other)], [{ done: null }, { refused: 'bad-call' }]);
  await at.pass(GONE_OUT);
  const { computer } = at.projects['returns']!;
  at.clock.set(new Date(Date.parse(at.clock.now()) - HOUR).toISOString());
  assert.deepEqual(await answer(at, 'three', ROW.returns, { instead: 'one', pick: 2 }, question), { done: null });
  await at.pass(GONE_OUT);
  const [first, second] = computer.answers().filter(({ mark }) => mark.startsWith(`${ROW.returns}/`)).map(({ proof }) => proof);
  assert.deepEqual([second!.text['pick'], second!.signed['replaces'], 'replaces' in first!.signed, computer.got.length], [2, first!.text['at'], false, 3]);
});

test('words to the coordinator go without a key, once', async () => {
  const at = await house(['returns']);
  for (let again = 0; again < 2; again += 1) assert.deepEqual(await says(at, 'hand-in', { do: 'say', id: 'w', words: 'Stop the portal.', files: [] }), { done: null });
  assert.deepEqual(await says(at, 'hand-in', { do: 'say', id: 'w', words: 'Go on.', files: [] }), { refused: 'bad-call' });
  await at.pass(GONE_OUT + SOON);
  assert.deepEqual(at.coordinator.got.map(({ text }) => text), ['Stop the portal.']);
});
