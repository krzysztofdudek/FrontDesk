import assert from 'node:assert/strict';
import test from 'node:test';
import { pairFor, request } from '../../../sim/house.ts';
import { contentOf, withFiles } from '../../../sim/things/computer.ts';
import { consent, decision, file, steps } from '../../../sim/worlds/agents-ask.ts';
import { house, PAGE } from '../../../sim/worlds/hanna-house.ts';
import { CALL_MOST } from '../../../src/questions/offers.ts';

const told = (reply: { status: number; bytes: Uint8Array } | null) => reply && [reply.status, new TextDecoder().decode(reply.bytes)];
const ONE = { do: 'status', form: 1 };
const WHOLE = { project: 'Returns portal', thread: null, for: null, put_off: null };

test('a computer that the settings name is heard at its three doors, and nobody else is: no person, no stranger, no key of the wrong moment, door or body', async () => {
  const at = await house([]);
  const hanna = await at.browser('Hanna Wilk');
  const now = at.clock.now();
  const studio = await pairFor('the computer Studio');
  const nothing = told(await at.ask(`${PAGE}/nothing-of-the-kind`, { method: 'GET', headers: {}, body: new Uint8Array() }));
  assert.equal((await at.own.computer('Studio').call('status', {}))!.computer, 'Studio');
  for (const door of ['computer', 'computer-bring', 'computer-piece']) {
    const good = await request(door, ONE, now, studio);
    for (const heard of [
      await request(door, ONE, now), await request(door, ONE, now, await pairFor('a stranger')), await request(door, ONE, now, hanna.memory.get('device') as CryptoKeyPair),
      await request(door, ONE, '2026-12-23T04:40:00.000Z', studio), await request('look', ONE, now, studio), { ...good, body: new TextEncoder().encode('{"do":"list"}') }, { ...good, method: 'GET' },
    ]) assert.deepEqual(told(await at.ask(`${PAGE}/${door.replace('-', '/')}`, heard)), nothing, door);
  }
  /** And the key of a computer opens nothing of a person. */
  for (const door of ['look', 'hand-in', 'bring', 'piece', 'ticket', 'enter', 'ask-to-join']) assert.deepEqual(told(await at.ask(`${PAGE}/${door}`, await request(door, { do: 'no-second-key', sum: null }, now, studio))), nothing, door);
  /** A computer that the settings do not name is a stranger here. */
  assert.deepEqual(told(await at.ask(`${PAGE}/computer`, await request('computer', ONE, now, await pairFor('the computer Cellar')))), nothing);
});

test('an agent asks, words it anew, takes it back and finds what waits, and each reply says what the desk really keeps', async () => {
  const at = await house([]);
  const studio = at.own.computer('Studio');
  const thread = { id: 'thread-returns', title: 'Returns portal • Lead' };
  const first = await studio.ask(decision(), { thread });
  assert.deepEqual([first!.ok, first!.item], [true, 141]);
  const second = await studio.ask(consent(), { project: 'Carrier rates' });
  const third = await studio.ask(steps(), { thread });
  assert.deepEqual([second!.item, third!.item], [142, 143]);
  const listed = async (more = {}) => (await studio.call('list', { project: null, thread: null, after: null, ...more }))!.questions.map(({ item }: { item: number }) => item);
  assert.deepEqual([await listed(), await listed({ project: 'Carrier rates' }), await listed({ thread: 'thread-returns' }), await listed({ project: 'Nowhere' })], [[141, 142, 143], [142], [141, 143], []]);
  const whole = await studio.call('show', { item: 141 });
  assert.deepEqual([whole!.question.print, whole!.question.shown, whole!.thread, whole!.ended], [first!.print, decision(), thread, null]);
  const anew = await studio.call('change', { item: 141, print: first!.print!, thread, question: decision({ short: 'Days for sending back' }) });
  assert.ok(anew!.ok && anew!.print !== first!.print);
  assert.equal((await studio.call('change', { item: 141, print: first!.print!, thread, question: decision() }))!.refused, 'changed');
  assert.deepEqual(await studio.call('withdraw', { item: 141, thread, why: 'It was settled in the thread.', quotes: 'Make it 30 days.', crossing: null }), { form: 1, ok: true });
  const { why, says, quotes } = (await studio.call('show', { item: 141 }))!.ended;
  assert.deepEqual([why, says, quotes], ['settled-in-a-chat', 'It was settled in the thread.', 'Make it 30 days.']);
  assert.deepEqual(await listed(), [142, 143]);
  assert.equal((await studio.call('show', { item: 9 }))!.refused, 'gone');
  /** All of it stands there after a restart. */
  await at.own.start();
  assert.deepEqual([await listed(), (await studio.call('status', {}))!.waits], [[142, 143], 2]);
});

