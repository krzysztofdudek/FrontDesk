import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { invented, type InventedTurn } from '../../../sim/ports/asking/threads.ts';
import { t3Threads } from '../../../src/asking/adapters/threads/t3.ts';
import { makeThreads } from '../../../sim/things/threads.ts';
import type { Listed } from '../../../src/asking/domain/letters.ts';
import type { EndedTurn } from '../../../src/asking/domain/talk.ts';
import type { Said } from '../../../src/asking/domain/turn.ts';
import type { Threads } from '../../../src/asking/ports/threads.ts';
import { listable } from '../../../src/asking/domain/listed.ts';
import { folderFor } from '../../driver/folder.ts';
import { CAME, t3At } from '../../driver/t3.ts';

const [LEAD, MINUTE, ASKED] = ['thread-returns', 60_000, Date.parse('2031-03-10T09:00:00.000Z')];
const HALF_AN_HOUR = 30 * MINUTE;
const person = (text: string): Said => ({ by: 'person', text });
const program = (text: string): Said => ({ by: 'program', text });
const command = (text: string): Said => ({ by: 'command', text });
const TURN: InventedTurn = { title: 'Returns portal • Lead', isOwn: true, said: [program('The tests are green.')], around: [], earlier: [], last: 'All is in. Shall I send it out?' };

type There = Pick<Listed, 'id' | 'title'> & Partial<Listed> & { turns?: EndedTurn[]; now?: Said[]; /** Somebody took its project away. */ isGone?: boolean };
type Next = ReturnType<typeof makeThreads>['next'];
const [OPEN, CLOSED] = [{ id: LEAD, title: TURN.title, project: 'returns' }, { id: 'thread-before', title: TURN.title, project: 'returns', isOpen: false }];

