import assert from 'node:assert/strict';
import test from 'node:test';
import { inside, type Device, type Page } from '../../../sim/page.ts';
import { ASKS, ROW } from '../../../sim/worlds/hanna-asks.ts';
import { go, open } from '../../../sim/worlds/hanna-page.ts';
import { reach, STATES } from '../../../sim/worlds/hanna-states.ts';

const EACH: Device[] = ['phone', 'computer'];
const TEN_SECONDS = 10_000;
const did = (page: Page) => page.desk.sent.map(({ do: what }) => what);
const last = (page: Page) => page.desk.sent.at(-1);
const golden = (page: Page, words: string) => page.button(words).look.split(' ').includes('go');

test('#question-long: a long question says how many screens are left, and keeps its answers in a drawer until they are asked for', () => {
  const page = reach('question-long');
  assert.ok(page.says('3 more screens') && page.has('sheet'));
  page.press('read-on');
  assert.ok(!page.says('more screen') && !page.has('read-on'), 'at the end the button is gone');
  assert.deepEqual(did(page), []);
});

test('#question-long-answers: the drawer opens over the text and closes again, and an answer in it is one', () => {
  const page = reach('question-long-answers');
  assert.equal(page.state.sheet, true);
  page.press('sheet');
  assert.equal(page.state.sheet, false);
  page.press('sheet');
  page.press('A flat price for a month');
  page.finger();
  assert.deepEqual([last(page)?.item, last(page)?.pick], [ROW.contract, 3]);
  assert.ok(reach('question-long-answers', 'computer').has('A price for each parcel'), 'beside the text there is room for all');
});

test('#consent, #consent-files, #consent: the text stands letter for letter, with what goes out and what is only to look at', () => {
  const { agree } = ASKS.mail().shown;
  for (const device of EACH) {
    const page = reach('consent', device);
    const letters = page.all().filter(({ act }) => act === 'remark').map((one) => page.drawn() && one.children.flatMap(function text(child): string[] { return typeof child === 'string' ? [child] : child.children.flatMap(text); }).join(''));
    assert.deepEqual(letters, agree?.text.split('\n\n'));
    for (const says of ['To: Alder Parcel, Brook Express, Tern Post', 'By mail, from your address', 'Goes out with the text', 'Only for you to look at', 'Without an answer: Nothing goes out.']) assert.ok(page.says(says), says);
    assert.ok(page.says('Your consent covers the recipients, the way, the text, Volumes 2026.xlsx and Depots.pdf, exactly as they are.'));
    assert.deepEqual(reach('consent-files', device).lines(), page.lines());
    assert.deepEqual(reach('consent', device).lines(), page.lines());
  }
});

test('#consent, #consent-short: reading comes before signing: until the end was on the screen the gold button reads on, and the other one works all the same', () => {
  for (const device of EACH) {
    const page = reach('consent', device);
    assert.ok(page.has('read-on') && !golden(page, 'sign'));
    page.press('read-on');
    assert.ok(!page.has('read-on') && golden(page, 'sign'));
    page.event({ what: 'press', act: 'sign' });
    page.after(600);
    page.event({ what: 'press', act: 'sign' });
    assert.equal(page.state.finger.why, 'consent');
    const early = reach('consent', device);
    early.press('sign');
    early.finger();
    assert.equal(last(early)?.pick, 1);
    const short = reach('consent-short', device);
    assert.ok(!short.has('read-on') && golden(short, 'sign'), 'a text whose end is there at once');
  }
});

test('for half a second after the end was reached no touch signs, because the buttons have moved', () => {
  const page = reach('consent');
  page.press('read-on');
  page.event({ what: 'press', act: 'sign' });
  assert.equal(page.state.finger, null);
});

test('#consent-signing, #consent-given: only the finger signs; without it nothing goes out', () => {
  for (const device of EACH) {
    const page = reach('consent-signing', device);
    assert.deepEqual([page.state.finger.why, did(page), page.buttons()], ['consent', [], []]);
    page.finger(false);
    assert.deepEqual([did(page), page.state.open.id], [[], ROW.mail]);
    page.press('sign');
    page.finger();
    assert.deepEqual([last(page)?.do, last(page)?.pick, last(page)?.print], ['answer', 1, 'print of 122']);
    const given = reach('consent-given', device);
    assert.ok(given.says('Consent, signed') && given.says('Carrier rates has your consent. Nothing has gone out yet.'));
  }
});

