import assert from 'node:assert/strict';
import test from 'node:test';
import { copyStands } from '../../../src/copies/domain/alarm.ts';
import { copiesIn, folderOf, heldAgainst, hourOf, isDue, shorter } from '../../../src/copies/domain/kept.ts';
import { readCopied } from '../../../src/people/forms/copied.ts';
import { copiedBy } from '../../../src/people/offers.ts';
import { DAY, HOUR, later, MINUTE } from '../../../src/shared/domain/moment.ts';
import whole from '../../saved/copies/copy/1.json' with { type: 'json' };

const NOW = '2031-03-14T06:00:00.000Z';
type Lines = Parameters<typeof heldAgainst>[0];
const copy = (day: number, more: Partial<Lines> = {}): Lines => ({ desk: 'attic', at: `2031-03-${day}T00:03:00.000Z`, went_back: null, parts: whole.parts as Lines['parts'], ...more });

test('a folder is a copy when its name is an hour as this program writes it, and nothing else is one', () => {
  const at = '2031-03-12T00:03:00.000Z';
  assert.deepEqual([folderOf(at), hourOf(folderOf(at))], ['2031-03-12T00-03-00.000Z', at]);
  for (const name of [at, `${folderOf(at)}.coming`, 'files', '2031-02-30T00-03-00.000Z', '2031-03-12', '', `x${folderOf(at)}`]) assert.equal(hourOf(name), null, name);
  assert.deepEqual(copiesIn(['files', '2031-03-12T00-03-00.000Z', '2031-03-13T00-02-00.000Z', '2031-03-14T00-02-00.000Z.coming']), ['2031-03-13T00:02:00.000Z', at]);
});

test('a copy is held against the last one of its desk since the same return, and the first after a return against the one to which the desk went back', () => {
  const back = { at: '2031-03-12T16:40:00.000Z', copy: copy(11).at };
  const [older, last, after] = [copy(11), copy(12), copy(13, { went_back: back })];
  assert.equal(heldAgainst(copy(14), []), null);
  assert.equal(heldAgainst(copy(14), [last, older]), last);
  assert.equal(heldAgainst(copy(14, { went_back: back }), [last, older]), older, 'not against what came after the copy to which it went back');
  assert.equal(heldAgainst(copy(14, { went_back: back }), [after, last, older]), after);
  assert.equal(heldAgainst(copy(14, { went_back: back }), [last]), null, 'that one lies here no more');
  assert.equal(heldAgainst(copy(14, { went_back: { ...back, at: '2031-03-13T16:40:00.000Z' } }), [after, last, older]), older, 'a second return to the same one');
  assert.equal(heldAgainst(copy(14, { desk: 'gable' }), [last]), null);
});

test('one line less in any journal is one too few, and the settings have none', () => {
  const less = (at: number, by: number) => copy(14, { parts: (whole.parts as Lines['parts']).map((one, n) => n === at && one.lines !== null ? { ...one, lines: one.lines + by } : one) });
  assert.deepEqual([0, 1, 2, 3].map((at) => [shorter(less(at, -1), copy(13)), shorter(less(at, 0), copy(13)), shorter(less(at, 1), copy(13))]), ['talk', 'answers', 'questions', 'people'].map((of) => [of, null, null]));
});

test('it is time once on each day of the clock of this computer, every hour after a failure, and with each look while only the desk does not answer', () => {
  const zone = 'Asia/Kathmandu';
  const due = (why: NonNullable<Parameters<typeof isDue>[0]>['why'] | undefined, tried: string, now: string, lies = true) => isDue(why === undefined ? null : { why, tried }, { now, zone, lies });
  /** Midnight there is at 18:15. */
  const [before, after] = ['2031-03-14T18:14:59.000Z', '2031-03-14T18:15:00.000Z'];
  assert.deepEqual([due(undefined, '', NOW), due(null, NOW, before), due(null, NOW, after), due(null, after, later(after, 23 * HOUR)), due(null, NOW, before, false)], [true, false, true, false, true]);
  assert.deepEqual([due('changes', NOW, later(NOW, HOUR - 1)), due('changes', NOW, later(NOW, HOUR)), due('no-desk', NOW, NOW), due('no-folder', NOW, later(NOW, -1))], [false, true, true, true]);
  /** The clock was a year ahead when the last one held. */
  assert.equal(due(null, later(NOW, 365 * DAY), NOW), true);
});

test('the desk speaks of an old copy after 50 hours, after two hours of being up, and of none 50 hours after it began to wait', () => {
  const says = (copied: string | null, waited: number, awake = waited) => { const came = copyStands({ copied, begun: later(NOW, -waited), waited, awake, now: NOW }); return 'since' in came ? [came.is, came.since] : came.is; };
  const old = later(NOW, -50 * HOUR - 1);
  assert.deepEqual([says(later(NOW, -50 * HOUR), 9 * DAY), says(old, 2 * HOUR), says(old, 2 * HOUR - 1), says(old, 9 * DAY, HOUR)], ['fine', ['old', old], 'soon', 'soon']);
  assert.deepEqual([says(null, 50 * HOUR), says(null, 50 * HOUR + 1)], ['soon', ['none', later(NOW, -50 * HOUR - 1)]]);
  /** An hour that is still to come was never right. */
  assert.deepEqual([says(later(NOW, 5 * MINUTE), 9 * DAY), says(later(NOW, 6 * MINUTE), 9 * DAY), says(later(NOW, 6 * MINUTE), HOUR)], ['fine', ['none', later(NOW, -9 * DAY)], 'soon']);
});

test('whatever a computer is called, the desk can read what it wrote down of a copy there', () => {
  const said = { tried: NOW, held: true, copied: later(NOW, -MINUTE), where: '/srv/copies/front-desk' };
  for (const [name, there] of [['Studio', 'Studio'], ['Hanna\'s mini 2', 'Hanna-s-mini-2'], ['.\u2026', '-'], ['...', 'other'], ['\u0141\u00f3d\u017a', '\u0141\u00f3d\u017a']] as const) assert.deepEqual(readCopied(copiedBy(name, said))?.where.replace(/^-:/, 'other:'), `${there.replace(/^-$/, 'other')}:/srv/copies/front-desk`, name);
  assert.deepEqual(readCopied(copiedBy('Studio', { ...said, copied: null, held: false })), { form: 1, ...said, copied: null, held: false, where: 'Studio:/srv/copies/front-desk' });
  /** The clock of the desk was set back since that copy. */
  assert.equal(readCopied(copiedBy('Studio', { ...said, copied: later(NOW, HOUR) }))?.tried, later(NOW, HOUR));
});