function contract(side: string, make: (t: TestContext, turn: InventedTurn | null) => Promise<Threads>, list: (t: TestContext, all: readonly There[], next?: Next) => Promise<Threads>) {
  const turnOf = async (t: TestContext, more: Partial<InventedTurn> = {}) => {
    const turn = await (await make(t, { ...TURN, ...more })).turn(LEAD, HALF_AN_HOUR);
    if (turn === null || turn === 'could not ask') assert.fail(String(turn));
    return turn;
  };
  test(`${side} threads: a turn is told with its title, with who wrote into it, and with how it ends`, async (t) => {
    const said = [program('The tests are green.'), person('And the label?')];
    const { around, gaveAway, ...turn } = await turnOf(t, { said });
    assert.deepEqual(turn, { title: TURN.title, isOwn: true, said, last: TURN.last });
    assert.deepEqual([around, gaveAway], [said, []]);
    assert.equal((await turnOf(t, { last: '' })).last, '');
  });
  test(`${side} threads: what stood in the turn that gave work away is told apart, also later, by the thread and a moment`, async (t) => {
    const letter = [command('[front-desk W1] Print it.')];
    const threads = await make(t, { ...TURN, around: letter });
    const turn = await threads.turn(LEAD, HALF_AN_HOUR);
    assert.deepEqual(turn !== null && turn !== 'could not ask' && turn.gaveAway, letter);
    assert.deepEqual(await threads.gaveAway(LEAD, '2031-03-01T00:00:00.000Z'), letter);
  });
  test(`${side} threads: one that another thread or a board started is told as such`, async (t) => {
    assert.equal((await turnOf(t, { isOwn: false })).isOwn, false);
  });
  test(`${side} threads: what was written shortly before and in the turn that sent the work out is around it, and what is older is not`, async (t) => {
    const { around, said } = await turnOf(t, { around: [person('Let somebody look at the label.')], earlier: [{ ...person('Good morning.'), ago: 29 * MINUTE }, { ...person('See you tomorrow.'), ago: 31 * MINUTE }] });
    assert.deepEqual(around, [person('Let somebody look at the label.'), person('Good morning.'), ...said]);
  });
  test(`${side} threads: a thread that nobody knows is nothing, and silence is no answer`, async (t) => {
    assert.equal(await (await make(t, TURN)).turn('thread-depots', HALF_AN_HOUR), null);
    const silent = await make(t, null);
    assert.deepEqual([await silent.turn(LEAD, HALF_AN_HOUR), await silent.named(OPEN), await silent.holds(LEAD, '[')], ['could not ask', 'could not ask', 'could not ask']);
  });
  test(`${side} threads: it says whether a letter could be handed in, also where no thread is yet`, async (t) => {
    for (const [all, answers] of [[[OPEN], 'yes'], [[{ ...CLOSED, project: 'attic', isGone: true }, OPEN], 'yes'], [[{ ...OPEN, isGone: true }], 'yes'], [[], 'yes'], [null, 'could not ask']] as const) assert.equal(await (all ? await list(t, all) : await make(t, null)).answers(), answers);
  });
  test(`${side} threads: one is found by its name also when it is closed, with all that have the same title`, async (t) => {
    const all: There[] = [CLOSED, { ...OPEN, asks: true }, { id: 'thread-child', title: TURN.title, project: 'depots', isOwn: false }, { id: 'thread-depots', title: 'Depots • Lead', project: 'depots' }];
    const threads = await list(t, all);
    const found = async (to: { id: string | null; title: string }) => { const named = await threads.named(to); assert.ok(named !== 'could not ask'); return named.map(({ id, project, isOpen, isOwn, asks }) => [id, project, isOpen, isOpen && isOwn, asks]).sort(); };
    assert.deepEqual(await found({ id: 'thread-before', title: TURN.title }), [['thread-before', 'returns', false, false, false], ['thread-child', 'depots', true, false, false], [LEAD, 'returns', true, true, true]]);
    assert.deepEqual(await found({ id: 'thread-depots', title: 'An older title' }), [['thread-depots', 'depots', true, true, false]]);
    assert.deepEqual(await found({ id: null, title: 'Carrier rates • Lead' }), []);
  });
  test(`${side} threads: one of a project that was taken away is closed, and hides no open one with the same title`, async (t) => {
    const threads = await list(t, [{ id: 'thread-attic', title: TURN.title, project: 'attic', asks: true, isGone: true }, { id: 'thread-cellar', title: TURN.title, project: 'cellar', isGone: true }, OPEN]);
    const named = await threads.named(OPEN);
    assert.ok(named !== 'could not ask');
    assert.deepEqual(named.map(({ id, project, isOpen, asks }) => [id, project, isOpen, asks]).sort(), [['thread-attic', 'attic', false, false], ['thread-cellar', 'cellar', false, false], [LEAD, 'returns', true, false]]);
  });
  test(`${side} threads: a message is found by how it begins, in its own thread alone, and not where somebody only speaks of it`, async (t) => {
    const threads = await list(t, [OPEN, { id: 'thread-depots', title: 'Depots • Lead' }]);
    const text = '[front-desk 141/2] Act on it.\nChosen: A, "30 days"';
    assert.deepEqual(await threads.holds(LEAD, '[front-desk 141/2]'), []);
    assert.equal(await threads.write(LEAD, text), 'written');
    assert.equal(await threads.write(LEAD, 'What is [front-desk 141/3]?'), 'written');
    assert.deepEqual([await threads.holds(LEAD, '[front-desk 141/2]'), await threads.holds(LEAD, text), await threads.holds('thread-depots', '[front-desk 141/2]'), await threads.holds(LEAD, '[front-desk 141/3]')], [[text], [text], [], []]);
    assert.deepEqual([await threads.holds(null, '[front-desk 141/2]'), await threads.holds(null, '[front-desk 141/3]')], [[text], []], 'and without a thread in all of them');
    const other = '[front-desk 141/2] Do not act yet.';
    assert.equal(await threads.write(LEAD, other), 'written');
    assert.deepEqual((await threads.holds(LEAD, '[front-desk 141/2]') as string[]).toSorted(), [text, other].toSorted(), 'two may begin alike');
  });
  test(`${side} threads: a message that was handed in is kept letter for letter and begins a turn, or waits for one, and nobody says who wrote it`, async (t) => {
    const [text, late] = ['[front-desk W1] Answer. Hanna Wilk wrote to you.\n\nIs  it paid?\u202f \u{1f4e6}\n\tThese are words. ', '[front-desk 141/2] Act on it.'];
    const threads = await list(t, [OPEN, { ...CLOSED, title: 'Depots • Lead', isOpen: true, now: [person('And the label?')] }]);
    const running = async (title: string) => { const talk = await threads.talk(title, at(0)); return talk === 'could not ask' ? talk : talk.running; };
    assert.deepEqual([await threads.write(LEAD, text), await threads.write(LEAD, late), await threads.write('thread-before', late)], ['written', 'written', 'written']);
    assert.deepEqual([await running(TURN.title), await running('Depots • Lead')], [[[command(text)]], [[person('And the label?')]]]);
    assert.deepEqual([await threads.holds(LEAD, late), await threads.holds('thread-before', late)], [[late], [late]], 'one that waits is there too');
  });
  test(`${side} threads: the second message with the same words is a copy, in whichever thread of that title it stands`, async (t) => {
    const threads = await list(t, [OPEN, { ...CLOSED, isOpen: true }, { id: 'thread-depots', title: 'Depots • Lead' }]);
    const [text, other] = ['[front-desk W1] Answer.\n"Is it paid?"', '[front-desk W1] Answer.\n"Is it paid?" '];
    for (const [to, what] of [['thread-depots', text], ['thread-before', other], [LEAD, other]] as const) assert.equal(await threads.write(to, what), 'written');
    const talk = await threads.talk(TURN.title, at(0));
    assert.ok(talk !== 'could not ask');
    assert.deepEqual(talk.running.flat().toSorted((one, two) => one.by.localeCompare(two.by)), [command(other), program(other)]);
    const depots = await threads.talk('Depots • Lead', at(0));
    assert.deepEqual(depots !== 'could not ask' && depots.running, [[command(text)]]);
  });
  test(`${side} threads: what was said is told by the turns that ended since a moment, from every thread with this title that nobody else started, with who said it, when and with which files`, async (t) => {
    const turn = (n: number, more: Partial<EndedTurn> = {}): EndedTurn => ({ ended: at(n * MINUTE), isCut: false, said: [{ ...person(`Question ${n}`), id: `asked-${n}`, at: at((n - 2) * MINUTE), files: [] }], last: { id: `told-${n}`, at: at((n - 1) * MINUTE), text: `Answer ${n}` }, ...more });
    const typed = [{ ...person(''), id: 'asked-20', at: at(17 * MINUTE), files: ['Prices.txt', 'Label.png'] }, { ...program('The tests are green.'), id: 'job-20', at: at(18 * MINUTE), files: [] }];
    const [before, first, cut, late] = [turn(5), turn(10), turn(20, { isCut: true, said: typed, last: null }), turn(30)];
    const threads = await list(t, [{ ...CLOSED, turns: [before, first] }, { ...OPEN, turns: [cut, late], now: [person('And the invoice?'), program('The tests are green.')] }, { id: 'thread-child', title: TURN.title, isOwn: false, turns: [turn(12)] }, { id: 'thread-depots', title: 'Depots • Lead', turns: [turn(14)] }]);
    assert.deepEqual(await threads.talk(TURN.title, at(10 * MINUTE)), { turns: [first, cut, late], running: [[person('And the invoice?'), program('The tests are green.')]] });
    assert.deepEqual(await threads.talk('Depots • Lead', at(15 * MINUTE)), { turns: [], running: [] });
    assert.deepEqual(await threads.talk('Carrier rates • Lead', at(0)), { turns: [], running: [] });
    assert.equal(await (await make(t, null)).talk(TURN.title, at(0)), 'could not ask');
  });
  test(`${side} threads: one that is refused is not there, and of one whose end nobody heard nobody knows`, async (t) => {
    const [text, there] = ['[front-desk 141/2] Act on it.', async (next: Next) => { const threads = await list(t, [OPEN], next); return [await threads.write(LEAD, text), await threads.holds(LEAD, text)]; }];
    assert.deepEqual([await there('refuses'), await there('loses'), await there('drops')], [['refused', []], ['could not ask', [text]], ['could not ask', []]]);
    assert.equal(await (await list(t, [OPEN])).write('thread-nobody', text), 'refused');
  });
}
contract('simulated', async (_, turn) => { const program = makeThreads(); program.silent = turn === null; return invented(turn && new Map([[LEAD, turn]]), program); }, async (_, all, next = null) => {
  const program = Object.assign(makeThreads(), { next });
  for (const { turns = [], now = null, isGone = false, ...one } of all) { const its = Object.assign(program.opens(one), { turns, now }); if (isGone) program.gone.add(its.project); }
  return invented(new Map(), program);
});

