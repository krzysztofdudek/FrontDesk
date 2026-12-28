import assert from 'node:assert/strict';
import test from 'node:test';
import { agentsComputer, SET_UP } from '../../../sim/command.ts';

const CHILD_THREAD = 'thread:delegated-task:command%3Aone';

test('an agent hears at the start when to ask, how, and what to do before it acts on an answer, in at most 2,000 characters', async () => {
  const { code, says } = await agentsComputer().types('help', 'agents');
  assert.equal(code, 0);
  assert.ok(says.length <= 2000, `${says.length} characters`);
  for (const part of ['front-desk template', 'front-desk ask', 'front-desk wait', 'front-desk show', 'front-desk use', 'front-desk find', 'front-desk help', 'the chat']) assert.ok(says.includes(part), part);
});

test('a thread that another agent started, and a helper, hear one sentence: ask that agent', async () => {
  const [thread, helper] = [await agentsComputer({ thread: CHILD_THREAD }).types('help', 'agents'), await agentsComputer().types('help', 'agents', '--child')];
  assert.deepEqual(thread, helper);
  assert.equal(thread.code, 0);
  assert.match(thread.says, /^Another agent started you\. [^.]*ask that agent[^.]*\.$/);
});

test('an agent outside T3 is nobody\'s child', async () => {
  assert.match((await agentsComputer({ thread: null }).types('help', 'agents')).says, /^The owner reads nothing that agents write/);
});

test('without a desk nothing is said, to nobody', async () => {
  for (const settings of [null, { form: 1 }]) for (const thread of [null, CHILD_THREAD]) assert.deepEqual(await agentsComputer({ settings, thread }).types('help', 'agents'), { code: 0, says: '' });
});

test('a bad file is said at the start too, with its field, and a child still hears its one sentence', async () => {
  const settings = { ...SET_UP, name: '' };
  const { code, says } = await agentsComputer({ settings }).types('help', 'agents');
  assert.equal(code, 5);
  assert.match(says, /is bad: "name" has to be .*ask in the chat/s);
  assert.match((await agentsComputer({ settings, thread: CHILD_THREAD }).types('help', 'agents')).says, /^Another agent started you/);
});

test('while the desk is silent an agent hears one sentence at the start, and a child hears its own without a look at the desk', async () => {
  const [computer, child] = [agentsComputer(), agentsComputer({ thread: CHILD_THREAD })];
  computer.desk.silent = true;
  const asked: boolean[] = [];
  computer.desk.tried = (once) => { asked.push(once); };
  const { code, says } = await computer.types('help', 'agents');
  await computer.types('status');
  assert.deepEqual(asked, [true, false], 'the start of a session asks once, and every other command may ask a second time');
  assert.deepEqual([code, says.split('\n').length], [0, 1]);
  assert.match(says, /does not answer now\. Until it does, ask in the chat\.$/);
  child.desk.now = () => { throw new Error('the desk was asked'); };
  assert.equal((await child.types('help', 'agents')).code, 0);
});

test('the help names every command that there is, and nothing typed is help too', async () => {
  const computer = agentsComputer();
  const { code, says } = await computer.types('help');
  assert.equal(code, 0);
  assert.deepEqual(await computer.types(), { code, says });
  const named = [...says.matchAll(/^  front-desk ([a-z-]+)/gm)].map(([, name]) => name as string);
  for (const name of named) assert.doesNotMatch((await computer.types(name, '--nothing-like-this')).says, /There is no "front-desk/, name);
});
