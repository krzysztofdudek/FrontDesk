import assert from 'node:assert/strict';
import test from 'node:test';
import { BRING, CALL, CALL_MOST, COPY_PIECE, PIECE, REFUSED, REPLIES, type Call } from '../../../src/questions/forms/wire.ts';
import type { Form, Wrong } from '../../../src/shared/domain/closed.ts';
import copied from '../../saved/questions/wire/1-copy.json' with { type: 'json' };
import talks from '../../saved/questions/wire/1-talks.json' with { type: 'json' };
import gone from '../../saved/questions/wire/1-moved.json' with { type: 'json' };
import older from '../../saved/questions/wire/1.json' with { type: 'json' };
import stays from '../../saved/questions/wire/1-stays.json' with { type: 'json' };
import threads from '../../saved/questions/wire/1-threads.json' with { type: 'json' };

/** What came with the talk with every thread stands in a file of its own, for a saved example is never changed. */
const saved = { ...stays, calls: [...stays.calls, ...threads.calls as unknown as typeof stays.calls], replies: [...stays.replies, ...threads.replies as unknown as typeof stays.replies] };

type Tree = Record<string, unknown>;
const isTree = (one: unknown): one is Tree | unknown[] => typeof one === 'object' && one !== null;
/** Whoever checks a signature reads these by a form of its own. */
const OPEN = ['text', 'signed', 'entry'];
const whole: { name: string; form: Form<unknown>; one: unknown }[] = [
  ...saved.calls.map((one) => ({ name: `the call ${one.do}`, form: CALL, one })),
  ...saved.replies.map(({ of, reply }) => ({ name: `the reply to ${of}`, form: REPLIES[of as Call['do']], one: reply })),
  ...saved.refused.map((one) => ({ name: 'a refusal', form: REFUSED, one })),
  ...copied.calls.map((one) => ({ name: `the call ${one.do}`, form: CALL, one })),
  ...copied.replies.map(({ of, reply }) => ({ name: `the reply to ${of}`, form: REPLIES[of as Call['do']], one: reply })),
  ...copied.refused.map((one) => ({ name: 'a refusal', form: REFUSED, one })), ...copied.pieces.map((one) => ({ name: 'a piece of a copy', form: COPY_PIECE, one })),
  { name: 'a piece that is brought', form: BRING, one: saved.bring }, { name: 'a piece that is asked for', form: PIECE, one: saved.piece },
];
/** Every object inside, with the way to it. */
function objectsIn(one: unknown, way: (string | number)[] = []): (string | number)[][] {
  if (!isTree(one)) return [];
  const own = Array.isArray(one) ? [] : [way];
  return [...own, ...Object.entries(one).flatMap(([name, inner]) => isTree(inner) && !Array.isArray(inner) && OPEN.includes(name) ? [] : objectsIn(inner, [...way, Array.isArray(one) ? Number(name) : name]))];
}
const spelled = (way: (string | number)[]) => way.reduce<string>((at, name) => typeof name === 'number' ? `${at}[${name}]` : at === '' ? name : `${at}.${name}`, '');
function changed(one: unknown, way: (string | number)[], change: (inner: Tree) => void): unknown {
  const copy = structuredClone(one);
  change(way.reduce<unknown>((inner, name) => (inner as Tree)[name], copy) as Tree);
  return copy;
}

test('every call and every reply has an example that fits, and one field more or less in any place of it is refused by the name of that place', () => {
  assert.deepEqual([...new Set([...saved.calls, ...copied.calls].map((one) => one.do))].toSorted(), Object.keys(REPLIES).toSorted());
  assert.deepEqual([...new Set([...saved.replies, ...copied.replies].map(({ of }) => of))].toSorted(), Object.keys(REPLIES).toSorted());
  for (const { name, form, one } of whole) {
    assert.equal(form(one), null, name);
    for (const way of objectsIn(one)) {
      const at = spelled(way);
      const inner = way.reduce<unknown>((tree, step) => (tree as Tree)[step], one) as Tree;
      const wrong: [unknown, Wrong][] = [
        [changed(one, way, (tree) => { tree['extra'] = 1; }), { at: at === '' ? 'extra' : `${at}.extra`, why: 'unknown' }],
        ...Object.keys(inner).map((field): [unknown, Wrong] => [changed(one, way, (tree) => { delete tree[field]; }), { at: at === '' ? field : `${at}.${field}`, why: 'missing' }]),
      ];
      for (const [made, says] of wrong) assert.deepEqual(form(made), says, name);
    }
  }
});

test('what a computer or a desk of an earlier version says still fits, and only what moved a question to another desk is refused', () => {
  const refused = older.calls.flatMap((one) => { const wrong = CALL(one); return wrong ? [[one.do, wrong.at]] : []; });
  assert.deepEqual(refused, [['ask', 'put_off'], ['withdraw', 'crossing'], ['left', 'do']]);
  for (const { of, reply } of older.replies) if (of !== 'left') assert.equal(REPLIES[of as Call['do']](reply), null, of);
  for (const field of ['put_off', 'crossing']) for (const one of saved.calls.filter((call) => field in call)) assert.deepEqual(CALL(changed(one, [], (call) => { delete call[field]; })), { at: field, why: 'missing' });
});

