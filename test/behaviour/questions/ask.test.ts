import assert from 'node:assert/strict';
import test from 'node:test';
import { questionsOn as store } from '../../../sim/questions.ts';
import { makeDisk } from '../../../sim/things/disk.ts';
import { ask, carried, change, isWhole, MOST, openFor, printOf, questionFor, withdraw, type CallOf, type Question } from '../../../src/questions/offers.ts';
import { computerSeer, type Seer } from '../../../src/people/domain/may.ts';
import saved from '../../saved/questions/wire/1.json' with { type: 'json' };

const NOW = '2031-03-10T09:00:00.000Z';
const around = { desk: 'attic', first: 141, until: null, runs: 'Hanna Wilk', people: new Set(['Hanna Wilk', 'Omar Lind']), tells: true, now: NOW, isAnswered: () => false };
const asked = (kind: string, more: Partial<Question> = {}) => { const call = saved.calls.find((one) => one.do === 'ask' && one.question?.kind === kind) as unknown as CallOf<'ask'>; return { ...call, question: { ...call.question, files: [], ...more } }; };
/** Two computers of one area as the door knows them. */
const [STUDIO, CELLAR] = ['Studio', 'Cellar'].map((name) => computerSeer({ name, area: 'Home', rights: new Set(), confirms: [] })) as [Seer, Seer];
const THREAD = { id: 'thread-returns', title: 'Returns portal • Lead' };
/** A question that belongs to no thread. Each such call is a question of its own. */
const alone = (kind: string, more: Partial<Question> = {}) => ({ ...asked(kind, more), thread: null });
/** A call as the door names it. The sum stands for all that it says. */
const once = (id: string, sum = id, on = 'Studio') => ({ on, id, sum });

test('a question gets the next number and a print of all that a person sees of it, and stands there as it was asked after a restart', async () => {
  const one = await store();
  const first = await ask(one, STUDIO, once('a'), asked('decision'), around);
  assert.deepEqual(first, { ok: true, value: { item: '141', print: questionFor(STUDIO, one.book, '141')!.asked.print, since: NOW } });
  const second = await ask(one, STUDIO, once('b'), asked('consent'), { ...around, first: 1 });
  assert.equal(second.ok && second.value.item, '142');
  const again = await store(one.disk);
  assert.deepEqual(again.book, one.book);
  const { asked: question } = questionFor(STUDIO, again.book, '141')!;
  assert.deepEqual([question.desk, question.project, question.since, question.asks, isWhole(question)], ['attic', 'Returns portal', NOW, null, true]);
  for (const other of [{ ...question, area: 'Halden' }, { ...question, project: 'Depots' }, { ...question, since: '2031-03-10T09:00:01.000Z' }, { ...question, desk: 'cellar' }, { ...question, item: '142' }, { ...question, shown: { ...question.shown, was: null } }]) { assert.notEqual(printOf(other), question.print); assert.equal(isWhole(other), false); }
});

test('the same call once more changes nothing and gets the first answer, also after a restart and when both came at once, and its name for something else is refused', async () => {
  const one = await store();
  const both = await Promise.all([ask(one, STUDIO, once('a'), alone('decision'), around), ask(one, STUDIO, once('a'), alone('decision'), around)]);
  assert.deepEqual(both[0], both[1]);
  const again = await store(one.disk);
  assert.deepEqual(await ask(again, STUDIO, once('a'), alone('decision'), { ...around, now: '2031-03-11T09:00:00.000Z' }), both[0]);
  assert.equal(openFor(STUDIO, again.book).length, 1);
  assert.deepEqual(await ask(again, STUDIO, once('a', 'something else'), asked('steps'), around), { ok: false, refused: 'other-call' });
  assert.deepEqual(await ask(again, CELLAR, once('z'), alone('decision'), around), { ok: false, refused: 'not-yours' });
  /** Another computer may have made up the same name. */
  assert.ok((await ask(again, CELLAR, once('a', 'a', 'Cellar'), alone('decision'), around)).ok);
  assert.equal(openFor(STUDIO, again.book).length, 2);
});

test('a call that was cut in the middle of the writing is asked once, whatever step of the disk it was', async () => {
  for (const step of [1, 2]) {
    const disk = makeDisk();
    const one = await store(disk);
    await ask(one, STUDIO, once('before'), asked('steps'), around);
    disk.cutAt(step);
    await disk.orCut(Promise.all([ask(one, STUDIO, once('a'), alone('decision'), around), ask(one, STUDIO, once('b'), alone('decision'), around)]));
    disk.mend();
    const again = await store(disk);
    for (const id of ['a', 'b']) assert.ok((await ask(again, STUDIO, once(id), alone('decision'), around)).ok);
    assert.deepEqual(openFor(STUDIO, again.book).map(({ asked: { item } }) => item), ['141', '142', '143']);
  }
});

