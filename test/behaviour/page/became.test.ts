import assert from 'node:assert/strict';
import test from 'node:test';
import type { Device, Page } from '../../../sim/page.ts';
import { ASKS, clock, FILES, NOW, ROW } from '../../../sim/worlds/hanna-asks.ts';
import { go, open } from '../../../sim/worlds/hanna-page.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';

const EACH: Device[] = ['phone', 'computer'];
const [SECOND] = [1000];
const did = (page: Page) => page.desk.sent.map(({ do: what }) => what);
const last = (page: Page) => page.desk.sent.at(-1);
/** What stands under the answers, with the colour of each line there. */
const stands = (page: Page) => ({ lines: page.lines(), looks: page.all().map(({ look }) => look).filter((look) => /^st\b/.test(look)) });
/** An answer to an ordinary question that has arrived, and what the project then said. */
function answered(change: (page: Page) => void = () => {}, device: Device = 'phone') {
  const page = go(open({ who: 'hanna', device }), ROW.returns);
  page.press('30 days');
  page.pass(10 * SECOND);
  change(page);
  page.give();
  return page;
}

test('the files of an old question that are gone are named and not fetched, in the group in which they stood', () => {
  for (const device of EACH) {
    const page = go(open({ who: 'hanna', device }), ROW.label);
    page.press('Yes, print it so');
    page.pass(10 * SECOND);
    const entry = page.desk.answer(ROW.label);
    entry.question.now.gone = [FILES.label.sha256, FILES.film.sha256];
    page.give();
    page.press('change');
    assert.equal(page.everything().filter((line) => line.includes('It was kept until 90 days after the question had ended.')).length, 2);
    assert.ok(page.says('Label.png') && !page.has('fetch'));
    assert.ok(page.all().some(({ src }) => src?.includes(FILES.small.sha256)) && !page.all().some(({ src }) => src?.includes(FILES.label.sha256)));
  }
});

test('#answer-undo: for ten seconds it can be taken back, and then the question stands open again with its words', () => {
  for (const device of EACH) {
    const page = reach('answer-undo', device);
    assert.ok(page.says('Goes out in 7 s'));
    page.press('Take back');
    assert.deepEqual([did(page), page.state.open.id, page.title()], [['answer', 'take-back'], ROW.returns, '(6) Front Desk']);
    assert.ok(!page.has('undo'), 'no trace stays');
  }
  const words = go(open({ who: 'hanna', device: 'phone' }), ROW.returns);
  words.answer('but not at Christmas');
  words.press('30 days');
  words.press('Take back');
  assert.equal(words.state.drafts[ROW.returns], 'A, but not at Christmas');
});

test('#answer-arrived: it says since when the answer lies in the thread, with the green tick, and never more', () => {
  for (const device of EACH) {
    const page = reach('answer-arrived', device);
    page.pass(60 * 60 * SECOND);
    assert.ok(page.says('In the thread of Returns portal since 10:42') && stands(page).looks.every((look) => look === 'st'), 'nothing there is amber');
  }
});

test('#answer-change, #answer-changed: it can be left as it was, or changed, and the old one stays struck through', () => {
  for (const device of EACH) {
    const page = reach('answer-change', device);
    page.press('Leave it as it was');
    assert.deepEqual(did(page), ['answer']);
    const changed = reach('answer-changed', device);
    assert.equal(last(changed)?.instead, changed.desk.sent[0]?.id);
    const [old] = changed.all().filter(({ look }) => look === 'rep');
    assert.deepEqual(old?.children, ['A · 30 days']);
    assert.ok(changed.says('C · 60 days'));
  }
});

test('a change that is taken back leaves the first answer where it was', () => {
  const page = answered();
  const [first] = page.desk.sent;
  page.press('Change');
  page.press('60 days');
  page.press('Take back');
  assert.deepEqual(did(page), ['answer', 'answer', 'take-back']);
  assert.notEqual(last(page)?.id, first?.id);
});

