import assert from 'node:assert/strict';
import test from 'node:test';
import { inside, linesOf, type Device, type Drawn } from '../../../sim/page.ts';
import { ASKS, clock, NOW, ROW } from '../../../sim/worlds/hanna-asks.ts';
import { open } from '../../../sim/worlds/hanna-page.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';

const EACH: Device[] = ['phone', 'computer'];
const MINUTE = 60_000;
const sent = (page: ReturnType<typeof reach>) => page.desk.sent.map(({ do: what }) => what);
/** What stands under the field while its words name Halden. */
const NAMES_HALDEN = 'The coordinator does not work for Halden. What you want to say to Halden belongs under one of its questions.';

test('#home: the card says how many wait and which is first, and opens it; the coordinator stands under it', () => {
  const page = reach('home');
  assert.deepEqual(page.lines().slice(0, 5), ['Coordinator', 'More', '6 questions wait', 'How long can a customer send things back?', 'Returns portal · 10:12']);
  assert.equal(page.title(), '(6) Front Desk');
  page.press('open');
  assert.equal(page.state.open.id, ROW.returns);
  assert.ok(!page.has('More'), 'what lies under the question cannot be reached');
  page.key('Escape');
  assert.equal(page.lines()[0], 'Coordinator');
});

test('#home: on a computer the first question stands open beside the talk, and no card says it twice', () => {
  const page = reach('home', 'computer');
  assert.equal(page.state.open.id, ROW.returns);
  assert.ok(page.has('A 30 days A later return goes to a person.Advised: Nine of ten come within 21 days.') && !page.says('6 questions wait'));
});

test('#home: somebody without a coordinator has their answers in that place, and no field', () => {
  for (const device of EACH) {
    const page = reach('home', device, 'omar');
    assert.equal(page.lines()[0], 'Your answers');
    assert.equal(page.all().some(({ field }) => field === 'say'), false);
  }
});

test('#home-empty: nothing waits, and it says so only because everybody answered', () => {
  for (const device of EACH) {
    const page = reach('home-empty', device);
    assert.ok(page.says('Nothing waits for you.'));
    assert.equal(page.title(), 'Front Desk');
  }
});

test('nobody reads that nothing waits while somebody has not answered, or something came that cannot be shown', () => {
  const [ALL, CANNOT] = [/Nothing waits|No questions yet/, 'This page cannot tell whether something waits.'];
  const silent: [string, NonNullable<Parameters<typeof open>[1]>][] = [
    ['the list itself', (given) => { Object.assign(given, { waits: null }); }],
    ['a question of a kind from tomorrow', (given) => { given.waits.push({ ...ASKS.returns(), kind: 'riddle' }); }],
    ['a question that lacks its answers', (given) => { given.waits.push({ ...ASKS.returns(), shown: { text: 'What now?' } as never }); }],
    ['no question at all', (given) => { given.waits.push(null as never); }],
  ];
  for (const device of EACH) for (const [what, change] of silent) for (const first of [false, true]) {
    const page = open({ who: 'hanna', device }, (given) => { given.waits = []; given.first = first; if (first) given.log = []; change(given); });
    assert.doesNotMatch(page.lines().join('\n'), ALL, `${what} on a ${device}`);
    if (page.has('list')) page.press('list');
    assert.doesNotMatch(page.lines().join('\n'), ALL, `${what} in the list on a ${device}`);
    if (!what.includes('question')) assert.ok(page.says(CANNOT), `${what} on a ${device}`);
  }
  for (const away of ['silence', 'network'] as const) {
    const page = reach('home-empty');
    if (away === 'silence') page.silence(); else page.network(false);
    assert.ok(!ALL.test(page.lines().join('\n')) && page.says(CANNOT), away);
  }
});

test('#home-first: before the first question it says what will come here, to whoever runs the page and to a member', () => {
  for (const [who, says] of [['hanna', 'When an agent cannot decide something'], ['omar', 'When Returns portal needs a decision']] as const) {
    for (const device of EACH) assert.ok(reach('home-first', device, who).says(says), who);
  }
});

test('#home-went-back: that Front Desk went back to a copy stands above the talk until somebody opens it', () => {
  for (const device of EACH) {
    const page = reach('home-went-back', device);
    assert.ok(page.says('This page went back to yesterday, 0:03.') && page.says('See whether your last answers stand as you gave them.'), page.lines().join('\n'));
    page.press('news');
    assert.deepEqual([page.state.place, page.says('This page went back to')], ['answers', false]);
  }
});

test('#home-loading: before anything came it claims nothing, and what is written stays until it can go', () => {
  for (const device of EACH) {
    const page = reach('home-loading', device);
    assert.doesNotMatch(page.lines().join('\n'), /wait|No questions/);
    page.write('say', 'Is Halden ready?');
    page.key('Enter', { field: 'say' });
    assert.deepEqual(sent(page), []);
    page.give();
    assert.ok(page.says(NAMES_HALDEN) && page.has('Send to the coordinator'), 'the area is known now, so it says that the coordinator does not work for it');
  }
});