test('whatever is no plain yes gives no finger', () => {
  for (const given of [undefined, null, 1, 'yes', {}]) {
    const page = reach('consent-signing');
    page.event({ what: 'finger', given });
    assert.deepEqual([did(page), page.state.finger], [[], null], String(given));
  }
});

test('a finger that comes twice, or that nobody asked for, signs nothing more', () => {
  const page = reach('consent-signing');
  page.finger();
  page.finger();
  page.event({ what: 'finger', given: true });
  assert.deepEqual(did(page), ['answer']);
});

test('no key signs, and no letter answers what cannot be undone without the finger', () => {
  const page = reach('consent', 'computer');
  for (const key of ['a', 'Enter', ' ', 'Enter']) page.key(key);
  assert.deepEqual([did(page), page.state.finger], [[], null]);
  const money = reach('irreversible', 'computer');
  money.key('a');
  money.key('Enter');
  assert.deepEqual([did(money), money.state.finger.why], [[], 'final']);
});

test('#consent-remark: who writes about a paragraph cannot sign meanwhile, and the remark goes with its paragraph', () => {
  for (const device of EACH) {
    const page = reach('consent-remark', device);
    assert.ok(!page.has('sign') && page.has('Do not send it'));
    assert.ok(page.says('Words alone decide nothing here. The agent reads them, and asks you again.'));
    page.press('Send');
    if (page.state.finger) page.finger();
    assert.deepEqual([last(page)?.pick, last(page)?.words, last(page)?.about], [null, 'Give them one week more.', 2]);
    const back = reach('consent-remark', device);
    back.write(ROW.mail, '');
    back.press('remark');
    back.event({ what: 'press', act: 'remark', value: 0 });
    assert.ok(back.has('sign'), 'without words and without a paragraph the button is back');
  }
});

test('#consent-again: a text that comes back is compared with what the person saw, and each difference is marked', () => {
  for (const device of EACH) {
    const page = reach('consent-again', device);
    assert.ok(page.says('This page has compared the text, the recipients, the way and the files with what you saw at 10:21. What differs is marked.'));
    const marked = page.all().filter(({ look: one }) => one.split(' ').includes('differs') || one === 'rep').length;
    assert.ok(marked >= 3);
    assert.ok(page.says('Another file than the one you saw') && page.says('15 January') && page.says('22 January'));
    assert.ok(page.has('read-on'), 'it has to be read anew');
    page.press('sign');
    page.finger();
    assert.equal(last(page)?.print, 'print of 122+');
  }
});

test('a difference that only a look at every letter finds is marked too, and the same text is never said to differ', () => {
  const change: [string, (page: Page) => void, boolean][] = [
    ['one letter', (page) => page.desk.changes(ROW.mail, ({ agree }) => { agree!.text = agree!.text.replace('leave its row empty.', 'leave its row empty'); }), true],
    ['the way', (page) => page.desk.changes(ROW.mail, ({ agree }) => { agree!.place = 'By mail, from another address'; }), true],
    ['a file only to look at goes out', (page) => page.desk.changes(ROW.mail, ({ files }) => { files[2]!.goes_out = true; }), true],
    ['nothing of it', (page) => page.desk.changes(ROW.mail, () => {}), false],
  ];
  for (const [what, make, differs] of change) {
    const page = go(open({ who: 'hanna', device: 'phone' }), ROW.mail);
    page.press('close');
    make(page);
    page.give();
    go(page, ROW.mail);
    assert.equal(page.all().some(({ look: one }) => one.split(' ').includes('differs') || one === 'rep') || page.says('Another file than'), differs, what);
  }
});

test('of two files with one name the one that is gone is said, and so is what signing did before', () => {
  for (const device of EACH) {
    const page = open({ who: 'hanna', device });
    page.desk.changes(ROW.mail, (shown) => { shown.files.push({ ...shown.files[0]!, sha256: '7'.repeat(64) }); shown.does = 'Write to three carriers.'; });
    page.give();
    go(page, ROW.mail);
    assert.ok(page.says('Write to three carriers') && page.all().every(({ look: one }) => one !== 'rep'));
    go(page, ROW.returns);
    page.desk.changes(ROW.mail, (shown) => { shown.files.pop(); shown.does = 'Write to thirty carriers.'; });
    page.give();
    go(page, ROW.mail);
    const [old] = page.all().filter(({ look: one, children }) => one === 'rep' && JSON.stringify(children).includes('three carriers'));
    assert.ok(old && page.says('Write to thirty carriers'), page.lines().join('\n'));
    assert.equal(page.all().filter(({ look: one, children }) => one === 'rep' && children[0] === 'Volumes 2026.xlsx').length, 1);
  }
});