test('a text that names nobody waits for whoever runs the page, any other question for everybody, and a name that nobody has here is refused', async () => {
  const one = await store();
  await ask(one, STUDIO, once('a'), asked('consent', {}), around);
  await ask(one, STUDIO, once('b'), { ...asked('consent'), for: null }, around);
  await ask(one, STUDIO, once('c'), asked('decision'), around);
  await ask(one, STUDIO, once('d'), { ...asked('decision'), for: 'Omar Lind' }, around);
  assert.deepEqual(openFor(STUDIO, one.book).map(({ asked: question }) => question.for), ['Hanna Wilk', 'Hanna Wilk', null, 'Omar Lind']);
  assert.deepEqual(await ask(one, STUDIO, once('e'), { ...asked('decision'), for: 'Hana Wilk' }, around), { ok: false, refused: 'bad-call:for' });
  assert.deepEqual(await ask(one, STUDIO, once('f'), asked('decision', { by: NOW }), around), { ok: false, refused: 'bad-call:question.by' });
});

test('a new wording keeps the number and has another print, and is refused when it was made for an older one, when an answer is on its way, or when the question is gone', async () => {
  const one = await store();
  const first = await ask(one, STUDIO, once('a'), asked('decision'), around);
  assert.ok(first.ok);
  const { print } = first.value;
  const now = '2031-03-10T10:00:00.000Z';
  const call = (print: string): CallOf<'change'> => ({ do: 'change', form: 1, id: 'a-name-of-sixteen', item: 141, print, thread: THREAD, question: asked('decision', { short: 'Days for sending back' }).question });
  assert.deepEqual(await change(one, STUDIO, once('b'), call(print), { now, isHeld: () => true }), { ok: false, refused: 'answered' });
  const second = await change(one, STUDIO, once('b'), call(print), { now, isHeld: () => false });
  assert.ok(second.ok && second.value.item === '141' && second.value.print !== print);
  const { asked: question, thread } = questionFor(STUDIO, one.book, '141')!;
  assert.deepEqual([question.shown.short, question.since, question.print, isWhole(question), thread?.title], ['Days for sending back', now, second.value.print, true, 'Returns portal • Lead']);
  assert.deepEqual(await change(one, STUDIO, once('b'), call(print), { now, isHeld: () => true }), second);
  assert.deepEqual(await change(one, STUDIO, once('c'), call(print), { now, isHeld: () => false }), { ok: false, refused: 'changed' });
  assert.deepEqual(await change(one, STUDIO, once('d'), { ...call(print), item: 999 }, { now, isHeld: () => false }), { ok: false, refused: 'gone' });
  const back = { do: 'withdraw', form: 1, id: 'a-name-of-sixteen', item: 141, thread: THREAD, why: 'It was settled in the thread.', quotes: 'Make it 30 days.' } as const;
  assert.deepEqual(await withdraw(one, STUDIO, once('e'), back, { now, isHeld: () => true, isCoordinator: false }), { ok: false, refused: 'answered' });
  assert.ok((await withdraw(one, STUDIO, once('e'), back, { now, isHeld: () => false, isCoordinator: false })).ok);
  assert.ok((await withdraw(one, STUDIO, once('e'), back, { now, isHeld: () => false, isCoordinator: false })).ok);
  assert.deepEqual(openFor(STUDIO, one.book), []);
  assert.deepEqual(questionFor(STUDIO, one.book, '141')!.ended, { at: now, why: 'It was settled in the thread.', quotes: 'Make it 30 days.', cites: null, post: null });
  assert.deepEqual(await withdraw(one, STUDIO, once('f'), back, { now, isHeld: () => false, isCoordinator: false }), { ok: false, refused: 'gone' });
  assert.deepEqual(await change(one, STUDIO, once('g'), call(second.value.print), { now, isHeld: () => false }), { ok: false, refused: 'gone' });
});