const at = (ms: number) => new Date(ASKED + ms).toISOString();
/** A T3 with nothing in it. What is written goes into the thread of the lead when nobody says another. */
async function emptyT3(t: TestContext) {
  const folder = await folderFor(t);
  const { thread, takesAway, asks, run, message } = t3At(t, folder.path('statev2.sqlite'), at);
  return {
    folder: folder.path(''), put: folder.put, thread, takesAway, asks,
    run: (id: string, status?: string, more?: object, into = LEAD, ended?: string) => { run(id, into, status, more, ended); },
    message: (of: string | null, role: string, text: string, more?: object, after?: number, into = LEAD, id?: string) => { message(of, into, role, text, more, after, id); },
  };
}
const TYPED = CAME.typed;
const how = ({ by }: Said) => by === 'person' ? TYPED : by === 'command' ? CAME.handedIn : CAME.fromAThread;

const nobody = () => Promise.reject(new Error('nobody asks T3 here'));
const said = (one: unknown) => ({ code: 0, said: new TextEncoder().encode(JSON.stringify(one)) });
contract('real', async (t, turn) => {
  if (turn === null) return t3Threads((await folderFor(t)).path('userdata'), nobody);
  const t3 = await emptyT3(t);
  t3.thread(LEAD, turn.title, turn.isOwn ? {} : { lineage: { parentThreadId: 'thread-depots' } });
  t3.run('run-old', 'completed');
  t3.run('run-out', 'completed');
  for (const one of turn.around) t3.message('run-out', 'user', one.text, how(one), -600 * MINUTE);
  for (const { ago, ...one } of turn.earlier) t3.message('run-old', 'user', one.text, how(one), -ago);
  t3.run('run-now');
  for (const one of turn.said) t3.message('run-now', 'user', one.text, { ...how(one), ...turn.around.length > 0 && { delegatedCompletion: { parentRunId: 'run-out' } } });
  if (turn.last !== '') { t3.message('run-now', 'assistant', 'I look at the label first.'); t3.message('run-now', 'assistant', turn.last, {}, 1); }
  return t3Threads(t3.folder, nobody);
}, async (t, all, next = null) => {
  const t3 = await emptyT3(t);
  for (const { id, title, project = 'returns', isOwn = true, turns = [], now = null } of all) {
    t3.thread(id, title, isOwn ? {} : { lineage: { parentThreadId: 'thread-depots' } }, project);
    const ago = (moment: string) => Date.parse(moment) - ASKED;
    for (const [n, { ended, isCut, said: into, last }] of turns.entries()) {
      const run = `${id} turn ${n}`;
      t3.run(run, isCut ? 'interrupted' : 'completed', {}, id, ended);
      for (const one of into) t3.message(run, 'user', one.text, { ...how(one), attachments: one.files.map((name) => ({ type: 'file', name })) }, ago(one.at), id, one.id);
      if (last) { t3.message(run, 'assistant', 'I look at it first.', {}, ago(last.at) - 1, id); t3.message(run, 'assistant', last.text, {}, ago(last.at), id, last.id); t3.message(run, 'assistant', ' ', {}, ago(last.at) + 1, id); }
    }
    if (now) { t3.run(`${id} now`, 'running', {}, id); for (const [n, one] of now.entries()) t3.message(`${id} now`, 'user', one.text, how(one), n, id); }
  }
  const gone = all.filter(({ isGone }) => isGone).map(({ project = 'returns' }) => project);
  for (const [n, project] of gone.entries()) t3.takesAway(project, n > 0);
  const busy = new Set(all.filter(({ now }) => now).map(({ id }) => id));
  let count = 0;
  /** The command `t3` as far as the carrier types it, with its own words for what it lists. */
  return t3Threads(t3.folder, async (words, handed) => {
    if (words[0] === '--version') return said('0.0.0');
    const [, what, name = '', ...more] = words;
    if (what === 'list') { assert.deepEqual([name, more[1]], ['--project', '--json']); if (gone.includes(more[0] ?? '')) return { code: 1, said: new Uint8Array() }; return said(all.filter(({ project = 'returns', isOpen = true }) => project === more[0] && isOpen).map(({ id, title, project = 'returns', isOwn = true, asks = false }) => ({ threadId: id, title, projectId: project, settled: false, waitingForInput: asks, parentThreadId: isOwn ? null : LEAD, createdAt: at(0) }))); }
    assert.deepEqual([what, more], ['send', ['-']]);
    if (next === 'refuses' || !all.some(({ id }) => id === name)) return { code: 1, said: new Uint8Array() };
    if (next !== 'drops') {
      const run = `${name} handed in ${busy.size} ${count += 1}`;
      t3.run(run, busy.has(name) ? 'queued' : 'running', {}, name);
      busy.add(name);
      t3.message(run, 'user', handed ?? '', CAME.handedIn, 0, name);
    }
    if (next !== null) throw new Error('it was stopped from outside');
    return said('sent');
  });
});

