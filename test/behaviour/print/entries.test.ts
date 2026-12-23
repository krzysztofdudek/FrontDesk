import assert from 'node:assert/strict';
import test from 'node:test';
import { missingIn, right, unseen, without, type Entry, type Known } from '../../../src/print/domain/known.ts';
import { later } from '../../../src/shared/domain/moment.ts';

const [STEP, DAY] = [20_000, 86_400_000];
const START = '2031-03-10T09:00:00.000Z';
const at = (steps: number) => later(START, steps * STEP);
const entry = (print: string, since: number, until: number | null, more: Partial<Entry> = {}): Entry => ({ print, since: at(since), until: until === null ? null : at(until), days: 0, joined: false, silent: false, ...more });
const knownWith = (more: Partial<Known>): Known => ({ ...unseen({ low: START, high: START }), checked: START, shown: ['1:good'], day: '2031-03-10', ...more });
const looked = (one: Known, when: string) => right(one, when, '1:good', () => false);

test('when entries are too many the two that lie closest become one, which stays as long as the younger, and all others stay as they are', () => {
  for (const [closest, ages] of [[40, [29, 3]], [0, [3, 29]], [99, [29, 3]]] as const) {
    let steps = 0;
    const all = Array.from({ length: 101 }, (_, index) => { steps += index === closest + 1 ? 2 : 10; return entry(`1:${index}`, steps, steps + 1, { days: index === closest ? ages[0] : index === closest + 1 ? ages[1] : 7 }); });
    const [one, other] = [all[closest] as Entry, all[closest + 1] as Entry];
    const { differed } = looked(knownWith({ differed: all }), at(steps + 5));
    assert.deepEqual(differed, [...all.slice(0, closest), { ...other, since: one.since, days: 3, joined: true }, ...all.slice(closest + 2)], `${closest}`);
  }
});

test('an entry that is still open does not grow old, and stays for 30 days of looking after its end', () => {
  let one = knownWith({ differed: [entry('1:open', 0, null, { days: 0 }), entry('1:ended', 0, 1)] });
  one = { ...one, unsure: null };
  for (let day = 1; day <= 29; day += 1) one = looked({ ...one, differed: one.differed.map((each) => (each.print === '1:open' ? { ...each, until: null } : each)) }, later(START, day * DAY));
  assert.deepEqual(one.differed.map(({ print, days }) => [print, days]), [['1:open', 0], ['1:ended', 29]]);
  for (let day = 30; day <= 58; day += 1) one = looked(one, later(START, day * DAY));
  assert.deepEqual(one.differed.map(({ print, days }) => [print, days]), [['1:open', 29]]);
});

test('what the file for Minions says is missing only when no entry covers all of it', () => {
  const [open, ended, joined] = [entry('1:a', 10, null), entry('1:b', 10, 20), entry('1:c', 10, 20, { joined: true })];
  for (const [has, print, since, until, isMissing] of [
    [open, '1:a', 10, null, false], [open, '1:a', 10, 30, false], [open, '1:a', 9, null, true], [open, '1:x', 10, null, true],
    [ended, '1:b', 10, 20, false], [ended, '1:b', 12, 15, false], [ended, '1:b', 10, 21, true], [ended, '1:b', 9, 20, true], [ended, '1:x', 10, 20, true],
    [ended, '1:b', 10, null, false], [ended, '1:b', 20, null, true], [ended, '1:b', 25, null, true],
    [joined, '1:x', 10, 20, false], [joined, '1:x', 10, 21, true], [joined, '1:x', 9, 20, true],
  ] as const) {
    const lost = { print, since: at(since), until: until === null ? null : at(until) };
    assert.deepEqual(missingIn(knownWith({ differed: [has] }), [lost]), isMissing ? [{ ...lost, days: 0, joined: false, silent: false }] : [], JSON.stringify([has, lost]));
  }
});

test('a strange page of the look before is forgotten when this computer gets exactly that version, and not with another', () => {
  const one = knownWith({ unsure: { print: '1:strange', whole: true } });
  assert.equal(without(one, '1:strange').unsure, null);
  assert.deepEqual(without(one, '1:other').unsure, one.unsure);
});