test('#consent-refused: "Do not send it" asks for the finger too, and the project drops the text', () => {
  for (const device of EACH) {
    const page = reach('consent', device);
    page.press('Do not send it');
    assert.equal(page.state.finger.why, 'refuse');
    page.finger();
    assert.equal(last(page)?.pick, 2);
    assert.ok(reach('consent-refused', device).says('Carrier rates drops the text. Nothing goes out.'));
  }
});

test('#consent-change: a consent can be answered anew until it begins; it can be refused or left, not signed once more', () => {
  for (const device of EACH) {
    const page = reach('consent-change', device);
    assert.ok(!page.has('sign') && page.has('Leave it as it was'));
    page.press('Do not send it');
    page.finger();
    assert.deepEqual([last(page)?.pick, last(page)?.instead], [2, page.desk.sent[0]?.id]);
  }
});

test('#consent-taken-back, #irreversible-taken-back: to stop needs no finger and no network session', () => {
  for (const device of EACH) for (const [given, after, says] of [
    ['consent-given', 'consent-taken-back', 'Nothing went out. Carrier rates hears that you took it back.'], ['irreversible-given', 'irreversible-taken-back', 'Nothing was done. Returns portal hears that you took it back.'],
  ] as const) {
    const page = reach(given, device);
    page.after(3 * 3_600_000);
    page.press('stop');
    assert.deepEqual([page.state.finger, last(page)?.do], [null, 'take-back']);
    assert.ok(page.says(says) && !page.has('stop') && !page.has('change'), after);
    assert.ok(reach(after, device).says(says));
  }
});

test('#consent-going, #consent-unknown, #irreversible-going, #irreversible-done, #irreversible-unknown: what has begun cannot be changed or stopped, and the page says only what somebody told it', () => {
  const said: [string, string][] = [
    ['consent-too-late', 'Too late to take it back: Carrier rates says it went out at 10:36.'], ['consent-going', 'Begun at 10:33. No word since. It can no longer be stopped here.'],
    ['consent-went', 'Carrier rates says it went out at 10:36.'], ['consent-unknown', 'Nobody knows whether it went out.'],
    ['irreversible-going', 'Begun at 10:33. No word since. It can no longer be stopped here.'], ['irreversible-done', 'Returns portal says it was done at 10:36.'],
    ['irreversible-unknown', 'Nobody knows whether it was done.'],
  ];
  for (const device of EACH) for (const [state, says] of said) {
    const page = reach(state, device);
    assert.ok(page.says(says), `#${state}`);
    assert.ok(!page.has('stop') && !page.has('change') && !page.has('undo'), `#${state}`);
  }
});

test('#consent-went-back, #consent-refused-went-back: nobody signs anything under a number from before Front Desk went back', () => {
  for (const device of EACH) {
    const closed = reach('consent-went-back', device);
    assert.ok(closed.says('Front Desk went back to a copy, and nobody knows whether this was already done. Have it asked anew.') && !closed.has('sign') && !closed.has('Do not send it'), closed.lines().join('\n'));
    closed.press('Close');
    assert.ok(!closed.state.given.waits.some(({ item }: { item: string }) => item === ROW.mail));
    const refused = reach('consent-refused-went-back', device);
    assert.ok(refused.says('Your answer does not count') && refused.says('Nothing was done with your answer. Have it asked anew.') && !refused.has('Answer again'), refused.lines().join('\n'));
  }
});

test('#consent-went, #consent-too-late: what was signed can be read again as it went out', () => {
  for (const device of EACH) for (const state of ['consent-went', 'consent-too-late']) {
    const page = reach(state, device);
    page.press('See what you signed');
    for (const says of ['Alder Parcel, Brook Express, Tern Post', 'Please send your price per parcel by 15 January, for each depot separately.', 'Volumes 2026.xlsx', 'Depots.pdf']) assert.ok(page.says(says), says);
    assert.ok(!page.says('Mail of last year.png'), 'what was only to look at did not go out');
    page.key('Escape');
    assert.equal(page.state.viewer, null);
  }
});