test('#home-full: on the worst day the card is as short as ever, and the list holds them all in the order of the desk', () => {
  const page = reach('home-full');
  assert.equal(page.lines()[2], '37 questions wait');
  page.press('open');
  page.press('list');
  assert.equal(page.buttons().filter(({ act }) => act === 'open').length, 37);
});

test('#talk-arrived: words to the coordinator go out with Enter, say when they arrived, and that somebody works on them', () => {
  for (const device of EACH) {
    const page = reach('talk-arrived', device);
    assert.ok(page.says('Arrived 10:42') && page.says('The coordinator is working on it'));
    page.write('say', 'And the invoice?');
    page.key('Enter', { field: 'say', shift: true });
    assert.deepEqual(sent(page), ['say'], 'a new line is no sending');
    page.key('Enter', { field: 'say' });
    assert.deepEqual(page.desk.sent.map(({ text }) => text), ['The label can wait until Monday.', 'And the invoice?']);
    page.desk.delivered(page.desk.lastWords().id, 'got');
    page.desk.tells('It was paid on Monday.');
    page.give();
    assert.ok(page.says('It was paid on Monday.') && !page.says('Arrived 10:42'), 'an answer says enough');
  }
});

test('#talk-marks: what the coordinator writes has its headings, lists, tables and code, and nothing in it can be pressed; what she wrote herself stands as typed', () => {
  for (const device of EACH) {
    const page = reach('talk-marks', device);
    const before = reach('home', device);
    const message = page.all().findLast(({ look }) => look.split(' ').includes('msg'))!;
    assert.deepEqual((message.children as Drawn[]).map(({ tag }) => tag), ['h3', 'p', 'ul', 'div', 'pre']);
    assert.ok(linesOf(message).includes('The form is finished, as in the plan (https://plan.example/returns). Two things wait for you:'), linesOf(message).join('\n'));
    assert.ok(JSON.stringify(message).includes('.\\nTwo things'), 'a single break stays one');
    assert.deepEqual([page.buttons().length, inside(message).some(({ act, href, src }) => act ?? href ?? src)], [before.buttons().length, false]);
    page.write('say', '**All** of it\n- today');
    page.press('Send');
    assert.ok(page.all().findLast(({ look }) => look === 'me')!.children.includes('**All** of it\n- today'));
  }
});

test('a message that has not changed is read once, however often the page is drawn', () => {
  const page = reach('talk-marks');
  const pieces = () => { const { children } = page.all().findLast(({ look }) => look.split(' ').includes('msg'))!; return children; };
  const was = pieces();
  page.after(5000);
  page.desk.tells('One more.');
  page.give();
  const now = page.all().filter(({ look }) => look.split(' ').includes('msg')).at(-2)!.children;
  assert.ok(was.length === 5 && was.every((one, n) => one === now[n]), 'the same elements');
});

test('#talk-computer-silent #talk-no-thread: after a minute the page says what the words wait for, and nothing there sends them once more', () => {
  const waits = { 'talk-computer-silent': 'Studio has been silent since 9:15. It goes in once Studio is awake.', 'talk-no-thread': 'The coordinator has no open thread. It goes in once one is open.' };
  for (const [state, why] of Object.entries(waits)) {
    const page = reach(state);
    assert.ok(page.says(`Nobody has read it yet. ${why}`), page.lines().join('\n'));
    assert.deepEqual([sent(page), page.buttons().filter(({ value }) => value === page.desk.lastWords().id)], [['say'], []]);
    page.desk.delivered(page.desk.lastWords().id, 'got');
    page.give();
    assert.ok(page.says('Arrived 10:42') && !page.says('Nobody has read it yet.'));
  }
  const page = reach('talk-no-thread');
  page.desk.delivered(page.desk.lastWords().id, 'waits');
  page.give();
  assert.ok(page.says('Nobody has read it yet. It goes in by itself.'));
});

test('#talk-cannot-read: a talk that the desk cannot read has no field, keeps what was begun there, and sends whoever wants to say something to an agent', () => {
  const page = open({ who: 'hanna', device: 'phone' });
  page.write('say', 'The label can');
  page.desk.given.noTalk = 'Attic';
  page.give();
  assert.ok(page.says('The talk with the coordinator cannot be read, and no alarm either. Somebody has to look on Attic. Questions and your answers work as always.'), page.lines().join('\n'));
  assert.ok(!page.all().some(({ field }) => field === 'say'));
  page.press('Copy for an agent');
  assert.equal(page.copied, 'front-desk status');
  page.desk.given.noTalk = null;
  page.give();
  assert.equal(page.state.drafts.say, 'The label can');
  /** Under an answer, too, nothing leads to a talk that is not there. */
  const closed = reach('answer-no-thread');
  const leads = () => closed.buttons().map(({ act }) => act).filter((act) => act === 'fill-about' || act === 'copy-for-agent');
  assert.deepEqual(leads(), ['fill-about']);
  closed.desk.given.noTalk = 'Attic';
  closed.give();
  assert.deepEqual(leads(), ['copy-for-agent', 'copy-for-agent']);
  closed.pressNow(closed.buttons().find(({ act }) => act === 'copy-for-agent')!);
  assert.equal(closed.copied, `front-desk show ${ROW.returns}`);
  for (const device of EACH) assert.ok(reach('talk-cannot-read', device).says('Somebody has to look on Attic.'));
});

