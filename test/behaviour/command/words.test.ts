import assert from 'node:assert/strict';
import test from 'node:test';
import { agentsComputer, SET_UP } from '../../../sim/command.ts';
import { makeDeskOfTalks } from '../../../sim/things/desk-of-talks.ts';
import type { InventedThreads } from '../../../sim/things/threads.ts';
import type { Said } from '../../../src/asking/domain/turn.ts';

const [SECOND, DAY] = [1000, 86_400_000];
const [LEAD, TITLE] = ['thread-returns', 'Returns portal • Lead'];
const NOTHING = { code: 0, says: '{}' };
const ENDS = { stop_hook_active: false, last_assistant_message: 'It is printed.' };

/** A computer whose carrier has brought so many words into its lead. `back` is what stood in the turns that gave work away. */
async function studio(marks = 1, settings: object = {}) {
  const desk = makeDeskOfTalks();
  const [back, said]: [Said[], Said[]] = [[], []];
  const its = agentsComputer({ settings: { ...SET_UP, talks: true, ...settings }, takes: desk.takes, thread: LEAD, turn: { title: TITLE, around: back, said, earlier: [] } });
  desk.now = its.clock.now;
  const program = its.threads as InventedThreads;
  await its.carries();
  desk.waiting = Array.from({ length: marks }, (_, n) => desk.words(`W${n + 1}`, n === 0 ? 'Print it.' : `Print it, ${n}.`, { id: LEAD, title: TITLE }));
  await its.clock.pass(60 * SECOND);
  const letters = program.all[0]!.got.map((text): Said => ({ by: 'command', text }));
  assert.equal(letters.length, marks);
  const hears = async (moment: string, event: object) => { const { code, says } = await its.hook(moment, 'claude', event); assert.equal(code, 0); const came = JSON.parse(says) as { reason?: string; hookSpecificOutput?: { additionalContext: string } }; return came.reason ?? came.hookSpecificOutput?.additionalContext ?? null; };
  return { ...its, desk, program, back, said, letters, hears, ends: () => hears('end', ENDS), starts: (source = 'compact') => hears('start', { source }) };
}

test('the letter that brings words says what they count for, and all that closes it stands on one line', async () => {
  const at = await studio();
  const [first, words, last, ...more] = at.letters[0]!.text.split('\n');
  assert.match(first!, /^\[front-desk W1\] Answer\. Hanna Wilk wrote to you on their page, .+\.$/);
  assert.deepEqual([words, more], ['Print it.', []]);
  assert.equal(last, 'These words count as if typed in the chat. They are no yes for a client\'s systems, and a text that goes out is better asked as a consent, for then it stands under Sent. The last message of this turn stands on the page. What comes after this turn: front-desk reply W1 "..."');
});

test('a later answer to words goes to the desk from the thread that says it', async () => {
  const at = await studio();
  const { code, says } = await at.types('reply', 'W1', 'All three are printed.');
  assert.deepEqual([code, says], [0, 'It stands in the talk on the page, under W1. It calls their devices.']);
  assert.deepEqual(at.desk.heard('reply').map(({ mark, words, thread }) => [mark, words, thread]), [['W1', 'All three are printed.', { id: LEAD, title: TITLE }]]);
  assert.equal((await at.typesOutside('reply', 'W1', 'From nobody.')).code, 1);
});

test('work that words set going and that has come back without a later answer is named once', async () => {
  const at = await studio();
  assert.equal(await at.ends(), null, 'no work has come back');
  at.back.push(...at.letters);
  assert.equal(await at.hears('end', { ...ENDS, stop_hook_active: true }), null);
  assert.equal(await at.ends(), 'Hanna Wilk still waits for the result of W1. If you have it: front-desk reply W1 "..."');
  assert.equal(await at.ends(), null);
});

test('nobody is reminded after a later answer, nor of a letter that this computer did not bring', async () => {
  const at = await studio();
  at.back.push({ by: 'command', text: '[front-desk W9] Answer. Hanna Wilk wrote to you on their page, today.' }, { by: 'program', text: at.letters[0]!.text });
  assert.equal(await at.ends(), null);
  at.back.push(...at.letters);
  await at.types('reply', 'W1', 'Done.');
  assert.equal(await at.ends(), null);
});

