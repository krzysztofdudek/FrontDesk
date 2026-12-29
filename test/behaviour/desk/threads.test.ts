import assert from 'node:assert/strict';
import test from 'node:test';
import { HERE, house } from '../../../sim/worlds/hanna-house.ts';
import threaded from '../../saved/talk/talk/1-talks.json' with { type: 'json' };
import alarms from '../../saved/talk/talk/1-alarms.json' with { type: 'json' };

const SOON = 20_000;
type Entry = { kind: string; text?: string };

async function opensTalk() {
  const at = await house(['returns'], [], HERE, { answers: ['Attic'], alarms: [] });
  at.disk.files.set('desk/talk.jsonl', [...alarms, ...threaded].map((line) => `${JSON.stringify(line)}\n`).join(''));
  await at.own.start();
  return at;
}

test('words to a thread of their own count in the row of the marks, and reach neither the coordinator nor the talk with them', async () => {
  const at = await opensTalk();
  const page = await at.browser('Hanna Wilk', 'computer');
  await at.pass(SOON);
  assert.deepEqual(at.coordinator.letters.map(({ mark }) => mark), ['W1', 'W3']);
  const attic = at.own.computer('Attic');
  const heard = (await attic.call('answers', { since: '2026-01-01T00:00:00.000Z', after: null }))!['answers'] as { mark: string }[];
  assert.deepEqual(heard.map(({ mark }) => mark), ['W1', 'W3']);
  assert.equal((await attic.call('words', { mark: 'W2' }))!.refused, 'gone');
  assert.equal((await attic.call('words', { mark: 'W3' }))!.ok, true);
  const mine = () => (page.state.given.log as Entry[]).filter(({ kind }) => kind === 'mine').map(({ text }) => text);
  assert.deepEqual(mine(), ['Is the label ready?', 'And the envelope?']);
  assert.deepEqual([at.own.noTalk, at.own.failed, page.state.given.alarms.length], [[], [], 1]);
  await page.write('say', 'One more.');
  await page.press(page.buttons().find((one) => one.act === 'send' && one.value === 'say')!);
  await at.pass(SOON);
  assert.equal(at.coordinator.letters.at(-1)!.mark, 'W6');
});

test('words that were taken back are begun by nobody', async () => {
  const at = await opensTalk();
  const came = await at.own.computer('Studio').call('letter', { mark: 'W4', became: 'begun', by: 'carrier', thread: null, doubt: null });
  assert.equal(came!.refused, 'ended');
});

test('a computer of another area that says it lets the page talk is asked nothing of another one, and one that does not say so is heard as before', async () => {
  const at = await house(['returns', 'halden']);
  const mill = at.own.computer('Mill');
  const round = { counts: [], doubt: null, working: null };
  const plain = await mill.call('round', round);
  assert.equal((await mill.call('threads', { list: 'open', rows: [] }))!.refused, 'gone');
  const asked = await mill.call('round', { ...round, talks: { environment: 'EXAMPLE-environment', list: null } });
  assert.equal(JSON.stringify(asked), JSON.stringify({ ...plain, talks: { list: 'no', read: [], next_ms: 5000 } }));
  assert.equal((await mill.call('turns', { thread: 'thread-returns', turns: [], earlier: false }))!.refused, 'gone');
});

test('a file of a reply is not cleared away with those that nothing names', async () => {
  const at = await house(['returns']);
  const [named, unnamed] = [`files/${'ee439ee2b8db5768f2489fcb88747474c2bb4bec353dbbfe836e3a932e9a85da'}.0`, `files/${'a'.repeat(64)}.0`];
  at.disk.files.set('desk/talk.jsonl', threaded.map((line) => `${JSON.stringify(line)}\n`).join(''));
  at.disk.files.set(named, 'prints').set(unnamed, 'nothing');
  await at.own.start();
  await at.pass(61 * 60_000);
  assert.deepEqual([at.disk.files.has(named), at.disk.files.has(unnamed)], [true, false]);
});
