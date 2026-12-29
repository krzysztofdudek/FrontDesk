import assert from 'node:assert/strict';
import test from 'node:test';
import { linesOf, type Device, type Drawn, type Page } from '../../../sim/page.ts';
import { clock, NOW, PROJECTS, ROW, type Name } from '../../../sim/worlds/hanna-asks.ts';
import { go, open } from '../../../sim/worlds/hanna-page.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';

const EACH: Device[] = ['phone', 'computer'];
const [SECOND, MINUTE] = [1000, 60_000];
const did = (page: Page) => page.desk.sent.map(({ do: what }) => what);
const last = (page: Page) => page.desk.sent.at(-1);
const asked = (name: Name, device: Device = 'phone') => go(open({ who: 'hanna', device }), ROW[name]);

test('#question, #question: one touch answers, and the page goes on to the next question or back to the talk', () => {
  for (const device of EACH) {
    const page = reach('question', device);
    page.press('30 days');
    const { do: what, question: { item, print }, pick, words } = last(page) as any;
    assert.deepEqual([did(page).length, what, item, pick, words, print], [1, 'answer', ROW.returns, 1, null, 'print of 121']);
    assert.equal(page.state.open?.id ?? null, device === 'phone' ? null : ROW.texts);
    assert.ok(page.says('A · 30 days'));
    assert.equal(reach('question', device).state.open.id, ROW.returns);
  }
});

test('for half a second after a question appears no touch counts, and a quick second touch is never an answer', () => {
  const page = reach('question', 'computer');
  page.press('30 days');
  assert.equal(page.state.open.id, ROW.texts);
  page.event({ what: 'press', act: 'pick', value: 1 });
  page.after(450);
  page.event({ what: 'press', act: 'pick', value: 1 });
  assert.equal(did(page).length, 1, 'the second touch was meant for the question before');
  page.after(300);
  page.event({ what: 'press', act: 'pick', value: 1 });
  assert.equal(did(page).length, 2);
});

test('#question-words: a letter at the beginning is that answer, and the page says so before it goes out', () => {
  for (const device of EACH) {
    const page = reach('question-words', device);
    assert.ok(page.says('Goes out as A, with your words.'));
    page.key('Enter', { field: ROW.returns });
    assert.deepEqual([last(page)?.pick, last(page)?.words], [1, 'but show the last day as a date too.']);
  }
  for (const [text, pick, words] of [['b', 2, null], [' C ', 3, null], ['c: 60 it is', 3, '60 it is'], ['B) as before', 2, 'as before'], ['A,', 1, null],
    ...['C.', 'a.m. is better than p.m.', 'A better way', 'B. Kowalski should decide', 'C:\\Orders\\new.xlsx is the list', 'A,B or C, I do not mind', 'A or B?'].map((words) => [words, null, words] as const), ['D', null, 'D'], ['A month is fine', null, 'A month is fine'], ['Because', null, 'Because']] as const) {
    const page = reach('question');
    page.answer(text);
    page.press('Send');
    assert.deepEqual([last(page)?.pick, last(page)?.words], [pick, words], text);
  }
});

test('words beside a touched answer go with it, and nothing is sent out of an empty field', () => {
  const page = reach('question');
  page.key('Enter', { field: ROW.returns });
  page.answer('  \n ');
  page.key('Enter', { field: ROW.returns });
  assert.deepEqual(did(page), []);
  page.answer('but not over Christmas');
  page.press('14 days');
  assert.deepEqual([last(page)?.pick, last(page)?.words], [2, 'but not over Christmas']);
});

test('#question-key: a letter marks, Enter sends, Escape takes the mark away, and whatever is typed further goes into the field', () => {
  const page = reach('question-key', 'computer');
  assert.ok(page.says('Enter sends it'));
  page.key('Escape');
  page.key('Enter');
  assert.deepEqual(did(page), []);
  page.key('b');
  page.key('Enter');
  assert.equal(last(page)?.pick, 2);
  for (const further of [' ', 'n']) {
    const words = reach('question-key', 'computer');
    words.key(further);
    assert.deepEqual([words.state.drafts[ROW.returns], words.state.mark, words.wanted.at(-1)], [`a${further}`, null, { want: 'focus', field: ROW.returns }]);
    words.key('Enter');
    assert.deepEqual(did(words), [], 'Enter outside the field sends no words');
  }
  const none = reach('question', 'computer');
  none.key('d');
  assert.equal(none.state.drafts[ROW.returns], 'd', 'there is no answer D');
});