test('#irreversible, #irreversible-finger, #irreversible-given: it says that it cannot be undone and why, and each answer asks for the finger', () => {
  for (const device of EACH) {
    const page = reach('irreversible', device);
    assert.ok(page.says('This cannot be undone. Money that was paid back stays with the customer.'));
    const asked = reach('irreversible-finger', device);
    assert.ok(asked.says('This answer needs you, because it cannot be undone.'));
    asked.finger(false);
    assert.deepEqual(did(asked), []);
    page.press('Always');
    page.finger();
    assert.deepEqual([did(page), last(page)?.pick], [['answer'], 2]);
    assert.ok(reach('irreversible-given', device).says('Returns portal has your answer. Nothing has been done yet.'));
  }
});

test('#irreversible-words, #irreversible-only-words: words choose nothing there, not even with a letter in front, and the page says so', () => {
  const ALONE = 'Words alone decide nothing here. The agent reads them, and asks you again.';
  for (const device of EACH) {
    for (const words of ['Only for a whole order, if the lawyer agrees.', 'A, but only for this week.']) {
      const page = reach('irreversible-only-words', device);
      page.answer(words);
      assert.ok(page.says(ALONE), words);
      page.key('Enter', { field: ROW.money });
      assert.deepEqual([last(page)?.pick, last(page)?.words], [null, words]);
    }
    /** From the touch until the finger it says what goes out, and after Cancel what it said before. */
    const page = reach('irreversible-words', device);
    const HELD = ['Goes out as A, with your words.', 'Words hold this up. Nothing is done until the agent has read them, and it may ask you again.'];
    assert.deepEqual([...HELD, ALONE].map((one) => page.everything().includes(one)), [true, true, false]);
    page.finger(false);
    assert.deepEqual([...HELD, ALONE].map((one) => page.says(one)), [false, false, true]);
  }
});

test('an answer in what cannot be undone that was touched, with words beside it, needs the finger, and the words hold it up', () => {
  for (const device of EACH) {
    const page = reach('irreversible', device);
    page.answer('but only for this week.');
    page.press('Only for a whole order');
    assert.deepEqual([did(page), page.state.finger.why], [[], 'final']);
    page.finger();
    assert.deepEqual([last(page)?.pick, last(page)?.words], [1, 'but only for this week.']);
    page.pass(TEN_SECONDS);
    assert.ok(page.says('Arrived. Nothing is done until the agent has read your words.') && page.has('stop'));
  }
});

test('a question that does not say it can be undone is one that cannot', () => {
  for (const permanent of [undefined, null, 0, 'no', 'false']) {
    const page = go(open({ who: 'hanna', device: 'computer' }, (given) => { const item = ASKS.returns(); item.shown.permanent = permanent as never; given.waits = [item]; }), ROW.returns);
    assert.ok(page.says('This cannot be undone.'), String(permanent));
    page.press('30 days');
    assert.deepEqual([did(page), page.state.finger.why], [[], 'final'], String(permanent));
  }
});

test('#irreversible-unread, #irreversible-no-lead: it says what holds it up, and it can still be stopped', () => {
  for (const device of EACH) for (const [state, says] of [['irreversible-unread', 'Arrived. Nothing is done until the agent has read your words.'], ['irreversible-no-lead', 'Nobody has read your answer yet. The thread that asked is closed, and Returns portal has no other for it.']] as const) {
    const page = reach(state, device);
    assert.ok(page.says(says) && (page.has('stop') || page.has('undo')), state);
  }
});

test('#irreversible-changed: both answers stand there with their hours', () => {
  for (const device of EACH) {
    const page = reach('irreversible-changed', device);
    const lines = page.lines().join('\n');
    assert.match(lines, /First, 10:12.*Only for a whole order.*Now, 10:31.*Always/);
    assert.deepEqual(did(page), ['answer', 'answer']);
  }
});

