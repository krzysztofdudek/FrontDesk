import assert from 'node:assert/strict';
import test from 'node:test';
import type { Device, Drawn, Page } from '../../../sim/page.ts';
import { agentsOf, named, talking, withAgents } from '../../../sim/worlds/hanna-agents.ts';
import { open } from '../../../sim/worlds/hanna-page.ts';
import { STATES, reach } from '../../../sim/worlds/hanna-states.ts';
import { clock } from '../../../sim/worlds/hanna-asks.ts';

const here = (device: Device = 'phone') => ({ who: 'hanna' as const, device });
const sends = (page: Page) => page.desk.sent.filter((one) => one.do === 'say');
const field = (page: Page) => page.all().find((one) => one.field?.startsWith('to '))!;
const says = (page: Page, words: string) => { page.write(field(page).field!, words); page.press('Send'); };
const has = (page: Page, look: string): Drawn[] => page.all().filter((one) => one.look === look);

const agentStates = (name: string) => Object.hasOwn(STATES, name);

test('the agents stand in the groups of T3: #agents #agents-many #agents-empty #agents-one-computer #agents-twins #agents-loading', () => {
  for (const name of ['agents', 'agents-many', 'agents-empty', 'agents-one-computer', 'agents-twins', 'agents-loading']) assert.ok(agentStates(name), name);
  const many = reach('agents-many', 'phone'), empty = reach('agents-empty', 'phone'), one = reach('agents-one-computer', 'phone'), twins = reach('agents-twins', 'phone'), loading = reach('agents-loading', 'phone');
  assert.ok(many.says('Studio has been silent since 9:15') && many.says('Answered at 10:38'));
  assert.deepEqual(has(many, 'row lead new').length, 1);
  assert.equal(empty.says('questions wait'), false);
  assert.equal(one.says('In no group'), false);
  assert.ok(twins.says('on Studio') && twins.says('on Attic'));
  assert.equal(has(loading, 'sk').length, 2);
});

test('a talk shows what was said and what came of the words: #agent-talk #agent-first #agent-working #agent-next #agent-asks #agent-marks #agent-shared #agent-late', () => {
  for (const name of ['agent-talk', 'agent-first', 'agent-working', 'agent-next', 'agent-asks', 'agent-marks', 'agent-shared', 'agent-late']) assert.ok(reach(name, 'phone').state.agent, name);
  assert.ok(reach('agent-asks').says('Pay back the delivery too?'));
  assert.ok(reach('agent-late').says('to “Print it on all three printers and…”'));
  assert.ok(reach('agent-shared').says('after messages of others came in'));
});

test('words that have reached nobody can be taken back, sent again or copied: #agent-wrote-nothing #agent-stopped #agent-computer-silent #agent-own-window #agent-held #agent-dropped #agent-choice #agent-too-long', () => {
  for (const name of ['agent-wrote-nothing', 'agent-stopped', 'agent-computer-silent', 'agent-own-window', 'agent-held', 'agent-dropped', 'agent-choice', 'agent-too-long']) assert.ok(reach(name, 'phone').state.agent, name);
  for (const [name, button] of [['agent-computer-silent', 'Take back'], ['agent-own-window', 'Take back']] as const) {
    const page = reach(name);
    page.press(button);
    assert.equal(page.desk.sent.at(-1)?.do, 'take-back', name);
    assert.ok(field(page).text, name);
  }
  const dropped = reach('agent-dropped');
  dropped.press('Send again');
  assert.equal(sends(dropped).length, 1);
});

test('a thread that is not where it was says so: #agent-moved #agent-closed #agent-replaced #agent-gone #agent-called', () => {
  const moved = reach('agent-moved', 'phone'), closed = reach('agent-closed', 'phone'), replaced = reach('agent-replaced', 'phone'), gone = reach('agent-gone', 'phone'), called = reach('agent-called', 'phone');
  assert.equal(moved.all().some((one) => one.field !== undefined), false);
  moved.press('Open it there');
  assert.equal(moved.state.agent.on, 'Studio');
  assert.ok(closed.says('When you write, it opens again.') && closed.all().some((one) => one.field !== undefined));
  assert.ok(replaced.says('took the place of an older one'));
  gone.press('Copy these words');
  assert.equal(gone.copied, 'Take the short one.');
  assert.ok(called.says('Answered at 10:41'));
});

test('words go to the thread by computer and id, wait without a network and go out once', () => {
  const page = talking()(here());
  page.network(false);
  says(page, 'Put the day in bold.');
  assert.ok(page.says('No network. It goes out'));
  page.network(true);
  assert.deepEqual(sends(page).map(({ words, to }) => [words, to]), [['Put the day in bold.', { on: 'Attic', thread: 'thread-returns' }]]);
  page.give();
  assert.equal(page.state.sending.length, 0);
  assert.equal(page.lines().filter((one) => one.includes('Put the day in bold.')).length, 1);
});

