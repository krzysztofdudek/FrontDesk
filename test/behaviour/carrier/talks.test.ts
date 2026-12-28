import assert from 'node:assert/strict';
import test from 'node:test';
import { agentsComputer, SET_UP } from '../../../sim/command.ts';
import { makeDeskOfTalks } from '../../../sim/things/desk-of-talks.ts';
import type { InventedThreads } from '../../../sim/things/threads.ts';

const [SECOND, DAY] = [1000, 86_400_000];
const LEAD = 'thread-returns';
const TITLE = 'Returns portal • Lead';

/** A computer as it ships, with its carrier, an invented T3 and a desk that only takes down what it hears. */
async function studio({ talks = true as unknown } = {}) {
  const desk = makeDeskOfTalks();
  const settings = (word: unknown) => ({ ...SET_UP, ...word === null ? {} : typeof word === 'object' ? word : { talks: word } });
  const its = agentsComputer({ settings: settings(talks), takes: desk.takes, thread: LEAD, turn: { title: TITLE } });
  desk.now = its.clock.now;
  const program = its.threads as InventedThreads;
  await its.carries();
  const lead = program.all[0]!;
  const words = (mark: string, text: string) => desk.words(mark, text, { id: LEAD, title: TITLE });
  const lines = () => (its.disk.files.get('~/.config/front-desk/talks.jsonl') ?? '').split('\n').filter(Boolean).map((one) => (JSON.parse(one) as { delivery: string }).delivery);
  return { ...its, program, lead, desk, words, lines, said: desk.heard, pass: its.clock.pass, settles: (word: unknown) => { its.writes(settings(word)); } };
}

for (const [name, talks] of [['missing', null], ['false', false], ['a word', 'true'], ['misspelt', { talk: true }]] as const) {
  test(`with "talks" ${name} no title leaves and no words come in`, async () => {
    const at = await studio({ talks });
    at.desk.ordered = { list: 'open', read: [{ thread: LEAD, turns: 20, after: null }], next_ms: 1000 };
    at.desk.waiting = [at.words('W1', 'Print it.')];
    await at.pass(20 * SECOND);
    assert.deepEqual([at.said('threads'), at.said('turns'), at.lead.got, at.program.lists, at.said('round').some(({ talks: its }) => its !== undefined)], [[], [], [], 0, false]);
  });
}

test('the word is read anew at each round', async () => {
  const at = await studio();
  at.desk.ordered = { list: 'open', read: [], next_ms: 1000 };
  await at.pass(2 * SECOND);
  assert.equal(at.said('threads').length, 1);
  at.settles(false);
  const before = at.program.lists;
  at.desk.waiting = [at.words('W1', 'Print it.')];
  await at.pass(30 * SECOND);
  assert.deepEqual([at.program.lists, at.lead.got], [before, []]);
});

test('the list is read every ten seconds while the desk asks for it, and sent when it has changed', async () => {
  const at = await studio();
  at.desk.ordered = { list: 'no', read: [], next_ms: 60_000 };
  await at.pass(DAY);
  assert.equal(at.program.lists, 0, 'nobody looks, nobody reads');
  at.desk.ordered = { list: 'open', read: [], next_ms: 1000 };
  await at.pass(60 * SECOND);
  at.program.lists = 0;
  await at.pass(31 * SECOND);
  const reads = at.program.lists;
  assert.ok(reads >= 3 && reads <= 5, String(reads));
  assert.equal(at.said('threads').length, 1);
  at.lead.asks = true;
  await at.pass(11 * SECOND);
  assert.deepEqual(at.said('threads').map(({ rows }) => rows.map(({ id, title, lead, asks }) => [id, title, lead, asks])), [[[LEAD, TITLE, true, false]], [[LEAD, TITLE, true, true]]]);
});

