import assert from 'node:assert/strict';
import test from 'node:test';
import { missingIn, right, unseen, without, type Entry, type Known } from '../../../src/print/domain/known.ts';
import { later } from '../../../src/shared/domain/moment.ts';

const STEP = 20_000;
const START = '2031-03-10T09:00:00.000Z';
const at = (steps: number) => later(START, steps * STEP);
const entry = (print: string, since: number, until: number | null, more: Partial<Entry> = {}): Entry => ({ print, since: at(since), until: until === null ? null : at(until), joined: false, silent: false, ...more });
const knownWith = (more: Partial<Known>): Known => ({ ...unseen({ low: START, high: START }), checked: START, shown: ['1:good'], ...more });
const looked = (one: Known, when: string) => right(one, when, '1:good', () => false);

test('when entries are too many the two that lie closest become one, and all others stay as they are', () => {
  for (const closest of [40, 0, 99]) {
    let steps = 0;
    const all = Array.from({ length: 101 }, (_, index) => { steps += index === closest + 1 ? 2 : 10; return entry(`1:${index}`, steps, steps + 1); });
    const [one, other] = [all[closest] as Entry, all[closest + 1] as Entry];
    const { differed } = looked(knownWith({ differed: all }), at(steps + 5));
    assert.deepEqual(differed, [...all.slice(0, closest), { ...other, since: one.since, joined: true }, ...all.slice(closest + 2)], `${closest}`);
  }
});

test('of two that become one only what both of them were is said of it', () => {
  for (const [mine, theirs, both] of [[{ silent: true, held: true }, { silent: true, held: true }, { silent: true, held: true }], [{ silent: true, held: true }, { silent: true }, { silent: true }], [{ silent: true }, { silent: true, held: true }, { silent: true }], [{ silent: true, held: true }, {}, {}]] as const) {
    const all = Array.from({ length: 101 }, (_, index) => entry(`1:${index}`, index < 1 ? 7 : index * 10, index * 10 + 8, index === 0 ? mine : index === 1 ? theirs : {}));
    const { differed } = looked(knownWith({ differed: all }), at(1020));
    assert.deepEqual(differed[0], { ...entry('1:1', 7, 18, { joined: true }), ...both });
  }
});

test('what doubts.json says is missing only when no entry covers all of it', () => {
  const [open, ended, joined] = [entry('1:a', 10, null), entry('1:b', 10, 20), entry('1:c', 10, 20, { joined: true })];
  for (const [has, print, since, until, isMissing] of [
    [open, '1:a', 10, null, false], [open, '1:a', 10, 30, false], [open, '1:a', 9, null, true], [open, '1:x', 10, null, true],
    [ended, '1:b', 10, 20, false], [ended, '1:b', 12, 15, false], [ended, '1:b', 10, 21, true], [ended, '1:b', 9, 20, true], [ended, '1:x', 10, 20, true],
    [ended, '1:b', 10, null, false], [ended, '1:b', 20, null, true], [ended, '1:b', 25, null, true],
    [joined, '1:x', 10, 20, false], [joined, '1:x', 10, 21, true], [joined, '1:x', 9, 20, true],
  ] as const) {
    const lost = { print, since: at(since), until: until === null ? null : at(until) };
    assert.deepEqual(missingIn(knownWith({ differed: [has] }), [lost]), isMissing ? [{ ...lost, joined: false, silent: false }] : [], JSON.stringify([has, lost]));
  }
});

test('a strange page of the look before is forgotten when this computer gets exactly that version, and not with another', () => {
  const one = knownWith({ unsure: { print: '1:strange', whole: true } });
  assert.equal(without(one, '1:strange').unsure, null);
  assert.deepEqual(without(one, '1:other').unsure, one.unsure);
});