test('#question-deadline: an hour that has passed stands above the question, which can still be answered', () => {
  for (const device of EACH) {
    const page = reach('question-deadline', device);
    assert.ok(page.says('10:30'));
    page.press('30 days');
    assert.deepEqual(did(page), ['answer']);
  }
});

test('#question-later, #put-off: put off, it leaves the number, and a trace brings it back with what was written', () => {
  for (const device of EACH) {
    const page = reach('question-later', device);
    assert.ok(page.has('In an hour') && page.has('This evening') && page.has('Tomorrow morning'));
    page.press('This evening');
    assert.deepEqual([did(page), last(page)?.until, page.title()], [['put-off'], clock('18:00'), '(5) Front Desk']);
    const trace = reach('put-off', device);
    trace.press('Bring it back');
    assert.deepEqual([last(trace)?.do, trace.state.open.id, trace.title()], ['bring-back', ROW.label, '(6) Front Desk']);
  }
  const night = go(open({ who: 'hanna', device: 'phone' }, () => {}, { at: clock('18:30') }), ROW.returns);
  night.press('Not now');
  assert.ok(!night.has('This evening'), 'an hour that has passed is not offered');
});

test('a question goes to the computer only from a phone', () => {
  const page = asked('returns');
  page.press('On the computer');
  assert.equal(last(page)?.until, 'computer');
  assert.ok(!asked('returns', 'computer').has('On the computer'));
});

test('#question-withdrawn: a question that is gone says so, takes no answer, and gives the words to the coordinator', () => {
  for (const device of EACH) {
    const page = reach('question-withdrawn', device);
    assert.ok(page.says('Your words were not sent. They stay until you close the question.') && !page.has('30 days'));
    assert.equal(page.title(), '(5) Front Desk');
    page.press('Send these words to the coordinator');
    assert.equal(page.state.drafts.say, 'About “How long can a customer send things back?”: 30 days, but');
    assert.deepEqual(did(page), []);
    const on = reach('question-withdrawn', device);
    on.press('Next question');
    assert.notEqual(on.state.open.id, ROW.returns);
  }
  const page = reach('question-withdrawn', 'phone', 'omar');
  page.press('Copy these words');
  assert.equal(page.copied, '30 days, but');
});

test('#question-changed: the old question stays until the person asks for the new one, and what was written goes along', () => {
  for (const device of EACH) {
    const page = reach('question-changed', device);
    page.answer = () => { throw new Error('no field'); };
    assert.ok(page.says('How long can a customer send things back?') && !page.has('30 days'));
    page.press('Show the new one');
    assert.ok(page.says('How many days can a customer send things back?') && page.has('30 days'));
    page.press('30 days');
    assert.equal((last(page) as any)?.question.print, 'print of 121+');
  }
});

test('what was written stays with its question, also after a look at others and after Cancel', () => {
  const page = asked('returns');
  page.answer('Only if');
  page.press('close');
  go(page, ROW.texts);
  page.press('close');
  go(page, ROW.returns);
  assert.ok(page.says('Only if'));
});

test('#answered-by-other, #answered-elsewhere: it says who answered, when and what, and lets nobody answer again', () => {
  for (const device of EACH) {
    const page = reach('answered-by-other', device);
    assert.ok(page.says('Omar Lind answered at 10:41: 30 days. Your words were not sent. They stay until you close the question.') && !page.has('14 days'));
    page.press('Close');
    assert.equal(page.state.drafts[ROW.returns], undefined);
    assert.ok(reach('answered-elsewhere', device).says('at 10:41: 30 days.'));
  }
});

test('#board-for-other: whoever it does not wait for reads it and has no button', () => {
  for (const device of EACH) {
    const page = reach('board-for-other', device);
    assert.ok(page.says('This waits for Omar Lind.'));
    assert.equal(page.buttons().find(({ act }) => act === 'pick')?.off ?? true, true);
    page.event({ what: 'press', act: 'pick', value: 1 });
    page.key('a');
    page.key('Enter');
    assert.deepEqual(did(page), []);
  }
});

test('each kind of question has the answers of its kind, and the desk hears which of them was meant', () => {
  const kinds: [string, Name, string][] = [['board-idea', 'idea', 'Build it'], ['question', 'returns', '30 days'], ['steps', 'texts', 'Done'], ['consent', 'mail', 'agree']];
  for (const device of EACH) for (const [state, name, says] of kinds) {
    const page = reach(state, device);
    assert.equal(page.state.open.id, ROW[name]);
    page.press(says);

    assert.deepEqual([last(page)?.do, last(page)?.question?.item, last(page)?.pick], ['answer', ROW[name], 1], state);
  }
});