const refuses = async () => ({ code: 1, said: new Uint8Array() });
test('real threads: without the program that is called for a letter nobody says that one could be handed in', async (t) => {
  for (const some of [true, false]) {
    const t3 = await emptyT3(t);
    if (some) t3.thread(LEAD, TURN.title);
    assert.deepEqual([await t3Threads(t3.folder, nobody).answers(), await t3Threads(t3.folder, refuses).answers()], ['could not ask', 'could not ask']);
    if (some) assert.equal(await t3Threads(t3.folder, refuses).named(OPEN), 'could not ask', 'a project that is there and is not listed is no closed one');
  }
});

test('real threads: only what somebody typed in T3 is of a person, and only what has no sender was handed in from outside', async (t) => {
  const t3 = await emptyT3(t);
  t3.thread(LEAD, TURN.title);
  t3.run('run-now');
  const { typed, handedIn, ...others } = CAME;
  /** Each mark alone says so too, whoever is named beside it. */
  const marked = Object.values(others).flatMap((other) => 'createdBy' in other && other.createdBy !== 'system' && Object.keys(other).length > 2 && !('delegatedCompletion' in other) ? [{ ...other, ...typed }] : []);
  const all = [...Object.values(others), ...marked];
  for (const more of [typed, { ...typed, creationSource: 'mobile' }, handedIn, ...all]) t3.message('run-now', 'user', 'Good morning.', more);
  const turn = await t3Threads(t3.folder, nobody).turn(LEAD, 0);
  assert.ok(turn !== null && turn !== 'could not ask');
  assert.equal(marked.length, 5);
  assert.deepEqual(turn.said.map(({ by }) => by), ['person', 'person', 'command', ...all.map(() => 'program')]);
});