test('#irreversible-not-checked, #consent-not-checked, #irreversible-page-differed, #page-differs-question: on a page that nobody can vouch for it waits, and says for what', () => {
  for (const device of EACH) {
    for (const state of ['irreversible-not-checked', 'consent-not-checked']) {
      const page = reach(state, device);
      assert.ok(page.says('This waits, but not for a signature') && page.says('Nobody can tell what this page showed you. So it waits until that computer has checked the page.'), state);
      assert.ok(!page.says('Consent, signed'), 'nothing says that it is signed');
    }
    assert.ok(reach('irreversible-page-differed', device).says('This answer does not count. From 7:50 this page differed from the one Studio knows. Nobody can tell what this page showed you. The question waits for you again.'));
    assert.ok(reach('page-differs-question', device).says('Your answer waits until that is clear. The agent may have to ask you again.'), 'said before the answer, not after it');
  }
});

test('#answer-new-key, #consent-new-key: a key that the project does not know yet is said beside the answer, and leads to the keys', () => {
  for (const device of EACH) for (const state of ['answer-new-key', 'consent-new-key']) {
    const page = reach(state, device);
    assert.ok(page.says('This waits for the digits of your key') && page.says('Studio does not know this key yet. Type its 20 digits there once.'), state);
    page.press('Your keys');
    assert.equal(page.state.place, 'keys');
  }
});

test('no answer that cannot be undone says it was done, went out or can be stopped when nobody said so', () => {
  const strange: [string, (page: Page) => void, string?][] = [
    ['a state from tomorrow', (page) => page.desk.is(ROW.money, 'dreaming')], ['arrived, and nothing said', (page) => { page.desk.answer(ROW.money).said = null; }],
    ['a reason from tomorrow', (page) => page.desk.refuses(ROW.money, 'moon'), 'Your answer does not count, and this page has no words for the reason.'],
  ];
  for (const [what, change, says = 'This page has no words for what became of this answer.'] of strange) {
    const page = STATES['irreversible-given']!.reach({ who: 'hanna', device: 'phone' });
    change(page);
    page.pass(TEN_SECONDS);
    assert.ok(page.says(says), what);
    assert.ok(!page.says('was done') && !page.says('Nothing has been done') && !page.has('stop'), what);
  }
});

test('#consent-long: a long text is drawn with its headings, its table and its code, and every word of it can be read and pointed at', () => {
  const { agree } = ASKS.terms().shown;
  for (const device of EACH) {
    const page = reach('consent-long', device);
    const pieces = page.buttons().filter(({ act }) => act === 'remark');
    assert.equal(pieces.length, 11);
    const drawn = inside(page.drawn()).filter(({ tag }) => ['h2', 'h3', 'table', 'ol', 'ul', 'pre'].includes(tag)).map(({ tag }) => tag);
    for (const tag of ['h2', 'h3', 'table', 'ol', 'ul', 'pre']) assert.ok(drawn.includes(tag), tag);
    const words = (text: string): string[] => text.match(/[\p{L}\d]+/gu) ?? [];
    const read = pieces.flatMap((one) => inside(one).flatMap(({ children }) => words(children.filter((child) => typeof child === 'string').join(' '))));
    /** The number of an item is drawn by the list itself. */
    read.push(...inside(page.drawn()).flatMap(({ number }) => number === undefined ? [] : [`${number}`]));
    for (const word of words(agree!.text)) assert.ok(read.some((one) => one === word), word);
    assert.ok(!page.all().some(({ href }) => href?.includes('consumer-office')), 'a link in it leads nowhere');
    page.press(pieces[3]?.children.length ? 'Parcel' : '');
    assert.ok(page.says('About the paragraph “Parcel You pay When the…”'), page.lines().join('\n'));
  }
});

test('#consent-refusing, #irreversible-too-late, #area-took-consent: refusing asks for the finger, and what is gone cannot be stopped', () => {
  for (const device of EACH) {
    const page = reach('consent-refusing', device);
    assert.ok(page.says('You refuse this text. Nothing goes out.') || page.everything().some((line) => line.includes('You refuse this text. Nothing goes out.')));
    assert.deepEqual(did(page), []);
    page.finger();
    assert.deepEqual([did(page), last(page)?.pick], [['answer'], 2]);
    const late = reach('irreversible-too-late', device);
    assert.ok(late.says('Too late to take it back: Returns portal says it was done at 10:36.') && !late.has('stop'));
    const took = reach('area-took-consent', device);
    assert.ok(took.says('Halden began at 10:33. No word since. It can no longer be stopped here.') && !took.has('stop'));
  }
});