test('#answer-too-late, #answer-old-wording, #answer-not-needed: an answer that did not count says why, and what can still be done', () => {
  for (const device of EACH) {
    const late = reach('answer-too-late', device);
    assert.ok(late.says('Omar Lind answered first, at 10:41: A, 30 days. Your answer does not count.') && late.says('Your answer does not count'));
    late.press('Write about it');
    assert.equal(late.state.drafts.say, 'About “How long can a customer send things back?”: ');
    assert.ok(reach('answer-old-wording', device).says('The question changed before your answer arrived, so your answer does not count.') && reach('answer-old-wording', device).has('Open the new one'));
    assert.ok(reach('answer-not-needed', device).says('The project withdrew the question before your answer arrived. Your answer does not count.'));
    late.press('news');
    late.give();
    assert.ok(!late.has('news'), 'the line above the talk goes once it was opened');
  }
});

test('#answer-computer-silent, #answer-no-network: an answer waits for a silent computer or for the network, and can be taken back until it is gone', () => {
  for (const device of EACH) {
    const kept = reach('answer-computer-silent', device);
    assert.ok(kept.says('Studio has been silent since 9:15. The answer goes in once Studio is awake.'));
    kept.press('Take back');
    assert.deepEqual(did(kept), ['answer', 'take-back']);
    const here = reach('answer-no-network', device);
    assert.ok(here.says('No network. Your answer stays here and goes out when you open this page with a network.'));
    assert.deepEqual(did(here), []);
    here.press('Take back');
    here.network(true);
    assert.deepEqual([did(here), here.state.open.id], [[], ROW.returns], 'taken back, it never goes out');
    const goes = reach('answer-no-network', device);
    goes.network(true);
    assert.deepEqual(did(goes), ['answer']);
  }
});

test('#answer-unknown: nobody can tell whether it arrived, so it goes out again under the same name and nobody can press anything', () => {
  for (const device of EACH) assert.ok(reach('answer-unknown', device).says('Cannot tell whether it arrived. The computer looks in the thread and sends it again only when it is not there, so nothing can happen twice.'));
  const page = go(open({ who: 'hanna', device: 'phone' }), ROW.returns);
  page.loses(() => page.press('30 days'));
  assert.ok(page.says('Cannot tell whether it arrived. The page keeps sending the same answer, so nothing can happen twice.') && !page.has('undo') && !page.has('change'));
  page.network(false);
  page.network(true);
  const [first, second] = page.desk.sent;
  assert.deepEqual([did(page), second?.id], [['answer', 'answer'], first?.id]);
  page.pass(10 * SECOND);
  assert.ok(page.says('In the thread of Returns portal since 10:42'));
});

test('#answer-bad-signature, #answer-wrong-hour, #answer-older, #answer-older-ahead, #answer-page-fault: what did not get in can be answered again', () => {
  for (const device of EACH) {
    for (const state of ['answer-bad-signature', 'answer-wrong-hour', 'answer-older', 'answer-older-ahead', 'answer-page-fault']) {
      const page = reach(state, device);
      assert.ok(!page.says('has no words'), `${state}: a reason that the page knows is said as itself`);
      page.desk.ask(ASKS.returns());
      page.give();
      page.press('Answer again');
      assert.equal(page.state.open.id, ROW.returns, state);
    }
    const fault = reach('answer-page-fault', device);
    fault.press('Copy for an agent');
    assert.equal(fault.copied, `front-desk bad-call ${fault.desk.answer(ROW.returns).id}`, 'the answer itself has what an agent needs to mend it');
  }
});

test('#answer-nobody-home: whoever waits for a computer that fetches nothing reads why', () => {
  for (const device of EACH) {
    const unread = reach('answer-nobody-home', device);
    assert.ok(unread.says('Nobody has read your answer since 9:36'));
    unread.press('news');
    assert.equal(last(unread)?.do, 'opened');
  }
  const alone = answered((page) => page.desk.says(ROW.returns, { thread: false }));
  assert.ok(alone.says('Arrived 10:42') && !alone.says('In the thread'), 'nobody has a thread there');
  const soon = stands(alone);
  alone.after(5 * 60 * 60 * SECOND);
  assert.deepEqual(stands(alone), soon, 'hours later it is as quiet as before');
});

test('an answer that cannot be undone and that its agent has says the same after hours: nobody has told more of it', () => {
  for (const device of EACH) for (const [state, says] of [['irreversible-given', 'Returns portal has your answer. Nothing has been done yet.'], ['consent-given', 'Carrier rates has your consent. Nothing has gone out yet.']] as const) {
    const page = reach(state, device);
    const soon = stands(page);
    assert.ok(page.says(says), says);
    page.after(5 * 60 * 60 * SECOND);
    assert.deepEqual(stands(page), soon);
  }
});