test('what was written stays for each agent by itself, also for two of one name', () => {
  const page = withAgents(here(), { agents: agentsOf(['rates', 'rates2'], { more: { rates: { twin: true }, rates2: { twin: true } } }) });
  const [one, other] = [named('rates'), named('rates2')];
  const writes = (name: string, text: string) => page.event({ what: 'write', field: `to ${name}`, text });
  page.event({ what: 'press', act: 'agent', value: one });
  writes(one, 'For Studio.');
  page.event({ what: 'press', act: 'unagent', value: null });
  page.event({ what: 'press', act: 'agent', value: other });
  assert.equal(page.state.drafts[`to ${other}`], undefined);
  writes(other, 'For Attic.');
  assert.equal(page.state.drafts[`to ${one}`], 'For Studio.');
});

test('a touched notification opens the talk that it names', () => {
  const page = withAgents(here());
  page.event({ what: 'called', item: `talk W1 ${named('returns')}` });
  assert.deepEqual(page.state.agent, { on: 'Attic', thread: 'thread-returns' });
});

test('after an answer to a question the page opens on the agents, where the answer can be taken back', () => {
  for (const device of ['phone', 'computer'] as const) {
    const page = withAgents(here(device));
    if (device === 'phone') page.press('open');
    page.press('30 days');
    assert.equal(page.state.place, 'home', device);
    assert.ok(page.says('Take back'), device);
  }
});

test('a question that is read does not move when the list changes', () => {
  const page = withAgents(here('computer'));
  const { id, shownAt } = { id: page.state.open.id, shownAt: page.state.shownAt };
  page.desk.given.agents = agentsOf(['till']);
  page.give();
  assert.deepEqual([page.state.open.id, page.state.shownAt, page.state.open.end], [id, shownAt, null]);
});

test('a computer window under its width takes the tablet arrangement, and a narrow one that of a phone', () => {
  const page = withAgents(here('computer'));
  assert.equal(page.state.device, 'computer');
  page.event({ what: 'places', device: 'computer', wide: false });
  assert.equal(page.state.device, 'tablet');
  page.event({ what: 'places', device: 'computer', wide: false, narrow: true });
  assert.equal(page.state.device, 'phone');
  page.event({ what: 'places', device: 'computer', wide: true });
  assert.equal(page.state.device, 'computer');
});

test('while the desk has started anew the page stays with its agents for a minute, and then is that of today', () => {
  const page = withAgents(here());
  page.desk.given.agents = null;
  page.give();
  assert.ok(page.says('Agents'));
  assert.equal(has(page, 'sk').length, 2);
  page.after(61_000);
  page.give();
  assert.equal(page.says('Agents'), false);
  assert.equal(page.state.hadAgents, false);
});

test('a page that never had agents is that of today, whatever the desk leaves out', () => {
  const page = open(here());
  const today = page.lines();
  page.desk.given.agents = null;
  page.desk.given.agent = null;
  page.give();
  assert.deepEqual(page.lines(), today);
  assert.equal(page.state.hadAgents, false);
});

test('an agent that lacks something does not stop the page', () => {
  const page = withAgents(here(), { agents: { read: clock('10:42'), silent: [], groups: [{ name: 'Shop', rows: [{ on: 'Attic' } as never] }] } });
  assert.ok(page.buttons().length > 0);
  const talk = talking({ entries: [{ kind: 'riddle' } as never] })(here());
  assert.ok(talk.says('no words for'));
});

test('the coordinator has one talk: the row and "Tell the coordinator" open it, with files and the warning about another area', () => {
  const marked = () => agentsOf(['returns', 'rates'], { more: { rates: { coordinator: true } } });
  const came = { on: 'Studio', thread: 'thread-rates', title: 'Carrier rates • Lead', state: 'open', movedTo: null, replaced: null, asOf: null, coordinator: true, entries: [{ kind: 'mine' as const, id: 'old', at: clock('9:00'), text: 'Send the prices.', by: 'page', way: null, files: [{ name: 'Prices.txt' }] }] };
  const page = withAgents(here(), { agents: marked(), change: (given) => { given.you.coordinator = true; given.areas = ['Halden']; given.agent = came; } });
  page.event({ what: 'press', act: 'go', value: 'coordinator' });
  assert.deepEqual([page.state.place, page.state.agent], ['home', { on: 'Studio', thread: 'thread-rates' }]);
  assert.ok(page.says('Prices.txt') && page.buttons().some((one) => one.label === 'Add a file'), page.lines().join('\n'));
  page.write('say', 'Does it wait for Halden?');
  assert.ok(page.says('does not work for Halden'), page.lines().join('\n'));
  page.write('say', 'And the week before?');
  page.press('Send');
  assert.deepEqual(sends(page).map(({ words, to }) => [words, to]), [['And the week before?', undefined]]);
});

test('what was answered last stands above the agents, where the page opens and where it can be taken back', () => {
  const page = withAgents(here(), { agents: agentsOf(['rates'], { more: { rates: { coordinator: true } } }) });
  page.press('open');
  page.press('30 days');
  assert.deepEqual([page.state.place, page.state.agent], ['home', null]);
  const lines = page.lines();
  const [back, row] = [lines.findIndex((line) => line.includes('Take back')), lines.findIndex((line) => line.includes('Carrier rates'))];
  assert.ok(back >= 0 && back < row, lines.join('\n'));
});

