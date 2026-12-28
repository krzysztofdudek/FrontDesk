import assert from 'node:assert/strict';
import test from 'node:test';
import { agentsComputer } from '../../../sim/command.ts';

const HOSTS = ['claude', 'codex', 'copilot'];
const MINUTE = 60_000;
const NOTHING = { code: 0, says: '{}' };
const ENDS = { stop_hook_active: false, last_assistant_message: 'All is in. Shall I send it out?' };
type Computer = Parameters<typeof agentsComputer>[0];
/** What a lead hears at the end of such a turn, or null. */
async function hears(computer: Computer, said: object = ENDS): Promise<string | null> {
  const { code, says } = await agentsComputer(computer).hook('end', 'claude', said);
  assert.equal(code, 0);
  const answer = JSON.parse(says) as { decision?: string; reason?: string };
  assert.equal(answer.decision, answer.reason === undefined ? undefined : 'block');
  return answer.reason ?? null;
}

test('each program that runs agents hears the words of the start as it takes them', async () => {
  for (const [moment, event, typed] of [['start', 'SessionStart', []], ['child', 'SubagentStart', ['--child']]] as const) {
    const computer = agentsComputer();
    const { says: words } = await computer.types('help', 'agents', ...typed);
    for (const host of HOSTS) {
      const { code, says } = await computer.hook(moment, host);
      assert.equal(code, 0);
      assert.doesNotMatch(says, /\n/);
      assert.deepEqual(JSON.parse(says), host === 'copilot' ? { additionalContext: words } : { hookSpecificOutput: { hookEventName: event, additionalContext: words } }, host);
    }
  }
});

test('a plugin on a computer without a desk hears that there is nothing to say, at every moment', async () => {
  for (const settings of [null, { form: 1 }]) for (const moment of ['start', 'child', 'end']) assert.deepEqual(await agentsComputer({ settings }).hook(moment, 'claude', ENDS), NOTHING);
});

test('a bad file is told at the start and ends well, or the plugin would take it for silence', async () => {
  const { code, says } = await agentsComputer({ settings: '{' }).hook('start', 'copilot');
  assert.equal(code, 0);
  assert.match((JSON.parse(says) as { additionalContext: string }).additionalContext, /is bad: it is not JSON.*ask in the chat/);
});

test('a lead whose turn nobody but a program started, and that ends with a question to the owner, is sent to the page', async () => {
  const reason = await hears({});
  for (const part of ['front-desk ask', 'end with its number', 'If it was no question']) assert.ok(reason?.includes(part), part);
  assert.equal(await hears({}, { stop_hook_active: false }), reason, 'a program that does not say how the turn ended');
  assert.equal(await hears({ turn: { said: [{ by: 'person', text: '[front-desk 141/2] Hanna Wilk answered.' }] } }), reason, 'what follows from an answer');
  assert.equal(await hears({ turn: { earlier: [{ by: 'person', text: 'Good morning.', ago: 31 * MINUTE }] } }), reason, 'a talk that is over');
});

test('a lead hears it once, and an event that nobody can read lets the agent go', async () => {
  assert.equal(await hears({}, { ...ENDS, stop_hook_active: true }), null);
  assert.equal(await hears({}, { last_assistant_message: ENDS.last_assistant_message }), null);
  for (const event of ['', 'null', '[', '7']) assert.deepEqual(await agentsComputer().hook('end', 'codex', event), NOTHING, event);
});

test('a talk that the owner began stays in the chat, also when the work they set going comes back into it', async () => {
  const typed = { by: 'person', text: 'And the label?' } as const;
  assert.equal(await hears({ turn: { said: [typed] } }), null);
  assert.equal(await hears({ turn: { around: [typed] } }), null);
  assert.equal(await hears({ turn: { earlier: [{ ...typed, ago: 29 * MINUTE }] } }), null);
  assert.equal(await hears({ turn: { said: [{ by: 'program', text: '[front-desk W12] And the label?' }] } }), null, 'they wrote on the page, and read the end of the turn there');
});

test('only a lead is sent to the page, and nobody when it cannot be told who asks', async () => {
  for (const turn of [{ title: 'Returns portal' }, { isOwn: false }, null]) assert.equal(await hears({ turn }), null);
  assert.equal(await hears({ thread: null }), null);
});

test('nobody is sent to a page that takes no question now', async () => {
  assert.equal(await hears({ hasKey: false }), null);
  const computer = agentsComputer();
  computer.desk.silent = true;
  assert.deepEqual(await computer.hook('end', 'claude', ENDS), NOTHING);
});

test('what asks the owner something is told from what only looks like it', async () => {
  const ask = async (last: string) => await hears({}, { ...ENDS, last_assistant_message: last }) !== null;
  for (const text of ['Which one do you want?', 'Which one? **A** or **B**', 'Is it **30 days**?', 'It is ready. Let me know when it may go out.', 'I wait here. Please confirm the text.', `${'It is long. '.repeat(200)}Shall I?`]) assert.equal(await ask(text), true, text);
  for (const text of ['All is in.', 'The form asks "Which one do you want?" and works.', 'They ask „Which one?” there.', '`a ? b : c` is gone.', '```\nShall I?\n```\nDone.', '> Shall I?\n\nI did.', '# What came of it?\n\nAll is in.', '| Shall I? |\n\nDone.', 'See https://example.com/a?b=1 for it.', `Shall I? I did. ${'It is long. '.repeat(100)}`]) assert.equal(await ask(text), false, text);
});

test('a hook that is typed otherwise does nothing and says how it is typed', async () => {
  const computer = agentsComputer();
  for (const words of [[], ['start'], ['claude'], ['start', 'end'], ['start', 'claude', 'end']]) {
    const { code, says } = await computer.types('hook', ...words);
    assert.equal(code, 2);
    assert.match(says, /start, child or end, then claude, codex or copilot/);
  }
});