test('#steps, #consent: no letter answers steps or signs a text, and what is typed goes into the field', () => {
  for (const state of ['steps', 'consent']) {
    const page = reach(state, 'computer');
    page.key('a');
    page.key('Enter');
    assert.deepEqual([did(page), page.state.mark, page.state.drafts[page.state.open.id]], [[], null, 'a'], state);
  }
});

test('#steps: steps are open at once, each can be ticked and copied, and the person says when they are done or what went wrong', () => {
  for (const device of EACH) {
    const page = reach('steps', device);
    page.press('tick');
    assert.deepEqual([page.state.ticks[ROW.texts], did(page)], [[0], []], 'a tick stays on the device');
    page.press('Copy');
    assert.equal(page.copied, 'ReturnsPortal');
    page.press('Done');
    assert.deepEqual([did(page), last(page)?.pick], [['answer'], 1]);
    const wrong = reach('steps', device);
    wrong.answer('The page asks for a number of the company.');
    wrong.press('Send');
    assert.deepEqual([last(wrong)?.pick, last(wrong)?.words], [null, 'The page asks for a number of the company.']);
  }
});

test('#board-merge: it is let in elsewhere, and the page says what follows from "Done"', () => {
  for (const device of EACH) {
    const page = reach('board-merge', device);
    const link = page.button('Open');
    assert.deepEqual([link.tag, link.href, link.act ?? null], ['a', 'https://github.com/hannawilk/returns-portal/pull/31', null]);
    assert.ok(page.says('The form goes live.'));
  }
});

test('#question-other-language: a question stays in the language in which it was written, and the page in English', () => {
  for (const device of EACH) {
    const page = reach('question-other-language', device);
    assert.ok(page.says('Soll die Wocheneinkaufsliste gleiche Zutaten zusammenfassen?') && page.says('Advised: So kauft niemand die Bohnen zweimal.'));
  }
});

test('#file-picture, #file-page: a picture and a page open over the question, and Escape closes them and nothing else', () => {
  for (const device of EACH) {
    for (const state of ['file-picture', 'file-page']) {
      const page = reach(state, device);
      assert.ok(page.has('Close') && !page.has('Not now'), state);
      page.key('Escape');
      assert.deepEqual([page.state.viewer, page.state.open.id], [null, ROW.label]);
    }
    const [frame] = reach('file-page', device).all().filter(({ tag }) => tag === 'iframe');
    assert.equal(frame?.sandbox, 'allow-scripts', 'a page of an agent runs apart from this one');
  }
});

test('#no-room: a file without room is not added, the page says why, and says no more once it would fit', () => {
  for (const device of EACH) {
    const page = reach('no-room', device);
    assert.ok(page.says('There is no room for another file, because 500 MB of your files still wait to be handed over. There is room again when a project takes them, or when you take an answer back.'));
    assert.ok(page.says('Photo 14.jpg') && !page.says('Photo 15.jpg'));
    page.press('Remove Photo 14.jpg');
    assert.ok(!page.says('There is no room for another file'));
    const words = open({ who: 'hanna', device }, (given) => { given.files.short = true; });
    words.file('say', 'Photo 14.jpg');
    assert.ok(words.says('There is no room for another file, because the disk that Front Desk runs on is nearly full. Words still go out.') && !words.says('Photo 14.jpg'));
  }
});

test('#file-pieces, #file-part-missing: a large file comes in parts, says how far it is, stops, and goes on where a part was lost', () => {
  for (const device of EACH) {
    const page = reach('file-pieces', device);
    assert.ok(page.says('80 of 153 MB') && page.has('Stop'));
    page.press('Stop');
    assert.ok(page.has('Fetch'));
    const lost = reach('file-part-missing', device);
    assert.ok(!lost.has('Stop'));
    const { file } = lost.wanted.findLast(({ want }) => want === 'part');
    lost.press('fetch');
    for (const part of [0, 1, 2, 3]) lost.event({ what: 'part', file, part, parts: 4, there: true });
    assert.ok(!lost.has('fetch') && !lost.has('Stop'), 'it is here as a whole');
  }
});

