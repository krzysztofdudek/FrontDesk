import assert from 'node:assert/strict';
import test from 'node:test';
import { answers, GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { consent, decision } from '../../../sim/worlds/agents-ask.ts';
import { COORDINATOR, twoAreas } from '../../../sim/worlds/two-areas.ts';

const MINUTE = 60_000;
/** The coordinator on Attic has an answer to one question, and the real computer Studio asks another one. */
async function askedTwice(question = decision(), button = '30 days', words: string | null = 'Also for sale items.', trusts = true) {
  const { at, attic } = await twoAreas();
  const its = await studioIn(at, { trusts });
  const page = await at.browser('Hanna Wilk');
  const before = (await attic.ask(question, { thread: COORDINATOR }))!.item!;
  await answers(at, page, `${before}`, button, words);
  await at.pass(GONE_OUT);
  const item = Number(await its.asks(decision({ short: 'Sale items' })));
  return { ...its, attic, before, item, close: () => attic.call('close', { item, thread: COORDINATOR, cites: before }) };
}

test('a lead whose question the coordinator closed hears why, with the words that the person signed, and that this is no answer', async () => {
  const cases: readonly (readonly [Parameters<typeof askedTwice>, RegExp])[] = [
    [[], /\] Look first\. The coordinator closed 1002, because Hanna Wilk said to question 1001:\n {2}30 days\n {2}Also for sale items\.\nThis is no answer to 1002\. If it does not settle it, ask anew\.\nTo check it: front-desk show 1001$/],
    [[decision(), '14 days', null], /\] Look first\. The coordinator closed 1002, because Hanna Wilk said to question 1001: "14 days" This is no answer to 1002\. If it does not settle it, ask anew\.\n/],
    [[consent(), 'Do not send it', null], /because Hanna Wilk answered question 1001: They refused the text\. Nothing goes out\. This is no answer to 1002\./],
    /** Without a key that counts here nobody can tell whose words these are, so they are not said. */
    [[decision(), '30 days', 'Also for sale items.', false], /\] Look first\. The coordinator closed 1002 because of an answer to question 1001\.\nThis is NOT to be taken for the word of a person: no key .*\nThis is no answer to 1002\./],
  ];
  for (const [given, reads] of cases) {
    const { at, thread, close, studio, types } = await askedTwice(...given);
    assert.ok((await close())!.ok);
    await at.pass(SOON);
    assert.deepEqual([thread.got.length, reads.test(thread.got[0]!)], [1, true], thread.got[0]);
    /** A carrier that begins again finds nothing more to bring. */
    await studio.carries();
    await at.pass(3 * MINUTE);
    assert.equal(thread.got.length, 1);
    const { code, says } = await types('show', 'C1002');
    assert.deepEqual([code, /The coordinator closed it, because it was answered before, .*\nThat answer, with its signature: front-desk show 1001\n/.test(says)], [1, true], says);
  }
});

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
  assert.match(thread.got[0]!, /\] Look first\. The coordinator closed 1002: It was settled in the talk\.\nThe words of the person, as an agent wrote them down, and not signed:\n {2}Make it 30 days\.\nThis is no answer to 1002\. If it does not settle it, ask anew\.$/);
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