test('real threads: a turn goes on from the one that a restart or a used-up limit cut, and one that waits has not begun', async (t) => {
  const t3 = await emptyT3(t);
  t3.thread(LEAD, TURN.title, { workflowRun: { id: 'run-of-a-board' } });
  t3.run('run-1', 'interrupted', { restartContinuationOfRunId: 'run-3' });
  t3.run('run-2', 'interrupted', { restartContinuationOfRunId: 'run-1' });
  t3.run('run-3', 'running', { usageLimitContinuationOfRunId: 'run-2' });
  t3.run('run-4', 'queued');
  for (const run of ['run-1', 'run-2', 'run-3', 'run-4']) t3.message(run, 'user', run, TYPED, -100 * MINUTE);
  const turn = await t3Threads(t3.folder, nobody).turn(LEAD, 0);
  assert.ok(turn !== null && turn !== 'could not ask');
  assert.deepEqual([turn.isOwn, turn.said.map(({ text }) => text)], [false, ['run-3', 'run-2', 'run-1']]);
});

test('real threads: a turn that goes on after a restart or a used-up limit has not ended, and one that was called off or undone never was', async (t) => {
  const t3 = await emptyT3(t);
  t3.thread(LEAD, TURN.title);
  const turnsNow = async () => { const talk = await t3Threads(t3.folder, nobody).talk(TURN.title, at(0)); assert.ok(talk !== 'could not ask'); return [talk.turns.map(({ isCut, said: into, last }) => [isCut, into.map(({ text }) => text), last?.text ?? null]), talk.running.map((into) => into.map(({ text }) => text))]; };
  t3.run('run-1', 'interrupted');
  t3.message('run-1', 'user', 'How far is it?', TYPED);
  t3.message('run-1', 'assistant', 'I look.');
  assert.deepEqual(await turnsNow(), [[[true, ['How far is it?'], 'I look.']], []]);
  t3.run('run-2', 'cancelled', { restartContinuationOfRunId: 'run-1' });
  t3.run('run-3', 'rolled_back');
  t3.message('run-3', 'user', 'That was a mistake.', TYPED);
  assert.deepEqual(await turnsNow(), [[[true, ['How far is it?'], 'I look.']], []]);
  t3.run('run-4', 'failed', { restartContinuationOfRunId: 'run-1' });
  t3.run('run-5', 'queued', { usageLimitContinuationOfRunId: 'run-4' });
  assert.deepEqual(await turnsNow(), [[], []], 'one that waits its turn does not work yet');
  t3.run('run-6', 'completed', { usageLimitContinuationOfRunId: 'run-4' });
  t3.message('run-6', 'user', 'Go on.', CAME.handedIn);
  t3.message('run-6', 'assistant', 'All is in.', {}, 1);
  assert.deepEqual(await turnsNow(), [[[false, ['How far is it?', 'Go on.'], 'All is in.']], []]);
  t3.run('run-7', 'running', { manualContinuationOfRunId: 'run-6' });
  assert.deepEqual((await turnsNow())[1], [['How far is it?', 'Go on.']], 'what was said before the cut belongs to the turn that goes on');
  for (const status of ['waiting', 'queued']) t3.run(`run ${status}`, status);
  assert.equal((await turnsNow())[1]!.length, 1, 'one that waits for its turn or for an answer does not work');
  for (const status of ['preparing', 'starting']) t3.run(`run ${status}`, status);
  assert.equal((await turnsNow())[1]!.length, 3);
});