test('#answer-not-checked, #page-differs: an ordinary answer works without its signature, and the page says why it has none', () => {
  for (const device of EACH) {
    const unchecked = reach('answer-not-checked', device);
    assert.ok(unchecked.says('Not signed') && unchecked.says('From 9:36 Studio could not check whether this page was still the real one.'));
    assert.ok(reach('page-differs', device).says('From 10:38 this page differed from the one Studio knows. Your answer works all the same.'));
  }
});

test('#words-unread, #words-beside: words lie in the thread of the agent as they were written, alone and beside an answer', () => {
  for (const device of EACH) {
    const page = reach('words-unread', device);
    assert.ok(page.says('A month is fine, but not over Christmas.') && page.says('In the thread of Returns portal since 10:42'));
    assert.ok(reach('words-beside', device).says('but show the last day as a date too.'));
  }
});

test('#question-settled, #steps-done, #steps-trouble: what the coordinator closed says with which words, and steps say what the person did', () => {
  for (const device of EACH) {
    assert.ok(reach('question-settled', device).says('Make it 45 days, the warehouse agreed.'));
    const done = reach('steps-done', device);
    assert.deepEqual([last(done)?.do, last(done)?.pick], ['answer', 1]);
    const wrong = reach('steps-trouble', device);
    assert.deepEqual([wrong.says('Goes out without “Done”. The agent reads your words.'), (wrong.press('Send'), last(wrong)?.pick), last(wrong)?.words], [true, null, 'The page says that my account is locked.']);
  }
});

test('whatever the page does not know about an answer is told as that, and never as arrived or done', () => {
  const strange: [string, (page: Page) => void][] = [
    ['a state from tomorrow', (page) => page.desk.is(ROW.returns, 'dreaming')],
    ['arrived, and the project said nothing', (page) => { page.desk.answer(ROW.returns).said = null; }],
    ['no state at all', (page) => { delete (page.desk.answer(ROW.returns) as { state?: string }).state; }],
  ];
  for (const device of EACH) for (const [what, change] of strange) {
    const page = answered(change, device);
    const { question: _question, ...entry } = page.desk.answer(ROW.returns);
    assert.ok(page.says('This page has no words for what became of this answer.'), `${what}: ${JSON.stringify(entry)}\n${page.lines().join('\n')}`);
    assert.ok(!page.says('In the thread'), what);
  }
});

test('a refusal for a reason that is newer than the page says that the answer does not count, and it can be given again', () => {
  for (const device of EACH) for (const code of ['moon', 'constructor', undefined]) {
    const page = answered((one) => one.desk.refuses(ROW.returns, code as string), device);
    assert.ok(page.says('Your answer does not count, and this page has no words for the reason. Front Desk may be newer than this page. Close the page, open it once more, and answer again.'), page.lines().join('\n'));
    assert.ok(!page.says('In the thread'));
    page.press('Copy for an agent');
    assert.equal(page.copied, `front-desk refused ${code} ${page.desk.answer(ROW.returns).id}`, 'the reason stands in no journal, so it stands in what is copied');
    page.desk.ask(ASKS.returns());
    page.give();
    page.press('Answer again');
    assert.equal(page.state.open.id, ROW.returns);
  }
});

test('an answer that does not say it is signed is shown as not signed, also for a reason that the page does not know', () => {
  for (const change of [
    (page: Page) => { const one = page.desk.answer(ROW.returns); one.signed = false; one.not_signed = { why: 'moon', on: null, since: null, at: NOW }; },
    (page: Page) => { delete (page.desk.answer(ROW.returns) as { signed?: boolean }).signed; },
    (page: Page) => { const one = page.desk.answer(ROW.returns); one.signed = false; one.not_signed = null; },
  ]) assert.ok(answered(change).says('Not signed'));
});

test('as long as a computer knows no key of the person, or not this one, no answer is said to work: it waits for the digits', () => {
  for (const why of ['no-keys', 'unknown-key']) {
    const page = answered((one) => { const its = one.desk.answer(ROW.returns); its.signed = false; its.not_signed = { why, on: 'Attic', since: null, at: NOW }; });
    assert.ok(page.says('This waits for the digits of your key') && page.says('Attic does not know this key yet. Type its 20 digits there once.') && !page.says('works all the same') && !page.says('Nobody knows why'), why);
    page.press('Your keys');
    assert.equal(page.state.place, 'keys');
  }
});