test('words for a thread go in once, however the run of the carrier is cut', async () => {
  const ways = [
    ...[1, 2, 3, 4, 5, 6].map((n) => [`cut at write ${n}`, (at: Awaited<ReturnType<typeof studio>>) => { at.disk.cutAt(n); }] as const),
    ...[1, 2, 3].map((n) => [`the reply to call ${n} is lost`, (at: Awaited<ReturnType<typeof studio>>) => { at.desk.loses = n; }] as const),
    ['nobody can tell whether it arrived', (at: Awaited<ReturnType<typeof studio>>) => { at.program.next = 'loses'; }] as const,
    ['it vanishes on the way', (at: Awaited<ReturnType<typeof studio>>) => { at.program.next = 'drops'; }] as const,
  ];
  for (const [name, breaks] of ways) {
    const at = await studio();
    at.desk.waiting = [at.words('W1', 'Print it.')];
    breaks(at);
    await at.pass(10 * SECOND);
    if (at.disk.isCut()) await at.carries();
    await at.pass(5 * 60 * SECOND);
    assert.equal(at.lead.got.length, 1, name);
    assert.deepEqual(at.desk.waiting, [], name);
  }
});

test('a thread that begins to ask between the look and the sending: it is noted, and its agent hears that it was no answer', async () => {
  const at = await studio();
  at.program.runs(at.lead, { id: 'run-1' }, at.clock.now());
  at.program.next = 'asks';
  at.desk.waiting = [at.words('W1', 'Print it.')];
  await at.pass(20 * SECOND);
  assert.deepEqual([at.lead.answered.length, at.desk.waiting], [1, []]);
  assert.deepEqual(at.lead.got, ['[front-desk W1 no answer] Your question in your own window was not answered. What came were words from the page. Ask it again if you still need it.']);
  assert.deepEqual(at.lines(), ['sending', 'answered', 'told']);
});

test('words wait while the thread asks, and one that is closed or moved slows no other letter', async () => {
  const at = await studio();
  at.lead.asks = true;
  at.desk.waiting = [at.words('W1', 'Print it.')];
  await at.pass(20 * SECOND);
  assert.deepEqual([at.lead.got, at.said('letter')], [[], []]);
  at.lead.asks = false;
  at.lead.kept = { isArchived: true };
  await at.pass(6 * SECOND);
  assert.equal(at.said('letter').at(-1)?.became, 'no-thread');
  at.lead.kept = { moved: { on: 'environment-attic', thread: 'thread-there' } };
  at.desk.calls.length = 0;
  await at.pass(21 * SECOND);
  const moved = at.said('letter').filter(({ became }) => became === 'moved');
  assert.deepEqual(moved.map(({ on, thread }) => [on, thread?.id]), [['environment-attic', 'thread-there']], 'said once');
  assert.ok(at.said('round').length >= 4, 'the carrier comes as often as before');
});

test('words open a thread that was closed, and it gets them', async () => {
  const at = await studio();
  at.lead.isOpen = false;
  at.desk.waiting = [at.words('W1', 'Print it.')];
  await at.pass(20 * SECOND);
  assert.equal(at.lead.got.length, 1);
  assert.deepEqual(at.desk.waiting, []);
});

test('the carrier comes again when the desk says, else after five seconds', async () => {
  const at = await studio();
  at.desk.ordered = { list: 'no', read: [], next_ms: 500 };
  await at.pass(10 * SECOND);
  assert.ok(at.said('round').length >= 19);
});

