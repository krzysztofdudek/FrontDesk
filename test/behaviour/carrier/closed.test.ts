import assert from 'node:assert/strict';
import test from 'node:test';
import { answers, GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { consent, decision } from '../../../sim/worlds/agents-ask.ts';
import { COORDINATOR, twoAreas } from '../../../sim/worlds/two-areas.ts';

const MINUTE = 60_000;
/** The coordinator on Attic has an answer to one question, and the real computer Studio asks another one. */
async function askedTwice(question = decision(), button = '30 days', words: string | null = 'Also for sale items.') {
  const { at, attic } = await twoAreas();
  const its = await studioIn(at);
  const page = await at.browser('Hanna Wilk');
  const before = (await attic.ask(question, { thread: COORDINATOR }))!.item!;
  await answers(at, page, `${before}`, button, words);
  await at.pass(GONE_OUT);
  const item = Number(await its.asks(decision({ short: 'Sale items' })));
  return { ...its, attic, before, item, close: () => attic.call('close', { item, thread: COORDINATOR, cites: before }) };
}

test('a letter about a closed question is brought once, whatever becomes of the computer or of T3 meanwhile', async () => {
  for (const [name, goesWrong] of [['taken by T3, and nobody heard', 'loses'], ['lost on the way to T3', 'drops'], ['refused by T3', 'refuses']] as const) {
    const { at, studio, thread, close } = await askedTwice();
    studio.threads.next = goesWrong;
    await close();
    await at.pass(4 * MINUTE);
    assert.equal(thread.got.length, 1, name);
    assert.deepEqual((await at.own.computer('Studio').call('round', { counts: [], doubt: null, working: null }))!['letters'], [], name);
  }
});

test('a question that the coordinator takes back comes with the reason, and with words from a chat that are called unsigned', async () => {
  const { at, attic, item, thread } = await askedTwice();
  await attic.call('withdraw', { item, thread: COORDINATOR, why: 'It was settled in the talk.', quotes: 'Make it 30 days.', crossing: null });
  await at.pass(SOON);
  assert.match(thread.got[0]!, /\] Look first\. The coordinator closed 1002: It was settled in the talk\.\nThe words of the person, as an agent wrote them down:\n {2}Make it 30 days\.\nThis is no answer to 1002\. If it does not settle it, ask anew\.$/);
});

test('no lead hears of a question that it never asked, though the desk says that somebody closed it', async () => {
  const { at, close, thread, lies, before } = await askedTwice();
  lies((door, said) => {
    if (door === 'round') for (const one of said.letters) if (one.kind === 'closed') one.mark = `C${before}`;
    if (door === 'letter') { for (const field of Object.keys(said)) delete said[field]; Object.assign(said, { form: 1, ok: true }); }
  });
  await close();
  await at.pass(MINUTE);
  assert.deepEqual(thread.got, []);
});