test('a question is never there twice: not when its reply was lost, not when the desk was cut in the middle, and not when the same call comes twice at once', async () => {
  const at = await house([]);
  const studio = at.own.computer('Studio');
  const waits = async () => (await studio.call('status', {}))!.waits;
  const ask = (id: string) => studio.call('ask', { ...WHOLE, question: decision() }, id);
  at.own.loses.add('computer');
  assert.equal(await ask('the-first-of-them'), null);
  at.own.loses.clear();
  const again = await ask('the-first-of-them');
  assert.deepEqual([again!.item, await waits()], [141, 1]);
  const both = await Promise.all([ask('the-second-of-them'), ask('the-second-of-them')]);
  assert.deepEqual([both[0], await waits()], [both[1], 2]);
  at.disk.cutAt(1);
  assert.equal(await ask('the-third-of-them'), null);
  await at.own.start();
  assert.deepEqual([(await ask('the-third-of-them'))!.item, await waits()], [143, 3]);
  assert.equal((await studio.call('ask', { ...WHOLE, question: consent() }, 'the-third-of-them'))!.refused, 'other-call');
});

test('what does not fit the form changes nothing, and the reply names the place', async () => {
  const at = await house([]);
  const studio = at.own.computer('Studio');
  const call = (more: object) => ({ do: 'ask', form: 1, id: 'a-name-of-sixteen', ...WHOLE, question: decision(), ...more });
  for (const [what, place, why] of [
    [call({ secret: 1 }), 'secret', 'unknown'], [call({ question: { ...decision(), short: 'a'.repeat(46) } }), 'question.short', 'long'], [call({ question: { ...decision(), by: '2026-01-01T00:00:00.000Z' } }), 'question.by', 'kind'], [call({ for: 'Hana Wilk' }), 'for', 'kind'],
    [{ do: 'erase' }, 'do', 'unknown'], ['no JSON at all', 'do', 'missing'], ['[]', 'do', 'missing'],
  ] as const) assert.deepEqual(await studio.said(what), { form: 1, ok: false, refused: 'bad-call', at: place, why, files: [], holder: null }, place);
  for (const body of ['', '\n', '{"form":1}\nbytes', `${JSON.stringify({ form: 1, sha256: '0'.repeat(64), part: 250 })}\nbytes`]) assert.equal((await studio.said(new TextEncoder().encode(body), 'computer/bring'))!.refused, 'bad-call');
  assert.equal((await studio.said(' '.repeat(CALL_MOST + 1)))!.refused, 'bad-call');
  assert.deepEqual([(await studio.call('status', {}))!.waits, at.disk.files.has('desk/questions.jsonl')], [0, false]);
});

test('a question waits for its files: the desk names what it lacks, takes them, and gives them to every computer here and to nobody who asks for something else', async () => {
  const at = await house([]);
  const [studio, attic] = [at.own.computer('Studio'), at.own.computer('Attic')];
  const question = withFiles(decision({ files: [file('Label.png'), file('Film.mp4', { type: 'video/mp4' })] }));
  const sums = question.files.map(({ sha256 }) => sha256);
  const ask = () => studio.call('ask', { ...WHOLE, question }, 'a-name-of-sixteen');
  assert.deepEqual([(await ask())!.refused, (await ask())!.files], ['no-file', sums]);
  await studio.bring('Label.png');
  /** Nobody hears of a file that lies beside no question. */
  assert.equal(await attic.piece(sums[0]!), null);
  assert.deepEqual((await ask())!.files, [sums[1]]);
  /** What is not what its sum says is no file. */
  await studio.said(new TextEncoder().encode(`${JSON.stringify({ form: 1, sha256: sums[1], part: 0 })}\nsomething else`), 'computer/bring');
  assert.deepEqual((await ask())!.files, [sums[1]]);
  await studio.bring('Film.mp4');
  assert.ok((await ask())!.ok);
  /** Once it is named, nobody writes over it. */
  await studio.said(new TextEncoder().encode(`${JSON.stringify({ form: 1, sha256: sums[1], part: 0 })}\nsomething else`), 'computer/bring');
  const film = new TextDecoder().decode(contentOf('Film.mp4'));
  assert.deepEqual([await attic.piece(sums[1]!), await attic.piece(sums[1]!, 8, 4), await attic.piece(sums[1]!, film.length), await attic.piece('0'.repeat(64))], [film, film.slice(8, 12), '', null]);
});