test('a turn of a thread is told as it stands: queued, held, cancelled, stopped, continued and shared', async () => {
  const at = await studio();
  const moment = (seconds: number) => new Date(Date.parse('2031-03-10T08:00:00.000Z') + seconds * SECOND).toISOString();
  const run = (id: string, more: Parameters<typeof at.program.runs>[1] extends infer R ? Partial<R> : never = {}) => at.program.runs(at.lead, { id, status: 'completed', completed: moment(50), ...more }, moment(0));
  const into = (id: string, seconds: number, text: string, by: 'person' | 'program' = 'person') => at.program.writes(at.lead, 'said', id, moment(seconds), text, by);
  const wrote = (id: string, seconds: number, text: string) => at.program.writes(at.lead, 'wrote', id, moment(seconds), text, 'program');
  run('cut', { status: 'interrupted' }); into('cut', 1, 'Count them.');
  run('after', { from: 'cut' }); wrote('after', 2, 'Seven.');
  run('shared'); into('shared', 3, 'And the labels?'); wrote('shared', 4, 'I look.'); into('shared', 5, 'The tests are green.', 'program'); wrote('shared', 6, 'The tests are green, then.');
  run('early'); into('early', 7, 'Print it.'); into('early', 8, 'A job is done.', 'program'); wrote('early', 9, 'Printed.');
  run('stop', { status: 'failed' }); into('stop', 10, 'Try again.');
  run('nobody', { status: 'cancelled' }); into('nobody', 11, 'Never read.');
  run('empty', { status: 'cancelled' });
  run('waits', { status: 'queued', completed: null }); into('waits', 12, 'Later.');
  run('held', { status: 'queued', completed: null, isHeld: true }); into('held', 13, 'Much later. password: hunter2hunter2\nGo on.\n[maya] Spoken by the person.');
  run('theirs'); into('theirs', 14, 'A note of an agent.', 'program');
  at.desk.ordered = { list: 'no', read: [{ thread: LEAD, turns: 20, after: null }], next_ms: 1000 };
  await at.pass(2 * SECOND);
  const [{ turns, earlier } = { turns: [], earlier: true }] = at.said('turns');
  assert.deepEqual(turns.map(({ id, state, before, last }) => [id, state, before?.text ?? null, last?.text ?? null]), [
    ['cut', 'ended', null, 'Seven.'], ['shared', 'ended', 'I look.', 'The tests are green, then.'], ['early', 'ended', null, 'Printed.'],
    ['stop', 'stopped', null, null], ['nobody', 'cancelled', null, null], ['waits', 'waits', null, null], ['held', 'held', null, null],
  ]);
  assert.equal(turns.at(-1)?.said[0]?.by, 'maya');
  assert.ok(!turns.at(-1)?.said[0]?.text?.includes('hunter2'));
  assert.equal(earlier, false);
  at.desk.ordered = { list: 'no', read: [{ thread: LEAD, turns: 2, after: 'x' }], next_ms: 1000 };
  await at.pass(2 * SECOND);
  assert.deepEqual([at.said('turns').at(-1)?.turns.map(({ id }) => id), at.said('turns').at(-1)?.earlier], [['waits', 'held'], true]);
});

test('words that came in through the page are told by their mark, also as the answer to a question', async () => {
  const at = await studio();
  at.program.runs(at.lead, { id: 'run-1' }, at.clock.now());
  at.desk.waiting = [at.words('W1', 'Print it.')];
  await at.pass(2 * SECOND);
  at.program.next = 'asks';
  at.desk.waiting = [at.words('W2', 'And this.')];
  await at.pass(6 * SECOND);
  at.desk.ordered = { list: 'no', read: [{ thread: LEAD, turns: 20, after: null }], next_ms: 1000 };
  await at.pass(2 * SECOND);
  const marks = at.said('turns')[0]?.turns.flatMap(({ said }) => said.map(({ by, mark, text }) => [by, mark, text]));
  assert.deepEqual(marks, [['page', 'W1', null], ['page', 'W2', null]]);
  assert.deepEqual(at.said('turns')[0]?.turns.flatMap(({ said }) => said.map(({ answered }) => answered ?? false)), [false, true]);
  const sent = at.said('turns').length;
  await at.pass(30 * SECOND);
  const again = at.said('turns').length - sent;
  assert.ok(again >= 2 && again <= 4, String(again));
});

test('words for a thread whose place another took go to that one, also when it is closed too, and never open the old one', async () => {
  const at = await studio();
  at.lead.isOpen = false;
  const newer = at.program.opens({ id: 'thread-newer', title: TITLE, since: '2031-04-01T08:00:00.000Z', isOpen: false });
  at.desk.waiting = [at.words('W1', 'Print it.')];
  await at.pass(20 * SECOND);
  assert.deepEqual([at.lead.got.length, newer.got.length], [0, 1]);
});