test('one computer keeps no more open questions, words and files here than the desk allows, each file counts once, and what was taken back makes room', async () => {
  const file = (name: string, bytes: number) => ({ name, sha256: name.repeat(64), bytes, type: 'image/png', says: null, goes_out: false });
  const back = (item: number) => ({ do: 'withdraw', form: 1, id: 'a-name-of-sixteen', item, thread: null, why: 'Nobody needs it.', quotes: null } as const);
  for (const [most, question, other, word] of [
    [{ ...MOST, questions: 1 }, {}, {}, 'full'], [{ ...MOST, words: 4000 }, { context: 'a'.repeat(2500) }, { context: 'b'.repeat(2500) }, 'full'],
    [{ ...MOST, files: 100 }, { files: [file('a', 60)] }, { files: [file('b', 60)] }, 'no-room'],
  ] as const) {
    const one = await store();
    assert.ok((await ask(one, STUDIO, once('a'), alone('decision', question as Partial<Question>), { ...around, most })).ok);
    assert.deepEqual(await ask(one, STUDIO, once('b'), alone('decision', other as Partial<Question>), { ...around, most }), { ok: false, refused: word });
    assert.ok((await ask(one, CELLAR, once('b', 'b', 'Cellar'), alone('decision', other as Partial<Question>), { ...around, most })).ok);
    await withdraw(one, STUDIO, once('c'), back(141), { now: NOW, isHeld: () => false, isCoordinator: false });
    assert.ok((await ask(one, STUDIO, once('b'), alone('decision', other as Partial<Question>), { ...around, most })).ok);
  }
  const one = await store();
  for (const id of ['a', 'b']) assert.ok((await ask(one, STUDIO, once(id), alone('decision', { files: [file('a', 60)] }), { ...around, most: { ...MOST, files: 100 } })).ok);
});

test('the coordinator is told once of each question where there is one, and what comes late or twice takes nothing back', async () => {
  const one = await store();
  await ask(one, STUDIO, once('a'), asked('decision'), around);
  await ask(one, STUDIO, once('b'), alone('decision'), { ...around, tells: false });
  const thread = { id: 'thread-attic', title: 'Attic' };
  const step = (became: 'begun' | 'ended' | 'read' | 'no-thread' | 'released', at = NOW) => carried(one, STUDIO, '141', { became, at, on: 'Studio', by: 'carrier', thread, doubt: null });
  const news = () => questionFor(STUDIO, one.book, '141')!.news!;
  assert.equal(news().state, 'waits');
  await step('ended');
  assert.equal(news().state, 'waits');
  await step('no-thread', '2031-03-10T09:01:00.000Z');
  await step('no-thread', '2031-03-10T09:02:00.000Z');
  assert.deepEqual([news().state, news().lost], ['waits', '2031-03-10T09:01:00.000Z']);
  await step('begun');
  assert.deepEqual([news().state, news().thread, news().on, news().lost], ['begun', thread, 'Studio', null]);
  await step('released');
  assert.deepEqual([news().state, news().thread], ['waits', null]);
  await step('begun');
  await step('ended');
  const lines = one.lines();
  for (const late of ['begun', 'released', 'no-thread', 'ended'] as const) await step(late);
  assert.equal(one.lines(), lines);
  await step('read', '2031-03-10T09:05:00.000Z');
  assert.deepEqual([news().state, news().read], ['ended', '2031-03-10T09:05:00.000Z']);
  assert.deepEqual(await carried(one, STUDIO, '142', { became: 'begun', at: NOW, on: 'Studio', by: 'carrier', thread, doubt: null }), { ok: false, refused: 'gone' });
  assert.deepEqual((await store(one.disk)).book, one.book);
});

test('a thread that asks the same once more hears of the question that it has, until somebody has answered it', async () => {
  const one = await store();
  const first = await ask(one, STUDIO, once('a'), asked('decision'), around);
  assert.deepEqual([await ask(one, STUDIO, once('b'), asked('decision'), around), openFor(STUDIO, one.book).length], [first, 1]);
  const again = await store(one.disk);
  assert.deepEqual([await ask(again, STUDIO, once('b'), asked('decision'), around), await ask(again, STUDIO, once('b', 'something else'), asked('decision'), around)], [first, { ok: false, refused: 'other-call' }]);
  const { thread } = asked('decision');
  for (const [id, other] of Object.entries({ words: asked('decision', { short: 'Other words' }), thread: { ...asked('decision'), thread: { ...thread!, id: 'another-thread' } }, person: { ...asked('decision'), for: 'Omar Lind' }, project: { ...asked('decision'), project: 'Depots' } })) { const came = await ask(again, STUDIO, once(id), other, around); assert.ok(came.ok && first.ok && came.value.item !== first.value.item, id); }
  const answered = await ask(again, STUDIO, once('later'), asked('decision'), { ...around, isAnswered: ({ item }) => item === '141' });
  assert.ok(answered.ok && answered.value.item === '146');
});