test('real threads: the history of a thread that was moved here says nothing of who wrote', async (t) => {
  const t3 = await emptyT3(t);
  t3.thread(LEAD, TURN.title);
  t3.run('run-now');
  t3.message(null, 'user', 'From another computer.', TYPED);
  assert.deepEqual(await t3Threads(t3.folder, nobody).turn(LEAD, HALF_AN_HOUR), { title: TURN.title, isOwn: true, said: [], around: [], gaveAway: [], last: '' });
});

test('real threads: the newest T3 is read, and one with other tables is silent', async (t) => {
  const t3 = await emptyT3(t);
  t3.thread(LEAD, TURN.title);
  t3.run('run-now');
  await t3.put('state.sqlite', 'of the version before');
  assert.equal((await t3Threads(t3.folder, nobody).turn(LEAD, 0) as { title?: string }).title, TURN.title);
  assert.notEqual(await t3Threads(t3.folder, nobody).talk(TURN.title, at(0)), 'could not ask');
  await t3.put('statev3.sqlite', '');
  assert.equal(await t3Threads(t3.folder, nobody).talk(TURN.title, at(0)), 'could not ask');
  assert.equal(await t3Threads(t3.folder, nobody).turn(LEAD, 0), 'could not ask');
});

test('real threads: a list of T3 that nobody can read, or without a word that it needs, is no list', async (t) => {
  const t3 = await emptyT3(t);
  t3.thread(LEAD, TURN.title, { workflowRun: { id: 'run-of-a-board' } });
  const whole = { threadId: LEAD, title: TURN.title, projectId: 'returns', settled: false, waitingForInput: false, parentThreadId: null, createdAt: at(0) };
  const named = (answer: () => Promise<{ code: number; said: Uint8Array }>) => t3Threads(t3.folder, answer).named(OPEN);
  assert.deepEqual(await named(async () => said([whole])), [{ ...OPEN, isOwn: false, isOpen: true, asks: false, since: at(0) }]);
  assert.deepEqual(await named(async () => said([{ ...whole, settled: true }])), [{ ...OPEN, isOwn: false, isOpen: false, asks: false, since: at(0) }]);
  for (const name of Object.keys(whole)) assert.equal(await named(async () => said([{ ...whole, [name]: undefined }])), 'could not ask', name);
  for (const answer of [async () => said({ threads: [] }), async () => ({ ...said([whole]), code: 1 }), async () => ({ code: 0, said: new TextEncoder().encode('no server') }), nobody]) assert.equal(await named(answer), 'could not ask');
});

/** Every way in which a thread stays out of the list, as T3 writes it, one thread for each. */
const LEFT_OUT = {
  child: { lineage: { parentThreadId: 'thread-depots' } }, side: { lineage: { parentThreadId: null, sideChat: true } }, step: { lineage: { parentThreadId: null, workflowStep: true } },
  board: { workflowRun: { runId: 'run' } }, delegated: { delegatedFrom: { environmentId: 'mill', threadId: 'thread-mill' } }, settled: { settledOverride: 'settled' },
  putOff: { snoozedUntil: '9999-12-31T23:59:59.000Z' }, archived: { archivedAt: '2031-03-10T08:00:00.000Z' }, deleted: { deletedAt: '2031-03-10T08:00:00.000Z' },
  moved: { handoff: { state: 'departed', environmentId: 'environment-attic', threadId: 'thread-there' } },
};