test('words taken back stand in the field only when the desk has taken them back', () => {
  const page = reach('agent-computer-silent');
  page.loses(() => page.press('Take back'));
  assert.equal(field(page).text ?? '', '');
  const [id] = Object.keys(page.state.unsaying);
  page.event({ what: 'refused', id, code: 'bad-call' });
  assert.equal(field(page).text ?? '', '');
});

test('"Send again" goes once it was used, what is not sent can be copied, and a moved thread names no other computer than the one it went to', () => {
  const dropped = reach('agent-dropped');
  dropped.press('Send again');
  assert.equal(dropped.has('Send again'), false);
  const refused = talking()(here());
  refused.loses(() => says(refused, 'Print it.'));
  refused.event({ what: 'refused', id: refused.state.sending[0]?.id, code: 'gone' });
  refused.press('Copy these words');
  assert.equal(refused.copied, 'Print it.');
  const moved = reach('agent-moved');
  moved.desk.given.agent!.movedTo = null;
  moved.give();
  assert.ok(moved.says('This thread has moved. Nobody has read it.'));
});

test('the row of a coordinator without a thread leads to the talk of before', () => {
  const page = withAgents(here(), { agents: agentsOf(['rates'], { more: { rates: { coordinator: true, old: true, thread: '' } } }), change: (given) => { given.you.coordinator = true; } });
  page.event({ what: 'press', act: 'agent', value: JSON.stringify(['Studio', '']) });
  assert.deepEqual([page.state.place, page.state.agent], ['coordinator', null]);
  page.event({ what: 'press', act: 'go', value: 'coordinator' });
  assert.equal(page.state.place, 'coordinator');
});

test('words to the coordinator that stand as not sent can be copied also in the talk of before', () => {
  const page = withAgents(here(), { agents: agentsOf(['rates']), change: (given) => { given.you.coordinator = true; } });
  page.event({ what: 'press', act: 'go', value: 'coordinator' });
  page.loses(() => { page.write('say', 'Print it.'); page.press('Send'); });
  page.event({ what: 'refused', id: page.state.sending[0]?.id, code: 'gone' });
  page.press('Copy these words');
  assert.equal(page.copied, 'Print it.');
});

test('files stand with the words they belong to, a picture shows itself and takes the screen when pressed: #agent-files', () => {
  const page = reach('agent-files', 'phone');
  assert.ok(page.says('Label.png') && page.says('It should look like this one.'), page.lines().join('\n'));
  page.press('Enlarge: Old label.jpg');
  assert.notEqual(page.state.viewer, null);
});

test('on a tablet a talk takes all, and the page of the agents keeps the question above them: #agents-answered', () => {
  const page = reach('agents-answered', 'tablet');
  assert.ok(page.says('Take back') && page.says('Previous question'), page.lines().join('\n'));
  page.press('Returns portal • Lead');
  assert.equal(page.says('Previous question'), false, page.lines().join('\n'));
});

test('whatever has reached nobody stands above the agents, the newest on top, and the rest keeps its buttons under Your answers', () => {
  const page = withAgents(here());
  page.press('open');
  page.press('30 days');
  page.press('open');
  page.press('Not now');
  page.press('This evening');
  const count = () => page.buttons().filter((one) => one.act === 'undo' || one.act === 'unsend').length;
  assert.deepEqual([page.state.place, count()], ['home', 1], page.lines().join('\n'));
  page.press('More');
  page.press('Your answers');
  assert.ok(page.buttons().some((one) => one.act === 'bring-back') && count() === 1, page.lines().join('\n'));
});

test('two answers that have not gone out both stand above the agents with Take back', () => {
  const page = withAgents(here());
  for (const _ of [1, 2]) { page.press('open'); page.after(1000); page.pressNow(page.buttons().find((one) => one.act === 'pick')!); }
  assert.equal(page.buttons().filter((one) => one.act === 'undo').length, 2, page.lines().join('\n'));
});

test('a call for what was said to an answer whose question waits no more leads to Your answers, where it stands', () => {
  const page = withAgents(here());
  page.press('open');
  page.press('30 days');
  page.after(11_000);
  const entry = (page.desk.given.log as { kind: string; item: string; replies?: object[] }[]).find((one) => one.kind === 'answer')!;
  entry.replies = [{ at: '2031-03-10T10:00:00.000Z', words: 'It is on the label now.' }];
  page.desk.given.waits = page.desk.given.waits!.filter(({ item }) => item !== entry.item);
  page.give();
  page.event({ what: 'called', item: entry.item });
  assert.equal(page.state.place, 'answers', page.lines().join('\n'));
  assert.ok(page.says('It is on the label now.'), page.lines().join('\n'));
});

test('a thread of another area bears its name: #agent-area', () => {
  const apart = reach('agent-area', 'phone');
  assert.deepEqual(has(apart, 'whose').length, 1, apart.lines().join('\n'));
  assert.ok(field(apart));
});