test('a round and its reply may say what the page does with the threads of a computer, and lack it as well', () => {
  const { talks: asked, ...quiet } = talks.round;
  const { talks: told, ...silent } = talks.reply;
  assert.deepEqual([CALL(talks.round), CALL(quiet), REPLIES.round(talks.reply), REPLIES.round(silent)], [null, null, null, null]);
  assert.deepEqual(CALL({ ...quiet, talks: { ...asked, extra: 1 } }), { at: 'talks.extra', why: 'unknown' });
  assert.deepEqual(CALL({ ...quiet, talks: { list: asked.list } }), { at: 'talks.environment', why: 'missing' });
  assert.deepEqual(REPLIES.round({ ...silent, talks: { ...told, list: 'some' } }), { at: 'talks.list', why: 'kind' });
  const turns = saved.calls.find((one) => one.do === 'turns')!;
  assert.deepEqual(CALL(changed(turns, ['turns', 0, 'said', 1], (said) => { said['text'] = 'Words from the page.'; })), { at: 'turns[0].said[1].text', why: 'kind' });
  assert.deepEqual(CALL(changed(turns, ['turns', 0, 'said', 0], (said) => { said['mark'] = 'W3'; })), { at: 'turns[0].said[0].mark', why: 'kind' });
});

const question = (kind: string) => saved.calls.find((one) => one.do === 'ask' && one.question?.kind === kind)!;
const asks = (kind: string, change: (question: Tree) => void) => CALL(changed(question(kind), ['question'], change));

test('a question without its answers, its text or its steps, or with those of another kind, is refused', () => {
  const { agree } = question('consent').question!, { steps } = question('steps').question!, { options } = question('decision').question!;
  const cases: [string, (one: Tree) => void, string][] = [
    ['decision', (one) => { one['options'] = []; }, 'options'], ['decision', (one) => { one['options'] = options.slice(1); }, 'options'],
    ['decision', (one) => { one['agree'] = agree; }, 'agree'], ['decision', (one) => { one['steps'] = steps; }, 'steps'], ['decision', (one) => { one['does'] = 'It goes out.'; }, 'does'],
    ['decision', (one) => { (one['files'] as Tree[])[0]!['goes_out'] = true; }, 'files'],
    ['consent', (one) => { one['agree'] = null; }, 'agree'], ['consent', (one) => { one['options'] = options; }, 'options'], ['consent', (one) => { one['permanent'] = false; }, 'permanent'],
    ['steps', (one) => { one['steps'] = []; }, 'steps'], ['steps', (one) => { one['permanent'] = true; }, 'permanent'],
    ['decision', (one) => { one['weight'] = 0; }, 'stands'], ['steps', (one) => { one['weight'] = 2; }, 'stands'], ['steps', (one) => { one['stands_short'] = 'the form'; }, 'stands_short'],
  ];
  for (const [kind, change, at] of cases) assert.deepEqual(asks(kind, change), { at: `question.${at}`, why: 'kind' }, `${kind}, ${at}`);
});

test('a question as long as the old desk took it fits, and one character more does not', () => {
  const [effect, sent] = ['a'.repeat(400), '\u0142'.repeat(200_000)];
  const long = (one: Tree) => { Object.assign(one, { stands: effect, without: effect }); for (const option of one['options'] as Tree[]) Object.assign(option, { leads: effect, recommended: effect }); };
  assert.equal(asks('decision', long), null);
  assert.equal(asks('consent', (one) => { (one['agree'] as Tree)['text'] = sent; }), null);
  assert.ok(new TextEncoder().encode(JSON.stringify(changed(question('consent'), ['question', 'agree'], (one) => { one['text'] = sent; }))).length < CALL_MOST);
  const more = [['stands', (one: Tree) => { one['stands'] = `${effect}a`; }], ['without', (one: Tree) => { one['without'] = `${effect}a`; }], ['options[0].leads', (one: Tree) => { (one['options'] as Tree[])[0]!['leads'] = `${effect}a`; }], ['options[0].recommended', (one: Tree) => { (one['options'] as Tree[])[0]!['recommended'] = `${effect}a`; }]] as const;
  for (const [at, change] of more) assert.deepEqual(asks('decision', change), { at: `question.${at}`, why: 'long' });
  assert.deepEqual(asks('consent', (one) => { (one['agree'] as Tree)['text'] = `${sent}a`; }), { at: 'question.agree.text', why: 'long' });
});