test('#no-network-question: without a network or a desk nobody can answer into the void; written words stay, and the buttons come back', () => {
  for (const device of EACH) for (const way of ['network', 'silence'] as const) {
    const page = way === 'network' ? reach('no-network-question', device) : asked('returns', device);
    if (way === 'silence') page.silence();
    assert.equal(page.button('30 days').off, true);
    page.event({ what: 'press', act: 'pick', value: 1 });
    page.key('a');
    page.key('Enter');
    page.event({ what: 'write', field: ROW.returns, text: 'A' });
    page.key('Enter', { field: ROW.returns });
    assert.deepEqual([did(page), page.state.drafts[ROW.returns]], [[], 'A'], `${way} on a ${device}`);
    if (way === 'network') page.network(true); else page.speaks();
    page.press('30 days');
    assert.deepEqual(did(page), ['answer']);
  }
});

test('#area-open, #area-answered: a question of another area says whose it is, and is answered like any other', () => {
  for (const device of EACH) {
    const page = reach('area-open', device);
    const whose = () => page.all().filter(({ look }) => look === 'whose').map(({ children }) => children);
    assert.ok(whose().length > 0 && whose().every(([name]) => name === 'Halden'));
    page.press('The one from May');
    page.pass(10_000);
    assert.deepEqual(page.desk.sent.map(({ do: what, question }) => [what, question?.item]), [['answer', ROW.halden]]);
    const answered = reach('area-answered', device);
    assert.ok(answered.says('Halden') && answered.says('Which list of carriers is the right one?'));
  }
});

test('where others tell the coordinator, a question of Halden is copied for one of its agents', () => {
  for (const device of EACH) {
    const page = go(open({ who: 'hanna', device }), ROW.halden);
    page.desk.held.set(PROJECTS.halden, { why: 'no-thread', on: null, since: NOW });
    page.press('The one from May');
    page.pass(10_000);
    assert.ok(!page.has('Tell the coordinator'));
    page.press('Copy for an agent');
    assert.equal(page.copied, `front-desk show ${ROW.halden}`);
    assert.ok(page.says('Copied. Paste it to an agent of Halden.') && page.state.drafts.say === undefined);
  }
});

test('the time of a ring is that of the desk, and the page counts it down by itself', () => {
  const page = asked('returns');
  page.press('30 days');
  page.after(3 * SECOND);
  assert.ok(page.says('Goes out in 7 s'));
  page.after(8 * SECOND);
  assert.ok(!page.has('Take back'), 'after ten seconds nobody can take it back');
  assert.ok(Date.parse(NOW) < page.state.at);
});

test('a window that became narrow stands as on a tablet, with the same question open and the same words in its field', () => {
  const page = open({ who: 'hanna', device: 'computer' });
  const { id } = page.state.open;
  page.event({ what: 'write', field: id, text: 'Only on weekdays.' });
  page.event({ what: 'places', device: 'tablet' });
  assert.deepEqual([page.state.device, page.state.open.id, page.state.drafts[id]], ['tablet', id, 'Only on weekdays.']);
  assert.ok(page.all().some(({ device }) => device === 'tablet'));
  assert.deepEqual([page.state.fits[id], page.all().some(({ look }) => look === 'next')], ['whole', false], 'it was measured anew, and the list of the next ones has no place there');
});

test('#question-parts: a long question opens part by part, each under its heading, and a table has its headings at each cell', () => {
  for (const device of EACH) {
    const page = reach('question-parts', device);
    const open = () => page.all().filter(({ tag, expanded }) => tag === 'button' && expanded === true).map(({ value }) => value);
    assert.deepEqual(open(), ['part0']);
    page.press('What each way costs');
    page.press('Who looks at them');
    page.press('What the law says');
    page.press('Who looks at them');
    assert.deepEqual(open(), ['part2']);
    const cells = page.all().filter(({ tag }) => tag === 'td').map((one) => linesOf(one)[0]);
    assert.deepEqual(cells.slice(0, 3), ['Kept for3 months', 'Photographs6,000', 'A month2 dollars']);
    go(page, ROW.texts);
    assert.deepEqual(open(), [], 'what was opened belongs to its question');
    go(page, ROW.photos);
    page.press('Technical details');
    go(page, ROW.returns);
    assert.deepEqual(open(), [], 'and the same part of another one is closed');
  }
});

test('#question-answered-back, #words-answered: what the agent said to the words stands above the answers, and the next answer takes the place of the words', () => {
  for (const device of EACH) {
    const page = reach('question-answered-back', device);
    const lines = page.lines();
    const at = lines.indexOf('You, 10:36');
    assert.deepEqual(lines.slice(at, at + 4), ['You, 10:36', 'And what does the warehouse say?', 'Returns portal, 10:42', 'It takes things back for 60 days. Longer returns would cost it nothing.']);
    assert.ok(at < lines.findIndex((line) => line.includes('30 days')));
    page.press('60 days');
    const [words, answer] = page.desk.sent.filter(({ do: what }) => what === 'answer');
    assert.deepEqual([answer?.pick, answer?.instead], [3, words?.id]);
    const talk = reach('words-answered', device);
    assert.ok(talk.says('Returns portal answered you: “It takes things back for 60 days. Longer returns would cost it nothing.”'));
    talk.press('Open the question');
    assert.equal(talk.state.open.id, ROW.returns);
  }
});

