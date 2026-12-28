import assert from 'node:assert/strict';
import test from 'node:test';
import { agentsComputer } from '../../../sim/command.ts';
import { decision } from '../../../sim/worlds/agents-ask.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import wording from '../../saved/asking/wording/1.json' with { type: 'json' };
import own from '../../saved/asking/keys/1.json' with { type: 'json' };
import asked from '../../saved/asking/asked/1.json' with { type: 'json' };

const FOLDER = '~/.config/front-desk';
async function studio(more: Parameters<typeof agentsComputer>[0] = {}) {
  const { own: attic, clock } = await house();
  const computer = agentsComputer({ desk: { ask: attic.ask, clock }, ...more });
  const { files: _, permanent_says: __, ...plain } = decision({ details: 'Up to 60.' });
  const asks = async (what: object = {}) => { computer.lays('question.json', { ...plain, ...what }); const { code, says } = await computer.types('ask', 'question.json'); return [code, says] as const; };
  return { attic, computer, asks, calls: () => attic.heard.length };
}
/** Put together here, so that no program that looks for keys finds one in this file. */
const SECRETS = [
  `-----BEGIN ${'PRIVATE'} KEY-----`, `gh${'p_'}${'a1B2'.repeat(9)}`, `AK${'IA'}${'ABCD1234'.repeat(2)}`, `sk${'-'}${'a1B2'.repeat(8)}`, `eyJ${'hbGciOiJIUzI1'}.eyJ${'zdWIiOiIxMjM0'}.${'a1B2c3D4e5'}`,
  `GOC${'SPX-'}${'a1B2'.repeat(7)}`, `gl${'rt-'}${'a1B2'.repeat(5)}`, `post${'gres'}://hanna:${'open'}@depot.example/db`, `The password: ${'hunter'}2hunter2`, `api_key=${'9f8e7d6c5b4a'}`, `http${'s'}://hanna:${'open'}@example.com/`,
];

test('a password or a key leaves this computer by no command, and the refusal does not say it again', async () => {
  const { computer, asks, calls } = await studio();
  for (const secret of SECRETS) {
    const [code, says] = await asks({ context: `Use this. ${secret}` });
    assert.deepEqual([code, /"context" holds something that looks like a password or a key/.test(says), says.includes(secret)], [2, true, false], secret);
  }
  assert.match((await asks({ files: [{ path: 'question.json', says: SECRETS[1] }] }))[1], /"files\[0\]\.says" holds/);
  const secret = SECRETS[1]!;
  computer.lays('say.txt', secret);
  for (const words of [['say', 'say.txt'], ['reply', '141/1', secret], ['withdraw', '141', '--why', secret], ['use', '141', '--for', secret], ['alarm', 'copy', '--from', secret, '--since', '2031-03-10T09:00Z']]) assert.deepEqual([(await computer.types(...words)).code, calls()], [2, 0], words[0]);
  for (const context of ['A password has at least 12 letters. Which one is new: the first?', 'The token: whoever holds it may enter.', 'Password: at least 8 characters.', 'The password is green there.', 'Read https://example.com/keys?first=1.']) assert.equal((await asks({ context }))[0], 0, context);
});

test('letters that nobody sees or that turn the writing are refused, and those that belong to a language or a picture are not', async () => {
  const { asks } = await studio();
  for (const letter of ['\u200b', '\u202e', '\u2066', '\u{e0041}', '\u0007']) assert.match((await asks({ context: `Pay ${letter}100.` }))[1], /"context" holds letters that nobody can see/, letter.codePointAt(0)?.toString(16));
  assert.match((await asks({ options: [{ choice: 'Yes\u202e', leads: 'It goes out.' }, { choice: 'No', leads: 'It stays.' }] }))[1], /"options\[0\]\.choice" holds/);
  for (const context of ['Line one.\n\tLine two.', '\u05e9\u05dc\u05d5\u05dd', 'Family: \u{1f468}\u200d\u{1f469}\u200d\u{1f467}']) assert.equal((await asks({ context }))[0], 0, context);
});

test('a computer has rules of its own for words, in a file of its own, and without the file there are none', async () => {
  const { computer, asks, calls } = await studio();
  const context = 'See the thread for more.';
  assert.equal((await asks({ context }))[0], 0);
  computer.disk.files.set(`${FOLDER}/wording.json`, JSON.stringify(wording));
  const before = calls();
  assert.deepEqual(await asks({ context }), [2, 'Not asked. "context" sends them to a thread, See the thread, which they cannot open. Write here what they need.']);
  assert.equal(calls(), before);
  assert.equal((await asks({ details: context }))[0], 0);
  const ends = async (text: string) => (await computer.hook('end', 'claude', { stop_hook_active: false, last_assistant_message: text })).says;
  assert.match(await ends('It is ready. What do you say'), /"decision":"block"/);
  assert.equal(await ends('It is ready.'), '{}');
  for (const bad of ['{', '{"form":2,"refuses":[],"asks":[]}', '{"form":1,"refuses":[],"asks":["("]}']) {
    computer.disk.files.set(`${FOLDER}/wording.json`, bad);
    /** A bad file is told aloud and holds no question up. A password is looked for all the same. */
    const [code, says] = await asks({ short: `Another ${bad.length}` });
    assert.deepEqual([code, /^14\d\. Go on.*\nWarning: .*wording\.json does not fit/.test(says)], [0, true], says);
    assert.match((await computer.types('status')).says, /wording\.json does not fit/);
    assert.equal((await asks({ context: SECRETS[1] }))[0], 2);
  }
});

test('a rule for the sentence of a question leaves an alarm alone, and one for an alarm leaves the question alone', async () => {
  const { computer, asks } = await studio();
  const rule = (place: string) => { computer.disk.files.set(`${FOLDER}/wording.json`, JSON.stringify({ form: 1, refuses: [{ pattern: 'line \\d+', in: [place], says: 'names {it}, which they cannot see.' }], asks: [] })); };
  const text = 'Did it stop in line 7?';
  const isHeldBack = async () => /"text" names line 7/.test((await computer.says(text, 'alarm', 'copy', '--since', '2031-03-10T09:00Z')).says);
  rule('question.text');
  assert.deepEqual(await asks({ text }), [2, 'Not asked. "text" names line 7, which they cannot see.']);
  assert.equal(await isHeldBack(), false);
  rule('text');
  assert.equal((await asks({ text }))[0], 0);
  assert.equal(await isHeldBack(), true);
});

test('a thread that another agent started asks nobody, and is told whom to ask', async () => {
  const { asks, calls } = await studio({ thread: 'mcp:delegated-task:11111111' });
  const [code, says] = await asks();
  assert.deepEqual([code, /ask that agent/.test(says), calls()], [1, true, 0]);
});

test('what an earlier version wrote on this computer is read as it was meant', async () => {
  const { computer } = await studio();
  computer.disk.files.set(`${FOLDER}/keys.jsonl`, own.map((one) => `${JSON.stringify(one)}\n`).join(''));
  computer.disk.files.set(`${FOLDER}/asked.jsonl`, asked.map((one) => `${JSON.stringify(one)}\n`).join(''));
  assert.doesNotMatch((await computer.types('status')).says, /no answer signed/);
  /** Of the two keys the second one still counts, for the first had vouched for it before it ended. */
  computer.disk.files.set(`${FOLDER}/keys.jsonl`, [own[0], own[2], own[1]].map((one) => `${JSON.stringify(one)}\n`).join(''));
  assert.match((await computer.types('status')).says, /No key of a person counts here yet/);
});