test('real threads: the list has the open threads that nobody else started, and nothing else', async (t) => {
  const t3 = await emptyT3(t);
  t3.thread(LEAD, TURN.title, { group: { id: 'group-leads', name: 'Leads' }, createdAt: at(0) });
  t3.thread('thread-woken', 'Orchard', { snoozedUntil: at(-MINUTE), settledOverride: 'active' });
  for (const [id, more] of Object.entries(LEFT_OUT)) t3.thread(`thread-${id}`, id, more);
  t3.thread('thread-gone', 'Gone', {}, 'attic');
  t3.takesAway('attic');
  const facts = await t3Threads(t3.folder, nobody).facts(null);
  assert.ok(facts !== 'could not ask');
  assert.deepEqual(listable(facts, at(0)).map(({ id }) => id).sort(), [LEAD, 'thread-woken']);
  assert.deepEqual(facts.find(({ id }) => id === 'thread-moved')?.moved, { on: 'environment-attic', thread: 'thread-there' });
});

async function both(t: TestContext) {
  const real = await emptyT3(t);
  real.thread(LEAD, TURN.title);
  real.run('run-1', 'completed');
  real.message('run-1', 'user', 'Count them.', CAME.typed);
  real.message('run-1', 'assistant', 'Seven.', {}, 1);
  const program = makeThreads();
  const lead = program.opens({ id: LEAD, title: TURN.title });
  program.runs(lead, { id: 'run-1', status: 'completed', completed: at(0) }, at(0));
  program.writes(lead, 'said', 'run-1', at(0), 'Count them.');
  program.writes(lead, 'wrote', 'run-1', at(1), 'Seven.', 'program');
  const answers = (words: readonly string[]) => Promise.resolve(said({ delivery: words.includes('--json') ? 'started' : 'other', runId: 'run-2' }));
  return [['simulated', invented(new Map(), program)], ['real', t3Threads(real.folder, answers)]] as const;
}

for (const [n, side] of (['simulated', 'real'] as const).entries()) {
  test(`${side} threads: the turns, what came into them, what was written, and what became of a message`, async (t) => {
    const threads = (await both(t))[n]![1];
    const history = await threads.history(LEAD);
    assert.ok(history !== 'could not ask', side);
    assert.deepEqual([history.runs.map(({ id, status }) => [id, status]), history.said.map(({ by, text }) => [by, text])], [[['run-1', 'completed']], [['person', 'Count them.']]], side);
    const wrote = await threads.wrote(['run-1']);
    assert.ok(wrote !== 'could not ask', side);
    assert.deepEqual(wrote.map(({ text }) => text), ['Seven.'], side);
    assert.deepEqual(await threads.standing(LEAD), { asks: false, run: 'run-1' }, side);
    assert.equal(await threads.answeredWith(LEAD, '[front-desk W1]'), null, side);
    assert.equal((await threads.send(LEAD, 'Print it.') as { is: string }).is, 'started', side);
    const talked = await threads.talked([LEAD]);
    assert.ok(talked !== 'could not ask' && talked.get(LEAD)?.some(({ text }) => text === 'Count them.'), side);
  });
}

test('real threads: a question that waits is seen, and the turn that got words as its answer is found', async (t) => {
  const t3 = await emptyT3(t);
  t3.thread(LEAD, TURN.title);
  t3.run('run-1');
  t3.asks(LEAD, 'run-1', '[front-desk W1] Answer.');
  const threads = t3Threads(t3.folder, async () => said({ delivery: 'answered', requestId: 'request' }));
  assert.equal(await threads.answeredWith(LEAD, '[front-desk W1]'), 'run-1');
  assert.deepEqual(await threads.send(LEAD, 'x'), { is: 'answered' });
  t3.asks(LEAD, 'run-1');
  assert.deepEqual(await threads.standing(LEAD), { asks: true, run: 'run-1' });
  await t3.put('environment-id', 'environment-studio\n');
  assert.equal(await threads.environment(), 'environment-studio');
});
