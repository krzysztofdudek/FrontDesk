import assert from 'node:assert/strict';
import test from 'node:test';
import { readDoubts } from '../../../src/print/forms/doubts.ts';
import { readList } from '../../../src/print/forms/list.ts';
import { readLine, writeLine } from '../../../src/print/forms/prints.ts';

const AT = '2031-03-10T09:00:00.000Z';
/** Whatever may stand where something else belongs. */
const WRONG = [undefined, null, 1, 'x', true, {}, [], [null], [1], ['x']];
/** The same thing with one field wrong, for each field and each wrong value that is no right one there. */
const spoiled = (right: Readonly<Record<string, unknown>>, allowed: Readonly<Record<string, readonly unknown[]>> = {}) =>
  Object.keys(right).flatMap((field) => WRONG.filter((wrong) => !(allowed[field] ?? []).some((one) => JSON.stringify(one) === JSON.stringify(wrong))).map((wrong) => ({ ...right, [field]: wrong })));

const DIFFERENCE = { print: '1:a', since: AT, until: AT };
const COMPARED = { page: 'https://attic.hanna.example', checked: AT, differed: [DIFFERENCE] };

test('a doubts.json with anything wrong in it is damaged, and is refused by that name', () => {
  const read = (said: unknown) => readDoubts(JSON.stringify(said));
  assert.deepEqual(read({ form: 1, pages: [COMPARED, { ...COMPARED, checked: null, differed: [{ ...DIFFERENCE, until: null }] }] }).ok, true);
  const pages = [...WRONG.filter((one) => one !== undefined), ...spoiled(COMPARED, { page: ['x'], checked: [null], differed: [[]] }), ...spoiled(DIFFERENCE, { print: ['x'], until: [null] }).map((one) => ({ ...COMPARED, differed: [one] }))];
  for (const damaged of [...pages.map((one) => ({ form: 1, pages: [COMPARED, one] })), ...spoiled({ form: 1, pages: [COMPARED] }, { form: [1], pages: [[]] }), ...WRONG.slice(1)]) {
    assert.deepEqual(read(damaged), { ok: false, refused: 'damaged-doubts' }, JSON.stringify(damaged));
  }
  assert.deepEqual(read({ form: 1, alone: AT, pages: [] }), { ok: true, value: { alone: AT, again: null, pages: [] } });
  const again = { version: '1.0.0', print: '1:a' };
  assert.deepEqual(read({ form: 1, again, pages: [COMPARED] }), { ok: true, value: { alone: null, again, pages: [COMPARED] } });
  for (const wrong of [...WRONG.slice(2), ...spoiled(again, { version: ['x'], print: ['x'] })]) assert.equal(read({ form: 1, again: wrong, pages: [COMPARED] }).ok, false, JSON.stringify(wrong));
  for (const damaged of [{ form: 1, alone: AT }, { form: 1, alone: AT, pages: [COMPARED] }, ...WRONG.slice(2).map((alone) => ({ form: 1, alone, pages: [] }))]) assert.equal(read(damaged).ok, false, JSON.stringify(damaged));
});

test('a line of the journal with anything wrong in it is damaged, and is refused by that name', () => {
  const HOUR = { at: AT, passed: 5 };
  const ENTRY = { ...DIFFERENCE, days: 1, joined: false, silent: false };
  const PAGE = { kind: 'page', at: AT, page: 'x', low: AT, high: AT, checked: AT, shown: ['1:a'], day: '2031-03-10', unsure: { print: '1:a', whole: true }, differed: [ENTRY] };
  const others = [
    { kind: 'first-start', at: AT, high: AT }, { kind: 'clock', ...HOUR }, { kind: 'version', at: AT, version: 'x', network: 'x', print: 'x' },
    { kind: 'right', ...HOUR, page: 'x', print: 'x' }, { kind: 'unsure', ...HOUR, page: 'x', print: 'x', whole: true }, { kind: 'differs', ...HOUR, page: 'x', print: 'x', silent: true },
  ];
  const lines = [...others, PAGE];
  const read = (said: unknown) => readLine(JSON.stringify(said));
  for (const line of others) assert.deepEqual(read({ form: 1, ...line }), { ok: true, value: line });
  assert.equal(read({ form: 1, ...PAGE }).ok, true);
  const texts = Object.fromEntries(['version', 'network', 'page', 'print'].map((field) => [field, ['x']]));
  const allowed = { ...texts, form: [1], passed: [1], whole: [true], silent: [true], joined: [true], days: [1], checked: [null], day: [null, 'x'], shown: [[], ['x']], unsure: [null], differed: [[]], until: [null] };
  const damaged = [
    ...lines.flatMap((line) => spoiled({ form: 1, ...line }, allowed)),
    ...spoiled(ENTRY, allowed).map((one) => ({ form: 1, ...PAGE, differed: [ENTRY, one] })),
    ...spoiled(PAGE.unsure, allowed).map((unsure) => ({ form: 1, ...PAGE, unsure })),
    ...WRONG.slice(1),
  ];
  for (const one of damaged) assert.deepEqual(read(one), { ok: false, refused: 'damaged-line' }, JSON.stringify(one));
});

test('a page is written with the two fields that versions up to 0.1.2 need to read it, and what they counted there is passed over', () => {
  const ENTRY = { ...DIFFERENCE, joined: false, silent: false };
  const PAGE = { kind: 'page', at: AT, page: 'x', low: AT, high: AT, checked: AT, shown: ['1:a'], unsure: null, differed: [ENTRY] } as const;
  assert.deepEqual(JSON.parse(writeLine(PAGE)), { form: 1, ...PAGE, day: null, differed: [{ ...ENTRY, days: 0 }] });
  for (const [day, days] of [[null, 0], ['2031-03-10', 29]]) assert.deepEqual(readLine(JSON.stringify({ form: 1, ...PAGE, day, differed: [{ ...ENTRY, days }] })), { ok: true, value: PAGE });
});

test('what was held against our own files says so in a field more, which versions up to 0.1.2 pass over, and nothing else is taken for it', () => {
  const ENTRY = { ...DIFFERENCE, joined: false, silent: true };
  const PAGE = { kind: 'page', at: AT, page: 'x', low: AT, high: AT, checked: AT, shown: ['1:a'], unsure: null, differed: [ENTRY] } as const;
  const held = { ...PAGE, differed: [{ ...ENTRY, held: true }] };
  assert.deepEqual(JSON.parse(writeLine(held)), { form: 1, ...PAGE, day: null, differed: [{ ...ENTRY, held: true, days: 0 }] });
  assert.deepEqual(readLine(writeLine(held)), { ok: true, value: held });
  for (const wrong of [undefined, null, 1, 'x', false, {}]) assert.deepEqual(readLine(JSON.stringify({ form: 1, ...PAGE, day: null, differed: [{ ...ENTRY, days: 0, held: wrong }] })), { ok: true, value: PAGE }, JSON.stringify(wrong));
});

test('a list with anything wrong in it is no list', () => {
  const list = { form: 1, version: '1.0.0', files: ['/', '/start.js'] };
  assert.deepEqual(readList(JSON.stringify(list)), { ok: true, value: { version: '1.0.0', files: ['/', '/start.js'] } });
  for (const bad of [...spoiled(list, { form: [1], version: ['x'], files: [[]] }), { ...list, files: ['/', 1] }, { ...list, files: ['/', '@elsewhere.example/x'] }, { ...list, files: ['/', '/'] }, ...WRONG.slice(1)]) {
    assert.deepEqual(readList(JSON.stringify(bad)), { ok: false, refused: 'no-list' }, JSON.stringify(bad));
  }
});