test('hours stand by the clock of the device, and another day is named', () => {
  const page = answered((one) => one.desk.says(ROW.returns, { at: clock('23:58', -1) }));
  assert.ok(page.says('yesterday, 23:58'));
});

test('#answer-key-ended, #question-key-ended, #consent-key-ended: an answer whose key ended on its way shows at its question what it was, and its words can be taken over', () => {
  for (const device of EACH) {
    const page = go(reach('answer-key-ended', device), ROW.returns);
    assert.deepEqual(page.lines(), go(reach('question-key-ended', device), ROW.returns).lines());
    assert.ok(page.says('This answer did not go out') && page.says('A · 30 days') && page.says('before the answer reached Returns portal. If you did not write it, look at your other answers too.'));
    assert.equal(page.state.drafts[ROW.returns], undefined, 'nothing goes into the field by itself');
    page.press('Take the words over');
    assert.equal(page.state.drafts[ROW.returns], 'A, but show the last day as a date too.');
    assert.ok(!page.has('take-over') && page.says('This answer did not go out'));
    page.press('60 days');
    page.pass(10 * SECOND);
    assert.deepEqual([did(page), last(page)?.pick], [['answer'], 3]);
    assert.ok(page.says('This did not go out.') && !page.says('The question waits for you again') && !page.says('This answer did not go out'));
    const consent = reach('consent-key-ended', device);
    assert.ok(consent.says('This consent did not go out, and neither did the text') && consent.says('before the consent reached Carrier rates. If you did not give it, look at your other answers too.'));
    assert.ok(!consent.has('take-over'), 'a consent is signed anew');
  }
});

test('a question that ended while it stood open, and waits again with the same words, can be answered there again', () => {
  for (const device of EACH) {
    const page = go(open({ who: 'hanna', device }), ROW.returns);
    const item = structuredClone(page.desk.given.waits.find((one) => one.item === ROW.returns)!);
    page.desk.given.waits = page.desk.given.waits.filter((one) => one.item !== ROW.returns);
    page.give();
    assert.ok(!page.has('pick'));
    page.desk.ask(item);
    page.give();
    page.pass(SECOND);
    page.press('30 days');
    assert.deepEqual(did(page), ['answer']);
  }
});

test('#answer-computer-blind, #answer-no-thread, #answer-own-window, #area-no-thread: why nobody has read it, and only where somebody has to act a way to say so', () => {
  const told: [string, string, string | null][] = [
    ['answer-computer-blind', 'Studio cannot look into its threads since 9:40. Somebody has to see why, and then the answer goes in.', 'Tell the coordinator'],
    ['answer-no-thread', 'The thread that asked is closed, and Returns portal has no other for it.', 'Tell the coordinator'],
    ['answer-own-window', 'The thread waits for an answer in its own window, on Studio. Yours goes in after that.', null],
    ['area-no-thread', 'The thread that asked is closed, and Intake has no other for it.', 'Copy for an agent'],
  ];
  for (const device of EACH) for (const [state, says, way] of told) {
    const page = reach(state, device);
    assert.ok(page.says(`Nobody has read your answer yet. ${says}`), state);
    assert.deepEqual(['Tell the coordinator', 'Copy for an agent'].filter((one) => page.has(one)), way === null ? [] : [way], state);
    page.press('Take back');
    assert.equal(last(page)?.do, 'take-back');
  }
  const blind = answered((page) => { const one = page.desk.answer(ROW.returns); one.state = 'begun'; one.said = null; one.held = { why: 'blind', on: null, since: clock('9:40') }; });
  assert.ok(blind.says('The computer of Returns portal cannot look into its threads since 9:40.'), 'without a name of its own');
});

test('#words-anew: after words the question comes back in another wording, and the answer leads there', () => {
  for (const device of EACH) {
    const page = reach('words-anew', device);
    assert.ok(page.says('The question was rewritten after your words.'));
    page.press('Open it');
    assert.equal(page.state.open.id, ROW.returns);
    assert.ok(page.says('Pay back the delivery too?'));
  }
});