test('what somebody typed in the thread of the coordinator stands as theirs, with where it was typed, and nothing under it says that it arrived', () => {
  const page = open({ who: 'hanna', device: 'phone' });
  page.desk.given.log.push({ kind: 'typed', id: 'message-1', at: NOW, text: 'And the invoice?', files: [{ name: 'Invoice.pdf' }] });
  page.give();
  assert.ok(page.says('You typed this in T3') && page.says('And the invoice?') && page.says('Invoice.pdf'));
  assert.ok(!page.says('Arrived') && !page.says('unknown'));
});

test('two hours after the finger the page asks who is there before words go out, and keeps them when nobody says', () => {
  const page = open({ who: 'hanna', device: 'phone' }, () => {}, { at: clock('8:00') });
  page.pass(121 * MINUTE);
  page.write('say', 'The label can wait.');
  page.press('Send');
  assert.equal(page.state.finger.why, 'present');
  page.finger(false);
  assert.deepEqual([sent(page), page.state.drafts.say], [[], 'The label can wait.']);
  page.press('Send');
  page.finger();
  assert.deepEqual([sent(page), page.state.drafts.say], [['say'], undefined]);
});

test('#no-network: it says of what hour it knows, and words wait here, once, until there is a network', () => {
  for (const device of EACH) {
    const page = reach('no-network', device);
    assert.ok(page.says('No network. You see the state of 10:38.') && page.says('It goes out when you open this page with a network.'));
    assert.deepEqual(sent(page), []);
    page.network(true);
    page.network(false);
    page.network(true);
    assert.deepEqual(sent(page), ['say']);
    assert.ok(!page.says('No network'));
  }
  const back = reach('no-network');
  back.press('Take back');
  back.network(true);
  assert.deepEqual([sent(back), back.state.drafts.say], [[], 'The label can wait until Monday.']);
});

test('words of which nobody knows whether they arrived go out again under the same name', () => {
  const page = reach('home');
  page.write('say', 'The label can wait.');
  page.loses(() => page.press('Send'));
  const [first] = page.desk.sent;
  assert.ok(page.says('Cannot tell whether it arrived.'));
  page.network(false);
  page.network(true);
  assert.deepEqual(page.desk.sent.map(({ id }) => id), [first?.id, first?.id]);
});

test('#page-silent: it says since when Front Desk is silent, takes no answer, and goes on by itself when it speaks', () => {
  for (const device of EACH) {
    const page = reach('page-silent', device);
    assert.ok(page.says('Front Desk has not answered since 10:38. The computer it runs on may be asleep.'));
    if (device === 'phone') page.press('open');
    page.after(MINUTE);
    assert.equal(page.buttons().find(({ act }) => act === 'pick')?.off, true);
    page.speaks();
    assert.ok(!page.says('has not answered') && page.buttons().find(({ act }) => act === 'pick')?.off !== true);
  }
});

test('#area-words: words to the coordinator that name another area go out only once the person has read that it does not work for it', () => {
  for (const device of EACH) {
    const page = reach('area-words', device);
    assert.ok(page.says(NAMES_HALDEN) && !page.has('send'));
    page.key('Enter', { field: 'say' });
    assert.deepEqual(sent(page), []);
    page.press('Send to the coordinator');
    assert.deepEqual(page.desk.sent.map(({ do: what, text }) => [what, text]), [['say', 'Does Returns portal have to wait for Halden?']]);
    assert.ok(!page.says(NAMES_HALDEN));
  }
});

test('#second-key: it is offered once, after the first answer, and the present key vouches for the new one', () => {
  for (const device of EACH) {
    const page = reach('second-key', device);
    page.press('second-key');
    page.finger();
    assert.equal(page.wanted.at(-1).want, 'new-key');
    page.event({ what: 'key-made', key: 'a new key' });
    page.finger();
    assert.deepEqual([page.desk.sent.at(-1)?.do, page.says('You have one key.')], ['vouch', false]);
    const no = reach('second-key', device);
    no.press('no-second-key');
    no.give();
    assert.ok(!no.says('You have one key.'));
  }
});

test('#page-differs: a page that nobody can vouch for says so above the talk, with the hour and the computer', () => {
  for (const device of EACH) {
    assert.ok(reach('page-differs', device).says('Since 10:38 this page differs from the one Studio knows.'));
    assert.ok(!reach('page-differs', device, 'omar').says('Studio'), 'only whoever runs the page hears the name of a computer');
  }
});

test('a kind of news or an entry that the page does not know is told as one', () => {
  const page = open({ who: 'hanna', device: 'phone' }, (given) => { given.news.push({ id: 'n', code: 'from-tomorrow' }); given.log.push({ kind: 'riddle', id: 'r', at: NOW } as never); });
  assert.ok(page.says('Something new that this page has no words for') && page.says('Something stands here that this page has no words for.'));
});
