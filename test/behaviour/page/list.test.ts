import assert from 'node:assert/strict';
import test from 'node:test';
import type { Device } from '../../../sim/page.ts';
import { ASKS, clock, ROW } from '../../../sim/worlds/hanna-asks.ts';
import { go, open } from '../../../sim/worlds/hanna-page.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';

const EACH: Device[] = ['phone', 'computer'];
const rows = (page: ReturnType<typeof reach>) => page.buttons().filter(({ act }) => act === 'open').map(({ value }) => value);

test('#list: it holds what waits in the order of the desk, then what was put off; the card, the list and the title give one number', () => {
  for (const device of EACH) {
    const page = reach('list', device);
    assert.ok(page.says('6 questions wait'));
    assert.equal(page.title(), '(6) Front Desk');
    assert.deepEqual([rows(page)[0], rows(page).at(-1)], [ROW.returns, ROW.label]);
    assert.ok(page.says('until tomorrow, 7:00') && page.says('until 18:00'));
    assert.deepEqual(page.all().filter(({ look }) => look === 'whose').map(({ children }) => children), [['Halden'], ['Halden']], 'only a question of another area says whose it is');
    page.press('Which list of carriers is the right one?');
    assert.equal(page.state.open.id, ROW.halden);
  }
});

test('#list: Escape and the button above lead back to the question that stood open', () => {
  for (const device of EACH) {
    const page = reach('list', device);
    page.key('Escape');
    assert.deepEqual([page.state.list, page.state.open.id], [false, ROW.returns]);
    page.press('list');
    page.press('unlist');
    assert.deepEqual([page.state.list, page.state.open.id], [false, ROW.returns]);
  }
});

test('the arrows above a question and those of the keys go round through all that waits', () => {
  const page = go(open({ who: 'omar', device: 'computer' }), ROW.returns);
  const at = () => page.state.open.id;
  page.press('Next question');
  assert.equal(at(), ROW.merge);
  page.key('ArrowRight');
  page.key('ArrowRight');
  assert.equal(at(), ROW.returns);
  page.key('ArrowLeft');
  assert.equal(at(), ROW.label);
  page.press('Previous question');
  assert.ok(page.says('2 of 3'));
});

test('#board-list-other: what waits for somebody else stands last and is in no number', () => {
  for (const device of EACH) {
    const page = reach('board-list-other', device);
    assert.ok(page.says('5 questions wait') && page.says('waits for Omar Lind'));
    assert.equal(rows(page).at(-1), ROW.returns);
  }
});

test('#put-off-by-other: it stays in its place, says who put it off, and can be answered', () => {
  for (const device of EACH) {
    const page = reach('put-off-by-other', device);
    assert.ok(page.says('Omar Lind') && page.says('18:00'));
    page.press('30 days');
    assert.equal(page.desk.sent[0]?.do, 'answer');
  }
});

test('#board-unknown, #board-print, #newer-form: what cannot be shown is told with its project, for an agent to copy, and nobody can answer it', () => {
  for (const device of EACH) for (const [name, says] of [['board-unknown', 'Returns portal asks something this page cannot show, since 10:31.'], ['board-print', 'Returns portal'], ['newer-form', 'Returns portal']] as const) {
    const page = reach(name, device);
    assert.ok(page.says(says), name);
    assert.ok(page.says('questions wait'), 'the others are still there');
    page.press('Copy for an agent');
    assert.match(page.copied ?? '', /^front-desk /);
    assert.deepEqual(page.desk.sent, []);
  }
});

test('a question that waits for half an answer of the desk is told as one that cannot be shown, whatever is missing', () => {
  const lacks: [string, (item: any) => void][] = [
    ['its kind', (item) => { delete item.kind; }], ['its print', (item) => { delete item.print; }], ['for whom it is', (item) => { delete item.for; }],
    ['its text', (item) => { delete item.shown.text; }], ['its files', (item) => { item.shown.files = null; }], ['all that is shown', (item) => { item.shown = undefined; }],
  ];
  for (const [what, take] of lacks) {
    const page = open({ who: 'omar', device: 'computer' }, (given) => { const item = ASKS.money(); take(item); given.waits.push(item); });
    assert.ok(page.says('this page cannot show') || page.says('One more cannot be shown here'), `${what}\n${page.lines().join('\n')}`);
    assert.ok(!rows(page).includes(ROW.money), what);
  }
});

test('a hour that has passed is told as passed', () => {
  const page = go(open({ who: 'omar', device: 'phone' }, (given) => { given.waits[0]!.shown.by = clock('10:30'); }), ROW.returns);
  assert.ok(page.says('was needed by 10:30'));
});