test('no text, list, number or address goes over its size or out of its spelling, and nothing that is no call is taken for one', () => {
  const cases: [(one: Tree) => void, string, string][] = [
    [(one) => { one['short'] = 'a'.repeat(46); }, 'short', 'long'], [(one) => { one['context'] = 'a'.repeat(20_001); }, 'context', 'long'], [(one) => { one['text'] = ' \n'; }, 'text', 'short'], [(one) => { one['text'] = 'half \ud800'; }, 'text', 'kind'],
    [(one) => { one['options'] = Array(5).fill((one['options'] as unknown[])[0]); }, 'options', 'long'], [(one) => { one['weight'] = 4; }, 'weight', 'kind'], [(one) => { one['weight'] = 1.5; }, 'weight', 'kind'],
    [(one) => { one['links'] = ['http://example.com/']; }, 'links[0]', 'kind'], [(one) => { one['links'] = ['https://somebody@example.com/']; }, 'links[0]', 'kind'], [(one) => { one['by'] = '10 March'; }, 'by', 'kind'],
    [(one) => { (one['files'] as Tree[])[0]!['sha256'] = 'A'.repeat(64); }, 'files[0].sha256', 'kind'], [(one) => { (one['files'] as Tree[])[0]!['bytes'] = 500_000_001; }, 'files[0].bytes', 'kind'], [(one) => { one['permanent'] = 'false'; }, 'permanent', 'kind'],
  ];
  for (const [change, at, why] of cases) assert.deepEqual(asks('decision', change), { at: `question.${at}`, why });
  for (const [one, wrong] of [[null, { at: 'do', why: 'missing' }], [[], { at: 'do', why: 'missing' }], ['ask', { at: 'do', why: 'missing' }], [{ do: 'erase' }, { at: 'do', why: 'unknown' }], [{ do: 'toString' }, { at: 'do', why: 'unknown' }], [{ do: 'status', form: 2 }, { at: 'form', why: 'kind' }]] as const) assert.deepEqual(CALL(one), wrong);
  for (const mark of ['141', '141/', '/2', 'X1', '141/2 ', 'W']) assert.deepEqual(CALL({ do: 'letter', form: 1, mark, became: 'ended', by: 'carrier', thread: null, doubt: null }), { at: 'mark', why: 'kind' }, mark);
  for (const id of ['short', 'a'.repeat(65), 'with a space in it']) assert.deepEqual(CALL({ do: 'release', form: 1, id, mark: '141/2' }), { at: 'id', why: 'kind' }, id);
});

test('what a desk says that went back to a copy may be missing wherever it can stand, and there it is never empty, never half and nowhere else', () => {
  const FIELDS = ['went_back', 'question_went_back'];
  const places: string[] = [];
  for (const { of, reply } of copied.went_back) {
    const form = REPLIES[of as Call['do']];
    assert.equal(form(reply), null, of);
    for (const way of objectsIn(reply)) {
      const at = spelled(way);
      const inner = way.reduce<unknown>((tree, step) => (tree as Tree)[step], reply) as Tree;
      for (const field of FIELDS.filter((one) => one in inner)) {
        const place = at === '' ? field : `${at}.${field}`;
        places.push(`${of} ${place}`);
        assert.equal(form(changed(reply, way, (one) => { delete one[field]; })), null, place);
        for (const other of [null, false, {}, 'yes']) assert.ok(form(changed(reply, way, (one) => { one[field] = other; }))?.at.startsWith(place), `${place}: ${other}`);
      }
    }
  }
  assert.deepEqual([...new Set(places)].sort(), ['answers answers[0].went_back', 'answers answers[2].went_back', 'answers went_back', 'find found[0].answered.went_back', 'look answer.went_back', 'look went_back', 'round letters[0].went_back', 'round went_back', 'show answers[0].went_back', 'show question_went_back', 'show went_back']);
  /** A question carries nothing of it, for its print would not cover that. */
  const [shown] = copied.went_back;
  assert.deepEqual(REPLIES.show(changed(shown!.reply, ['question'], (one) => { one['went_back'] = copied.went_back[0]!.reply.went_back; })), { at: 'question.went_back', why: 'unknown' });
  for (const { of, reply } of saved.replies.filter(({ of }) => !copied.went_back.some((one) => one.of === of))) assert.equal(REPLIES[of as Call['do']]({ ...reply, went_back: copied.went_back[0]!.reply.went_back })?.why, 'unknown', of);
});

test('a piece of a copy names a sum for a file and for nothing else', () => {
  const [part, file] = copied.pieces;
  for (const wrong of [{ ...part, sha256: file!.sha256 }, { ...file, sha256: null }]) assert.deepEqual(COPY_PIECE(wrong), { at: 'sha256', why: 'kind' });
  for (const where of ['copies', '../copies', '/srv/\u001b[31m', '']) assert.equal(CALL({ ...copied.calls[1], where })?.at, 'where', where);
});

test('a letter is said to be taken back, or moved with the computer and the thread it moved to', () => {
  const { on, ...without } = gone.moved;
  assert.deepEqual([CALL(gone.moved), CALL(gone.takenBack)], [null, null]);
  assert.deepEqual(CALL(without), { at: 'on', why: 'kind' });
  assert.deepEqual(CALL({ ...gone.takenBack, on }), { at: 'on', why: 'kind' });
  assert.deepEqual(CALL({ ...gone.moved, thread: null }), { at: 'thread', why: 'kind' });
});