test('#words-answered-marks: words of an agent with a list, a table and code stand below the answer and in the open question as they do elsewhere', () => {
  const tagsOf = (one: Drawn) => (one.children as Drawn[]).map(({ tag }) => tag);
  for (const device of EACH) {
    const page = reach('words-answered-marks', device);
    assert.ok(page.lines().includes('Returns portal answered you:') && !page.everything().some((line) => /\*\*|^##|\|---/.test(line)), page.lines().join('\n'));
    const message = page.all().findLast(({ look }) => look.split(' ').includes('msg'))!;
    assert.deepEqual([linesOf(message)[0], tagsOf(message)], ['Returns portal · 10:42', ['small', 'h3', 'p', 'ul', 'div', 'pre']]);
    page.press('Open the question');
    const spoke = page.all().find(({ look }) => look === 'sec spoke')!;
    assert.deepEqual(tagsOf(spoke.children.at(-1) as Drawn), ['h3', 'p', 'ul', 'div', 'pre']);
    assert.ok(linesOf(spoke).includes('And what does the warehouse say?'));
  }
});

test('#question-went-back: a question of the copy to which Front Desk went back asks for the answer again, until there is one', () => {
  const AGAIN = 'If you have answered this already, please answer again.';
  for (const device of EACH) {
    const page = reach('question-went-back', device);
    assert.ok(page.says(AGAIN));
    page.press('30 days');
    page.pass(10_000);
    assert.ok(!page.says(AGAIN), page.lines().join('\n'));
  }
});

test('#question-asked-before, #question-closed: a question that was answered before says so, and can still be answered', () => {
  for (const device of EACH) {
    assert.ok(reach('question-asked-before', device).says('Asked before as 121'));
    const page = reach('question-closed', device);
    assert.ok(page.says('You answered this on 12 December: “30 days, also for sale items”. The coordinator closed it with that answer.'));
    page.press('Answer anyway');
    page.press('30 days');
    assert.deepEqual([last(page)?.do, last(page)?.question?.item, last(page)?.pick], ['answer', ROW.returns, 1]);
    const left = reach('question-closed', device);
    left.press('Close');
    assert.notEqual(left.state.open?.id, ROW.returns);
    assert.deepEqual(did(left), []);
  }
});

test('#question-files, #steps-ticked: files stand at the question, and ticks only on this page', () => {
  for (const device of EACH) {
    const files = reach('question-files', device);
    assert.ok(files.says('The label on paper') && files.says('153 MB · The whole way, 4 minutes') && files.has('Fetch'));
    const page = reach('steps-ticked', device);
    assert.deepEqual(page.buttons().filter(({ act }) => act === 'tick').map(({ pressed }) => pressed), [true, true, false]);
    assert.deepEqual(did(page), [], 'nobody hears of a tick');
    page.press('Step 1');
    assert.equal(page.buttons().find(({ act }) => act === 'tick')?.pressed, false);
  }
});

test('#words-settled, #question-over: where nothing is left to answer, the words stand beside the answer and with the end, and nothing is asked', () => {
  for (const device of EACH) {
    const talk = reach('words-settled', device);
    assert.ok(talk.says('Returns portal answered you: “You are right, it is settled. You have nothing to do.”'));
    assert.equal(talk.says('Open the question'), false);
    const page = reach('question-over', device);
    assert.ok(page.says('Returns portal says it is settled. Nothing is left for you to answer.'), page.lines().join('\n'));
    assert.ok(page.lines().includes('You are right, it is settled. You have nothing to do.'));
    for (const gone of ['Not now', 'Nothing more to say', 'Write an answer']) assert.equal(page.says(gone), false, gone);
  }
});

test('#question-answered-back: "Nothing more to say" stands beside "Not now" only where a question waits because of a reply', () => {
  assert.equal(asked('returns').says('Nothing more to say'), false);
  for (const device of EACH) {
    const page = reach('question-answered-back', device);
    page.after(1000);
    page.press('Nothing more to say');
    assert.equal(last(page)?.do, 'stand-by');
  }
});