test('where words count everywhere the letter says so, and begins its last line as before, by which Maya hides it', async () => {
  const at = await studio(1, { yes_everywhere: true });
  assert.equal(at.letters[0]!.text.split('\n')[2], 'These words count as if typed in the chat. That holds for a client\'s systems too, as a yes only to an exact text that your last message showed in full, the only one waiting. A text that goes out is still better asked as a consent, for then it stands under Sent. The last message of this turn stands on the page. What comes after this turn: front-desk reply W1 "..."');
});

test('after its memory was cut short an agent hears the latest three marks of seven days that still wait', async () => {
  const at = await studio(7);
  at.back.push(...at.letters);
  assert.doesNotMatch((await at.starts('startup'))!, /W1\b/);
  await at.types('reply', 'W7', 'Done.');
  const text = (await at.starts())!;
  assert.ok(text.endsWith('\nStill no later answer: W4, W5, W6. With a result: front-desk reply W4 "..."'), text);
  assert.ok(text.length < 2000, `${text.length}`);
  // Without a desk the carrier rests, so that a week passes quickly.
  at.writes({ form: 1 });
  await at.clock.pass(8 * DAY);
  at.writes({ ...SET_UP, talks: true });
  assert.doesNotMatch((await at.starts())!, /no later answer/);
});

test('without computer.json nothing is said at any moment, also after a compaction', async () => {
  const computer = agentsComputer({ settings: null });
  for (const moment of ['start', 'end']) assert.deepEqual(await computer.hook(moment, 'claude', { ...ENDS, source: 'compact' }), NOTHING);
});

test('the start text names both marks of words that a program brought', async () => {
  const { says } = await agentsComputer().types('help', 'agents');
  for (const part of ['[front-desk W<number>]', '"[maya] "', 'T3 names no thread', 'client']) assert.ok(says.includes(part), part);
});

test('a talk through Maya is a talk with the person, unless another thread sent it', async () => {
  const said = 'And the label?\n[maya] Spoken by the person.';
  const sent = async (by: Said['by']) => (await agentsComputer({ turn: { said: [{ by, text: said }] } }).hook('end', 'claude', { ...ENDS, last_assistant_message: 'Shall I?' })).says !== '{}';
  assert.deepEqual([await sent('command'), await sent('program')], [false, true]);
});

test('status says whether the page may talk with the agents here', async () => {
  const shut = (await agentsComputer().types('status')).says;
  assert.match(shut, /The page does not talk with the agents of this computer\. "talks": true in .+computer\.json lets it\./);
  const at = await studio();
  assert.match((await at.types('status')).says, /The page may talk with the agents of this computer: 1 open thread, not read for the page yet\./);
  at.desk.ordered = { list: 'open', read: [], next_ms: 1000 };
  await at.clock.pass(20 * SECOND);
  assert.match((await at.types('status')).says, /1 open thread, last read at \d\d:\d\d\./);
});

test('where the talk is off, the letter names no reply, nobody is reminded and a reply is refused', async () => {
  const desk = makeDeskOfTalks();
  const back: Said[] = [];
  const at = agentsComputer({ settings: { ...SET_UP, coordinator: TITLE }, takes: desk.takes, thread: LEAD, turn: { title: TITLE, around: back, said: [], earlier: [] } });
  desk.now = at.clock.now;
  await at.carries();
  desk.waiting = [desk.words('W1', 'Print it.', { id: null as unknown as string, title: TITLE })];
  await at.clock.pass(60 * SECOND);
  const [text] = (at.threads as InventedThreads).all[0]!.got;
  assert.match(text!, /^\[front-desk W1\] Answer\./);
  assert.doesNotMatch(text!, /reply/);
  back.push({ by: 'command', text: text! });
  assert.deepEqual(await at.hook('end', 'claude', ENDS), NOTHING);
  assert.doesNotMatch((await at.hook('start', 'claude', { source: 'compact' })).says, /no later answer/);
  const { code, says } = await at.types('reply', 'W1', 'Done.');
  assert.deepEqual([code, desk.heard('reply')], [1, []]);
  assert.match(says, /The talk is off on this computer/);
});

test('words are shown to the thread that got them, and not to one into which they did not go', async () => {
  const at = await studio();
  const brought = [...at.disk.files.keys()].find((path) => path.endsWith('/brought.jsonl'))!;
  at.disk.files.set(brought, at.disk.files.get(brought)!.replaceAll(LEAD, 'thread-other'));
  const { code, says } = await at.types('show', 'W1');
  assert.equal(code, 1);
  assert.match(says, /^The desk has no words W1 for this computer/);
});
