import assert from 'node:assert/strict';
import test from 'node:test';
import type { Drawn, Page } from '../../../sim/page.ts';
import type { Written } from '../../../sim/things/engine-room.ts';
import { room, toComputers } from '../../../sim/worlds/computers-states.ts';
import { byPerson, byProgram, computers, group, job, run, today } from '../../../sim/worlds/hanna-computers.ts';
import { clock } from '../../../sim/worlds/hanna-asks.ts';
import { open } from '../../../sim/worlds/hanna-page.ts';
import { present } from '../../../src/computers/domain/present.ts';
import { readStatus } from '../../../src/computers/forms/status.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';
import first from '../../saved/computers/status/1.json' with { type: 'json' };
import lacks from '../../saved/computers/status/A job that lacks a program.json' with { type: 'json' };
import nobody from '../../saved/computers/status/A job that nobody can take.json' with { type: 'json' };
import drags from '../../saved/computers/status/A job that starts and one that drags.json' with { type: 'json' };
import minute from '../../saved/computers/status/An ordinary minute.json' with { type: 'json' };
import reader from '../../saved/computers/status/A reader who may not steer and sees one area.json' with { type: 'json' };
import silent from '../../saved/computers/status/A silent computer and one short of memory.json' with { type: 'json' };
import transcribes from '../../saved/computers/status/A transcription and a trial of 0.4.0.json' with { type: 'json' };
import after from '../../saved/computers/status/After out.json' with { type: 'json' };
import held from '../../saved/computers/status/One computer out by a person and one by a program.json' with { type: 'json' };
import newer from '../../saved/computers/status/An ordinary minute of 0.3.1.json' with { type: 'json' };
import partOut from '../../saved/computers/status/One of two computers with one processor out.json' with { type: 'json' };
import oneHidden from '../../saved/computers/status/Two computers with one processor and one of them hidden.json' with { type: 'json' };
import pair from '../../saved/computers/status/Two computers with one processor.json' with { type: 'json' };
import todays from "../../saved/computers/status/Today's queue.json" with { type: 'json' };

const HANNA = { who: 'hanna', device: 'phone' } as const;
const opened = (change: (written: Written) => void = () => {}, before: (page: Page) => void = () => {}) => room(change, before)(HANNA);
const says = (page: Page, ...lines: string[]) => { for (const line of lines) assert.ok(page.lines().includes(line), `${line}\n--\n${page.lines().join('\n')}`); };
const saysNot = (page: Page, ...words: string[]) => { for (const one of words) assert.ok(!page.says(one), one); };
/** Only these groups, and nothing else that could speak. */
const only = (...groups: Written['groups']) => (written: Written) => Object.assign(written, { groups, waiting: [], waiting_hidden: 0, rented: null });
const waits = (...waiting: Written['waiting']) => (written: Written) => Object.assign(written, { groups: [], waiting, waiting_hidden: 0, rented: null });
const steers = (page: Page) => page.buttons().filter(({ act }) => ['pause', 'resume', 'rent'].includes(act ?? ''));
const asked = (page: Page) => page.machines!.asked.filter((one) => one.do);
const ASKING = 'Asking the computers…';

test('#computers: how each computer stands, what runs there, what waits and why, and which hour that was', () => {
  const page = reach('computers');
  says(page, 'Studio and Attic', '10 of 14 cores in use.', 'Pause both', 'Attic, 12 of about 14 min', 'Studio, 31 min, longer than usual', 'And 1 more, without a name here', 'Porch has been silent since 9:50.', 'Since 9:41. It needs a Mac, and none is free. A Mac cannot be rented.', 'Since 10:08. 2 ahead of it. It can run only on Studio.', 'Work from Engine Room at 10:42.');
  assert.deepEqual(steers(page).map(({ act, value }) => [act, value]), [['pause', 'Studio'], ['pause', 'Cellar'], ['rent', 'off']]);
});
test('#computers-paused: a pause is under way until the desk answers, says so only then, and is taken back', () => {
  const page = reach('computers');
  page.wayTo('slow');
  page.press('Pause both');
  says(page, ASKING, '10 of 14 cores in use.');
  assert.equal(page.button('Pause both').off, true);
  page.wayTo('open');
  page.event({ what: 'computers', of: { do: 'pause', group: 'Studio' }, given: page.machines!.take({ do: 'pause', group: 'Studio' }) });
  assert.deepEqual(page.lines(), reach('computers-paused').lines());
  says(page, 'Paused. What is running will finish. Nothing new starts.');
  saysNot(page, ASKING);
  page.press('Resume');
  says(page, '10 of 14 cores in use.');
});
test('#computers-held: what a program keeps says until when and why, and a person can pause it beside that', () => {
  const page = reach('computers-held');
  says(page, 'No new work until 11:15. “a recording is being transcribed”');
  page.press('Pause both');
  says(page, 'Paused. What is running will finish. Nothing new starts.', 'No new work until 11:15. “a recording is being transcribed”', 'Resume');
  says(opened(only(group(['Loft'], 'free', null, { held: byProgram('', null) }))), 'No new work for now.');
});
test('#computers-nobody, #computers-full: why no computer takes a job, what can pass first, three at the most and the others counted', () => {
  says(reach('computers-nobody'), 'Since 9:32. No computer can run it now.', 'Studio: paused. Attic: paused. Porch: silent. And 1 more.');
  says(reach('computers-full'), 'Since 10:22. 6 ahead of it. No computer can run it now.', 'Porch: silent. Garage: paused. Attic: not a Mac. And 4 more.');
  const because = (why: string, more: object = {}) => ({ on: 'Loft', why, program: null, ...more });
  const line = (reasons: object[], more: Record<string, unknown> = {}) => opened(waits(job('A', 'b', 'nobody-takes-work', 0, { reasons, ...more }))).lines();
  assert.deepEqual(line([]).slice(-4), ['A: b', 'No computer can run it now.', 'Areas', 'Work from Engine Room at 10:42.']);
  assert.deepEqual(line([because('system', { on: 'Shed' }), because('lacks', { program: 'swift' }), because('of-a-new-kind', { on: null })], { system: 'linux' }).at(-3), 'Shed: no Linux. Loft: swift is missing or too old. A computer of another area: another reason.');
  assert.equal(line([because('lacks')]).at(-3), 'Loft: another reason.');
  assert.equal(line([because('chip'), because('short-memory'), because('others-can', { on: 'Shed' }), because('cores', { on: 'Barn' })]).at(-3), 'Loft: low on memory. Shed: left free, because another one can do it. Barn: no room now. And 1 more.');
  assert.equal(line([because('chip'), because('gpu-busy', { on: 'Shed' })]).at(-3), 'Shed: its graphics card is busy. Loft: another kind of processor.');
  /** Every waiting job has reasons, and only here they are said. */
  saysNot(opened(waits(job('A', 'b', 'no-free-cores', 0, { reasons: [because('out')] }))), 'Loft');
});
test('every reason that Engine Room can give for a computer has words of its own, and what can pass stands before what stays', () => {
  const PASS = ['out', 'silent', 'just-back', 'docker', 'no-tools', 'old-version', 'on-battery', 'hot', 'short-disk', 'only-own-jobs', 'group-waits', 'cores', 'one-at-a-time', 'gpu-busy', 'short-memory', 'enough-of-others', 'enough-copies', 'only-landings', 'others-can', 'went-silent', 'needs-quiet', 'kept-for-another', 'busy-beside', 'looks-for-program', 'looks-for-card', 'code-on-its-way', 'with-its-pair', 'not-heard-yet'];
  const STAY = ['system', 'lacks', 'chip', 'memory', 'gpu', 'may-not-go', 'no-jobs', 'takes-no-others', 'lost-twice', 'rented-in-vain', 'over-the-limit', 'not-prepared'];
  const line = (...codes: string[]) => opened(waits(job('A', 'b', 'nobody-takes-work', 0, { system: 'linux', reasons: codes.map((why) => ({ on: why === 'chip' ? 'Shed' : 'Loft', why, program: why === 'lacks' ? 'swift' : null })) }))).lines().at(-3)!;
  const all = [...PASS, ...STAY].map((code) => line(code));
  assert.equal(new Set(all.map((one) => one.replace('Shed', 'Loft'))).size, all.length);
  for (const one of all) assert.ok(!one.includes('another reason'), one);
  for (const code of PASS) assert.ok(line('chip', code).startsWith('Loft: '), code);
  for (const code of STAY.filter((one) => one !== 'chip')) assert.ok(line('chip', code).startsWith('Shed: '), code);
  assert.deepEqual(['looks-for-card', 'just-back', 'only-own-jobs', 'went-silent', 'rented-in-vain', 'over-the-limit'].map((code) => line(code)), [
    'Loft: still looks whether it has a graphics card.', 'Loft: only just back, and takes new work after two minutes.', 'Loft: takes only its own work, for its disk is getting full.', 'Loft: fell silent twice with this job, so another one goes first.',
    'Loft: the second one rented for this job, and it could not run it either.', 'Loft: renting it for this job would cost more than the limit allows.',
  ]);
});
test('a job that waits for free cores says where the least is missing, and nothing where nobody said how many', () => {
  const cores = (on: string, needs: unknown, free: unknown, why = 'cores') => ({ on, why, program: null, needs_cores: needs, free_cores: free });
  const line = (reasons: object[], more: Record<string, unknown> = {}, why = 'no-free-cores') => opened(waits(job('A', 'b', why, 0, { reasons, ...more }))).lines().at(-3);
  assert.equal(line([cores('Loft', 8, 2), cores('Shed', 5, 4), cores('Barn', 6, 3)]), 'No computer has room for it now. Shed can give 4 more cores to jobs, and this one needs 5.');
  assert.equal(line([cores('Loft', 4, 1, 'busy-beside')], { not_rented: 'too-large' }), 'No computer has room for it now. Loft can give 1 more core to jobs, and this one needs 4. It needs a larger computer than the rented ones.');
  assert.equal(line([cores('Loft', 2, 0)], { on: 'Loft' }, 'one-computer-only'), 'It can run only on Loft. Loft can give no more cores to jobs now, and this one needs 2.');
  for (const reasons of [[], [cores('Loft', null, null)], [cores('Loft', undefined, undefined)], [cores('Loft', 4, null)], [cores('Loft', 2, 2)], [cores('Loft', 4, 1, 'out')]]) assert.equal(line(reasons), 'No computer has room for it now.', JSON.stringify(reasons));
  assert.equal(line([cores('Loft', 4, 1)], {}, 'no-free-memory'), 'It waits for free memory.');
});
test('a computer whose disk is getting full says that it takes only its own work, once', () => {
  const own = (names: string[], more: object = {}) => opened(only(group(names, 'works', null, { only_own_jobs: true, ...more })));
  says(own(['Loft']), 'Working', 'Taking only its own work: its disk is getting full.');
  says(own(['Loft', 'Barn']), 'Taking only their own work: a disk is getting full.');
  const full = own(['Loft'], { limits: ['short-disk'] });
  says(full, 'Taking less work than usual: the disk is full.');
  for (const page of [full, own(['Loft'], { only_own_jobs: false }), own(['Loft'], { only_own_jobs: null })]) saysNot(page, 'Taking only');
});
test('where only one of two is out, the card says which, the other goes on, and the button still pauses both', () => {
  const hold = (by: string, on: string[] | null, more: object = {}) => ({ by, why: null, until: null, on, ...more });
  const pair = (held: Written['groups'][number]['held'], state = 'works') => opened(only(group(['Loft', 'Barn'], 'works', null, { held, computers: [{ name: 'Loft', state: 'works', since: null }, { name: 'Barn', state, since: null }] })));
  const one = pair([hold('person', ['Barn'])], 'free');
  assert.deepEqual(one.lines().slice(3, 7), ['Loft and Barn', 'Working', 'Pause both', 'Barn is paused. What is running there will finish.']);
  says(pair([hold('program', ['Barn'], { why: 'a recording is being transcribed', until: clock('11:15') }), hold('program', ['Loft'])]), 'Barn gets no new work until 11:15. “a recording is being transcribed”', 'Loft gets no new work for now.', 'Working');
  says(pair([hold('person', [])]), 'A computer of another area is paused. What is running there will finish.', 'Pause both');
  for (const whole of [hold('person', null), { by: 'person', why: null, until: null }]) says(pair([whole]), 'Paused. What is running will finish. Nothing new starts.', 'Resume');
  /** Silent as well, it is not there, and neither is the word about it. */
  const gone = pair([hold('person', ['Barn'])], 'silent');
  says(gone, 'Loft', 'Working');
  saysNot(gone, 'Barn', 'paused');
  says(pair([hold('person', ['Loft'])], 'silent'), 'Barn is silent.', 'Loft is paused. What is running there will finish.');
  assert.deepEqual(steers(one).map(({ act, value }) => [act, value]), [['pause', 'Loft']]);
});
test('#computers-memory: since when a job waits stands first, for the reason may have begun later, and free memory is waited for where Engine Room says', () => {
  const page = reach('computers-memory');
  says(page, 'Since 10:08. 2 ahead of it. It waits for free memory on Studio.');
  page.machines!.written.waiting[2]!.on = null;
  page.watches();
  says(page, 'Since 10:08. 2 ahead of it. It waits for free memory.');
  Object.assign(page.machines!.written.waiting[2]!, { since: clock('23:50', -1), why: null });
  page.watches();
  says(page, 'Since yesterday, 23:50. 2 ahead of it.');
  Object.assign(page.machines!.written.waiting[2]!, { since: null, why: 'no-free-memory' });
  page.watches();
  says(page, '2 ahead of it. It waits for free memory.');
});
test('#computers-rent-off, #computers-rent-stopped, #computers-money: what is rented, what it costs, and why no more are rented, said once', () => {
  const off = reach('computers-rent-off');
  says(off, 'Rents nothing', '2 are finishing their work, then they go back.', 'Today $3.10 of $8.', '$41.20 of $60 a month used.');
  saysNot(off, 'At this rate');
  off.press('Rent computers');
  says(off, 'Rents when nothing here is free', 'At this rate the money lasts until 16:30.');
  says(reach('computers-rent-stopped'), 'No more are rented today: the money for one day is used up.');
  const month = reach('computers-money').lines().filter((line) => line.includes('is used up'));
  assert.deepEqual(month, ['The money for renting is used up.', 'None comes: the money for the month is used up.']);
  const rented = (change: object) => opened((written) => { Object.assign(written.rented as object, change); });
  says(rented({ limit_day: null, currency: null, works: 1 }), 'Today 3.10.', '41.20 of 60 a month used.', '1 rented computer works now.');
  says(rented({ limit_month: null }), 'Today $3.10 of $8.', '$41.20 used.');
  says(rented({ limit_day: null, limit_month: null }), 'Today $3.10.', '$41.20 used.');
  const unsaid = rented({ on: null, why_not_more: 'most-at-once' });
  says(unsaid, 'Engine Room does not say whether computers are rented.', '2 rented computers work now.');
  saysNot(unsaid, 'Rents', 'At this rate', 'No more');
  assert.ok(steers(unsaid).every(({ act }) => act !== 'rent'));
  for (const on of [true, false]) saysNot(rented({ on, works: null }), 'work now', 'works now', 'computers work', 'finishing', 'Nothing is being spent.');
  saysNot(rented({ spent_month: null, ends_at: clock('10:41') }), 'used', 'At this rate');
  /** A reason of renting without words counts as none, so that no code stands under the switch. */
  saysNot(rented({ why_not_more: 'of-a-new-kind' }), 'of-a-new-kind', 'No more', 'None comes');
});
test('#computers-money-renews: a used-up month names the day on which renting goes on, once, and no end that comes soon', () => {
  const page = reach('computers-money-renews');
  assert.deepEqual(page.lines().filter((line) => /used|22 /.test(line)), ['The money for renting is used up. Renting goes on from 22 January.', 'None comes: the money for the month is used up.', '$60 of $60 used.']);
  saysNot(page, 'ends soon');
  saysNot(opened((written) => { Object.assign(written.rented as object, { why_not_more: 'money-of-the-month' }); written.unusual = [{ what: 'money-ends', computer: null, since: null, ends: 'by-itself', who: null, why: null }]; }), 'ends soon', 'goes on from');
  for (const renews_at of [null, clock('9:00'), 'soon']) {
    const without = opened((written) => { Object.assign(written.rented as object, { why_not_more: 'money-of-the-month', spent_month: 60, renews_at }); });
    says(without, 'The money for renting is used up.', '$60 of $60 a month used.');
    saysNot(without, 'goes on from', 'starts anew');
  }
});
test('#computers-rent-renews: the card says on which day the money of the renting service starts anew', () => {
  says(reach('computers-rent-renews'), 'Today $3.10 of $8.', '$41.20 of $60 used. It starts anew on 22 January.');
  says(opened((written) => { Object.assign(written.rented as object, { on: false, why_not_more: 'money-of-the-month', renews_at: clock('0:00', 30) }); }), '$41.20 of $60 used. It starts anew on 22 January.');
});
test('#computers-unusual, #computers-passing: what needs a person goes to an agent, what passes does not, and nothing unknown is left out', () => {
  const page = reach('computers-unusual');
  says(page, 'Nothing can be rented since 9:05: the key, the account or the plan for renting needs a person.', 'Something unusual on Attic that this page has no words for. It needs a person.');
  page.press('copy-for-agent');
  assert.match(page.copied ?? '', /renting-stopped/);
  const passing = reach('computers-passing');
  says(passing, 'A computer of another area has been silent since 9:50. That usually passes by itself.', 'A job that could run elsewhere holds Studio, and another that can run only there waits.', 'The money for renting ends soon. Work then waits for the computers here.');
  assert.ok(!passing.has('Copy for an agent'));
  const odd = (one: object) => opened((written) => { written.unusual = [{ what: 'x', computer: null, since: null, ends: null, who: null, why: null, ...one }]; });
  says(odd({ why: 'The clock runs backwards' }), 'Something unusual that this page has no words for. Engine Room says: “The clock runs backwards”.');
  says(odd({ what: 'computer-silent', computer: 'Porch', ends: 'needs-a-person' }), 'Porch is silent. It needs a person.');
});
test('a silent computer is told once: on its card, or above the cards when it has none or when it needs a person', () => {
  const told = (computer: string, ends: string | null, change: (written: Written) => void = () => {}) => opened((written) => { written.unusual = [{ what: 'computer-silent', computer, since: clock('9:50'), ends, who: null, why: null }]; change(written); });
  const about = (page: Page) => page.lines().filter((line) => /ilent/.test(line));
  assert.deepEqual(about(told('Porch', 'by-itself')), ['Porch has been silent since 9:50.']);
  /** This card says only that it sees nothing of it. */
  const unseen = told('Gable', 'by-itself', only(group([], 'silent', null, { name: 'Gable', hidden: { jobs: 0, cores: 0, computers: 1 } })));
  says(unseen, 'Gable', 'It works for another area, so this page does not see what it is doing.');
  assert.deepEqual(about(unseen), ['Gable has been silent since 9:50. That usually passes by itself.']);
  const beside = told('Attic', 'by-itself', (written) => { written.groups = [written.groups[0]!]; written.groups[0]!.computers[1]!.state = 'silent'; });
  assert.deepEqual(about(beside), ['Attic is silent.']);
  assert.deepEqual(about(told('Gable', 'by-itself')), ['Gable has been silent since 9:50. That usually passes by itself.', 'Porch has been silent since 9:50.']);
  assert.deepEqual(about(told('Porch', 'needs-a-person'))[0], 'Porch has been silent since 9:50. It needs a person.');
  /** Its card says something else. */
  assert.deepEqual(about(told('Cellar', 'by-itself'))[0], 'Cellar has been silent since 9:50. That usually passes by itself.');
});
test('#computers-one-works: where one of two works, each job names its computer, the free one gets no sentence and a silent one does', () => {
  const page = reach('computers-one-works');
  assert.deepEqual(page.lines().slice(page.lines().indexOf('Studio and Attic')).slice(0, 7), ['Studio and Attic', '10 of 14 cores in use.', 'Pause both', 'In use 10Free 4', 'They share one processor, so pausing one pauses both.', 'Taking less work than usual: low on memory.', 'Garden planner: pictures for the page']);
  saysNot(page, 'Attic is');
  page.machines!.written.groups[0]!.computers[1]!.state = 'silent';
  page.watches();
  says(page, '10 of 14 cores in use.', 'Attic is silent.');
});
test('#computers-other-area: a computer of another area on the same processor stands on the card, and the button pauses all', () => {
  const page = reach('computers-other-area');
  says(page, 'A job that could run elsewhere holds a computer of another area, and another that can run only there waits.', 'Studio and Attic', 'Pause all', 'They share one processor with a computer of another area, so a pause stops that one too.');
  assert.ok(!page.has('Pause both'));
});
test('what concerns another area is told without a reason and without a name, in whole sentences', () => {
  const line = (more: object) => opened(waits(job('A', 'b', 'x', 0, { why: null, ...more }))).lines().slice(-4);
  assert.deepEqual(line({}).slice(1), ['A: b', 'Areas', 'Work from Engine Room at 10:42.']);
  assert.deepEqual(line({ ahead: 2 }), ['A: b', '2 ahead of it.', 'Areas', 'Work from Engine Room at 10:42.']);
  const told = (what: string, since: string | null = null) => opened((written) => { written.unusual = [{ what, computer: null, since, ends: null, who: null, why: null }]; });
  says(told('held-without-need'), 'A job that could run elsewhere holds a computer of another area, and another that can run only there waits.');
  says(told('computer-silent'), 'A computer of another area is silent.');
  says(told('of-a-new-kind'), 'Something unusual that this page has no words for.');
  for (const what of ['held-without-need', 'computer-silent', 'of-a-new-kind', 'renting-stopped', 'money-ends']) for (const word of ['null', 'undefined', '{', '“”']) saysNot(told(what), word);
});
test('#computers-silent: an old answer carries its hour, its jobs ran as long as they had then, and nothing can be touched', () => {
  const page = reach('computers-silent');
  says(page, 'Engine Room has been silent since 10:14. What the computers were doing then stands below. Nothing can be paused or resumed until it answers.', 'Attic, 12 of about 14 min');
  saysNot(page, 'Work from Engine Room');
  assert.ok(steers(page).length > 2 && steers(page).every(({ off }) => off === true));
  says(opened(() => {}, (one) => { one.machines!.take = () => ({ at: clock('10:42'), said: 'nothing', code: null, standing: null, silent: true, orders: [] }); }), 'Engine Room does not answer, so nobody knows what the computers are doing.');
});
test('#computers-act-unknown, #computers-act-lapsed: nothing is said to have worked or failed when nobody knows', () => {
  const unknown = reach('computers-act-unknown');
  says(unknown, 'Cannot tell whether it worked. The page asks again for a minute. What stands above is the last thing the computers said.', '10 of 14 cores in use.');
  const lapsed = reach('computers-act-lapsed');
  says(lapsed, 'The computers did not answer within a minute, so the request has ended. Nothing more will happen from it.');
  lapsed.machines!.becomes = null;
  lapsed.press('Try again');
  says(lapsed, 'Paused. What is running will finish. Nothing new starts.');
  assert.deepEqual(asked(lapsed).map((one) => one.do), ['pause', 'pause']);
  /** Nothing can be asked of a silent Engine Room, so nothing is offered. */
  const silent = reach('computers-act-lapsed');
  silent.machines!.since = clock('10:30');
  silent.watches();
  says(silent, 'The computers did not answer within a minute, so the request has ended. Nothing more will happen from it.');
  assert.ok(!silent.has('Try again'));
});
test('#computers-ended, #computers-newer: without an answer that this page can read no computer stands there', () => {
  const ended = reach('computers-ended');
  says(ended, 'Engine Room has ended the connection. This page no longer sees what the computers are doing.');
  saysNot(ended, 'Studio', 'Work from');
  ended.press('All right');
  assert.equal(ended.state.place, 'more');
  assert.ok(!ended.says('Computers'));
  assert.deepEqual(asked(ended), [{ do: 'seen' }]);
  const newer = reach('computers-newer');
  says(newer, 'Engine Room runs a newer version than this page understands, so this page does not say what the computers are doing. The page needs an update.');
  saysNot(newer, 'Studio');
  says(opened(() => {}, (page) => { Object.assign(page.machines!, { said: 'refused', code: 'some-day' }); }), 'Engine Room does not tell this page how the computers stand: “some-day”.');
});
test('#computers-none, #computers-first: without settings no word of computers, and with one computer no empty lists but the queue, which always stands there', () => {
  assert.ok(!reach('computers-none').lines().some((line) => /omputers$/.test(line)));
  assert.deepEqual(reach('computers-first').lines().slice(-9), ['Cellar', '0 of 4 cores in use.', 'Pause', 'In use 0Free 4', 'Settings', 'Waits for a computer', 'Nothing waits.', 'Areas', 'Work from Engine Room at 10:42.']);
  const omar = open({ who: 'omar', device: 'phone' });
  omar.press('More');
  assert.ok(!omar.lines().includes('Computers'));
  omar.event({ what: 'press', act: 'go', value: 'computers' });
  assert.deepEqual([omar.wanted.filter(({ want }) => want === 'computers'), omar.state.place], [[], 'more']);
});

test('the queue stands in its place whether something waits or not, and while Engine Room is silent it says nothing of now', () => {
  const page = opened(waits());
  const queue = () => { const lines = page.lines(); return lines.slice(lines.indexOf('Waits for a computer') + 1, lines.indexOf('Areas')); };
  const turns = (change: (written: Written) => void) => { change(page.machines!.written); page.watches(); };
  assert.deepEqual(queue(), ['Nothing waits.']);
  turns((written) => { written.waiting = [job('A', 'b', 'no-free-cores', 0)]; });
  assert.deepEqual(queue(), ['A: b', 'No computer has room for it now.']);
  turns((written) => { Object.assign(written, { waiting: [], waiting_hidden: 2 }); });
  assert.deepEqual(queue(), ['And 2 more, without a name here']);
  turns((written) => { written.waiting_hidden = 0; });
  assert.deepEqual(queue(), ['Nothing waits.']);
  const silentSince = (change: (written: Written) => void) => opened(change, (one) => { one.machines!.since = clock('10:14'); });
  says(silentSince(waits(job('A', 'b', 'no-free-cores', 0))), 'A: b');
  const silent = silentSince(waits());
  says(silent, 'Nothing waited then.');
  saysNot(silent, 'Nothing waits');
});

test('two touches before the page is drawn anew ask for one pause', () => {
  const page = opened();
  page.wayTo('slow');
  for (let n = 0; n < 2; n += 1) page.event({ what: 'press', act: 'pause', value: 'Studio' });
  assert.equal(page.wanted.filter(({ want, what }) => want === 'computers' && what.do === 'pause').length, 1);
});
test('where nobody says whether something holds a computer, the page says so, and offers no button that rests on it', () => {
  const unsaid = 'Engine Room does not say whether new work starts here.';
  const page = opened(only(group(['Loft'], 'free', null, { held: null }), group(['Barn'], 'works', null, { held: null }), group(['Shed'], 'free', null)));
  assert.deepEqual(page.lines().slice(3, 12), ['Loft', unsaid, 'Settings', 'Barn', 'Working', unsaid, 'Settings', 'Shed', 'Free']);
  assert.deepEqual(steers(page).map(({ value }) => value), ['Shed']);
});
test('a computer whose name the command would read as an option stands there without a button', () => {
  const page = opened(only(group(['--all'], 'free', null), group(['Shed'], 'free', null)));
  says(page, '--all');
  assert.deepEqual(steers(page).map(({ value }) => value), ['Shed']);
});
test('everything that holds a computer is said, and not only the first', () => {
  const page = opened(only(group(['Loft'], 'free', null, { held: [...byProgram('the disk is being checked', null), ...byPerson(), ...byProgram('a recording is being transcribed', clock('11:15'))] })));
  says(page, 'Paused. What is running will finish. Nothing new starts.', 'No new work for now. “the disk is being checked”', 'No new work until 11:15. “a recording is being transcribed”');
});
test('a code is looked up among the codes alone, whatever else has a sentence here', () => {
  const words = ['work', 'ends', 'nothing', 'month', 'certain', 'justOne', 'title', 'renting', 'landings', 'single', 'toString', 'constructor'];
  for (const code of words) {
    const page = opened((written) => { Object.assign(written.groups[0]!, { limits: [code] }); written.waiting = [job('A', 'b', code, 0, { not_rented: code })]; Object.assign(written.rented!, { why_not_more: code }); });
    assert.equal(page.lines().join(' ').split(`This page has no words for “${code}”.`).length, 4, code);
  }
});
test('a state of a job that nobody here knows stands there as it came', () => {
  const page = opened(only(group(['Loft'], 'works', null, { runs: [run('Loft', 'A', 'b', 3, 9, 'naps')] })));
  says(page, 'A: b', '3 of about 9 min', 'This page has no words for “naps”.');
});
test('without a word that this page may steer there is no button and no switch', () => {
  const page = opened((written) => { written.may_steer = false; });
  assert.deepEqual(steers(page), []);
  says(page, 'Studio and Attic', 'Rents when nothing here is free');
});
test('the one button of several computers names their group and never one of them, whichever of them is out', () => {
  const out = (on: string[] | null) => [{ by: 'person', why: null, until: null, on }];
  for (const [held, does] of [[[], 'pause'], [out(['Barn']), 'pause'], [out(null), 'resume']] as const) {
    const page = opened(only(group(['Loft', 'Barn'], 'free', null, { name: 'Desk', held: [...held] })));
    assert.deepEqual(steers(page).map(({ act, value }) => [act, value]), [[does, 'Desk']]);
    page.pressNow(steers(page)[0]!);
    assert.deepEqual(asked(page), [{ do: does, group: 'Desk' }]);
  }
});
test('a refusal stands with its reason, a code without words with the code, and what is done without a trace is neither', () => {
  const after = (becomes: { became: string; code?: string }) => { const page = opened(); page.machines!.becomes = becomes; page.press('Pause both'); return page; };
  says(after({ became: 'turned-down', code: 'may-not-steer' }), 'Engine Room refused it: this page may look and may not change anything.');
  says(after({ became: 'turned-down', code: 'the disk is full, so the order could not be kept' }), 'Engine Room refused it: “the disk is full, so the order could not be kept”.');
  says(after({ became: 'turned-down', code: 'not-on-a-sunday' }), 'Engine Room refused it: “not-on-a-sunday”.');
  for (const [became, words] of [['taken', 'Engine Room says that it is done, though what stands above does not show it.'], ['still-held', 'Engine Room answered, and something still holds it. Nothing new starts here for now.']] as const) { says(after({ became }), words); assert.ok(!after({ became }).has('Try again')); }
  says(after({ became: 'of-a-new-kind' }), 'This page has no words for “of-a-new-kind”.');
  const rent = opened();
  rent.machines!.becomes = { became: 'nobody-knows' };
  rent.press('Rent computers');
  says(rent, 'Rents when nothing here is free', 'Cannot tell whether it worked. The page asks again for a minute. What stands above is the last thing the computers said.');
});
test('a pause whose computer is gone meanwhile still says what became of it', () => {
  const page = opened();
  page.machines!.becomes = { became: 'turned-down', code: 'unknown-group' };
  page.press('Pause both');
  page.machines!.written.groups.shift();
  page.watches();
  says(page, 'What you asked for Studio: Engine Room refused it: it does not know this computer any more.');
});
test('when nobody answered the pause at all, the page says so, and its button works again', () => {
  const page = opened();
  page.wayTo('cut');
  page.press('Pause both');
  assert.equal(page.state.toast.name, 'cannotTell');
  saysNot(page, ASKING);
  assert.notEqual(page.button('Pause both').off, true);
});
test('a pause that also stops a computer of another area says so before the touch', () => {
  const [one, two] = [{ jobs: 1, cores: 2, computers: 1 }, { jobs: 1, cores: 2, computers: 2 }];
  const page = opened(only(group(['Loft'], 'free', null, { hidden: one }), group(['Barn', 'Shed'], 'free', null, { hidden: two }), group([], 'free', null, { name: 'Gable', hidden: one })));
  says(page, 'It shares one processor with a computer of another area, so a pause stops that one too.', 'They share one processor with 2 computers of another area, so a pause stops them too.');
  /** Of one that only counts the card says already that it is of another area. */
  says(page, 'Gable', 'It works for another area, so this page does not see what it is doing.');
  saysNot(page, 'A pause stops');
  assert.deepEqual(steers(page).map(({ children, value }) => [children[0], value]), [['Pause both', 'Loft'], ['Pause all', 'Barn'], ['Pause', 'Gable']]);
});
test('what may not be seen is only counted, however often it stands there, and no row is known by its name', () => {
  const hidden = { jobs: 1, cores: 1, computers: 1 };
  const nameless = () => group([], 'free', null, { held: null, limits: null, hidden });
  const page = opened(only(nameless(), group(['Loft'], 'free', null), nameless(), group(['Loft'], 'works', null), nameless()));
  says(page, 'And 3 more computers, without a name here');
  const keys = page.all().map(({ key }) => key).filter((key) => key?.startsWith('computers '));
  assert.deepEqual(keys, ['computers card 0', 'computers card 1']);
  page.press('More');
  const all = opened(only(nameless()));
  says(all, 'And 1 more computer, without a name here');
  assert.deepEqual(steers(all), []);
  all.press('More');
  says(all, 'And 1 more computer, without a name here');
  /** A job without any name is one of those. */
  says(opened(only(group(['Loft'], 'works', null, { hidden, runs: [{ ...run('Loft', 'x', 'y', 1, 1), project: null, title: null }] }))), 'And 2 more, without a name here');
});
test('of computers that share a processor each says how it stands, when they do not stand alike', () => {
  const pair = (one: string, other: string, since: (string | null)[] = [null, null]) => opened(only(group(['Loft', 'Barn'], '', null, { computers: [{ name: 'Loft', state: one, since: since[0]! }, { name: 'Barn', state: other, since: since[1]! }] })));
  says(pair('works', 'silent'), 'Working', 'Barn is silent.');
  says(pair('silent', 'free'), 'Free', 'Loft is silent.');
  assert.deepEqual(pair('free', 'works').lines().slice(3, 7), ['Loft and Barn', 'Working', 'Pause both', 'They share one processor, so pausing one pauses both.']);
  says(pair('works', null as never), 'Working', 'Engine Room does not say how Barn stands.');
  says(pair('silent', 'silent', [clock('9:00'), clock('9:30')]), 'Silent since 9:30. It may be asleep.');
  says(pair('silent', 'silent', [clock('9:00'), null]), 'Silent. It may be asleep.');
  says(pair('asleep', 'asleep', [clock('9:00'), clock('9:00')]), 'Asleep since 9:00.');
  says(pair('dreams', 'dreams'), 'This page has no words for “dreams”.');
  assert.deepEqual(steers(pair('silent', 'silent')), []);
});
test('what a person took out and what does not answer is not there: no card, no note, no name, no count and nothing to resume, until it answers', () => {
  for (const state of ['silent', 'asleep']) {
    const page = opened((written) => {
      Object.assign(written.groups[1]!, { held: byPerson(), computers: [{ name: 'Cellar', state, since: clock('9:00') }] });
      written.unusual = ['computer-silent', 'held-without-need', 'of-a-new-kind'].map((what) => ({ what, computer: 'Cellar', since: clock('9:00'), ends: 'needs-a-person', who: null, why: null }));
      written.waiting.push(job('Garden planner', 'all tests', 'nobody-takes-work', 3, { reasons: [{ on: 'Cellar', why: 'out', program: null }, { on: 'Porch', why: 'silent', program: null }] }));
    });
    for (const line of page.everything()) assert.doesNotMatch(line, /Cellar|Resume|unusual|more computer|holds/, state);
    says(page, '3 ahead of it. No computer can run it now.', 'Porch: silent.', 'Studio and Attic', 'Porch has been silent since 9:50.');
    assert.deepEqual(steers(page).map(({ value }) => value), ['Studio', 'off']);
    page.press('More');
    says(page, 'Studio, Attic and Porch');
    page.event({ what: 'press', act: 'go', value: 'computers' });
    page.machines!.written.groups[1]!.computers[0]!.state = 'free';
    page.watches();
    says(page, 'Cellar', 'Paused. What is running will finish. Nothing new starts.', 'Resume');
  }
  /** What a program holds, or nobody, stands there silent as ever. */
  for (const held of [byProgram('the disk is being checked', null), [], null]) says(opened(only(group(['Loft'], 'silent', null, { held }))), 'Loft', 'Silent. It may be asleep.');
  const none = opened(only(group(['Loft'], 'silent', null, { held: byPerson() })));
  assert.deepEqual(none.lines().slice(-4), ['Waits for a computer', 'Nothing waits.', 'Areas', 'Work from Engine Room at 10:42.']);
  none.press('More');
  assert.ok(none.lines().includes('Computers') && !none.says('0 more') && !none.says('Loft'));
});
test('of a group that a person took out only the silent ones go, with the jobs on them, and the group goes with the last', () => {
  const both = (one: string, other: string, computers = 0) => opened(only(group(['Loft', 'Barn'], '', null, { held: byPerson(), hidden: { jobs: 0, cores: 0, computers }, runs: [run('Loft', 'A', 'b', 3, 9), run('Barn', 'A', 'c', 3, 9)], computers: [{ name: 'Loft', state: one, since: null }, { name: 'Barn', state: other, since: null }] })));
  const half = both('silent', 'works');
  assert.deepEqual(half.lines().slice(3), ['Barn', 'Paused. What is running will finish. Nothing new starts.', 'Resume', 'A: c', '3 of about 9 min', 'Settings', 'Waits for a computer', 'Nothing waits.', 'Areas', 'Work from Engine Room at 10:42.']);
  half.press('Resume');
  assert.deepEqual(asked(half), [{ do: 'resume', group: 'Loft' }]);
  for (const page of [both('silent', 'asleep'), both('silent', 'silent', 1)]) assert.deepEqual(page.lines().slice(-4), ['Waits for a computer', 'Nothing waits.', 'Areas', 'Work from Engine Room at 10:42.']);
});
test('#computers-paused, #computers-one-works: switched off after a pause they leave the page, are not counted among the causes, and come back paused', () => {
  const page = reach('computers-paused');
  const { groups, waiting } = page.machines!.written;
  const turns = (state: string) => { for (const one of groups[0]!.computers) one.state = state; page.watches(); };
  Object.assign(waiting[2]!, { why: 'nobody-takes-work', on: null, reasons: [['Studio', 'out'], ['Attic', 'out'], ['Cellar', 'memory'], ['Porch', 'silent']].map(([on, why]) => ({ on, why, program: null })) });
  page.machines!.orders = [];
  turns('silent');
  says(page, 'Since 10:08. 2 ahead of it. No computer can run it now.', 'Porch: silent. Cellar: too little memory.');
  saysNot(page, 'Studio', 'Attic', 'Resume');
  turns('free');
  says(page, 'Studio and Attic', 'Paused. What is running will finish. Nothing new starts.', 'Resume', 'Studio: paused. Attic: paused. Porch: silent. And 1 more.');
  const one = reach('computers-one-works');
  one.machines!.written.groups[0]!.computers[1]!.state = 'silent';
  one.watches();
  one.press('Pause both');
  says(one, 'Studio', 'Resume');
  saysNot(one, 'Attic');
  one.press('Resume');
  says(one, 'Studio and Attic', 'Attic is silent.');
});
test('a job that could run only on a computer that is not there says that none can run it, and names nobody', () => {
  const page = opened((written) => { Object.assign(written, { groups: [group(['Loft'], 'silent', null, { held: byPerson() }), group(['Barn'], 'free', null)], rented: null, waiting_hidden: 0, waiting: [job('A', 'b', 'one-computer-only', 0, { on: 'Loft', reasons: [{ on: 'Loft', why: 'out', program: null }] }), job('A', 'c', 'one-computer-only', 1, { on: 'Barn' })] }); });
  assert.deepEqual(page.lines().slice(-7), ['Waits for a computer', 'A: b', 'No computer can run it now.', 'A: c', '1 ahead of it. It can run only on Barn.', 'Areas', 'Work from Engine Room at 10:42.']);
  assert.ok(!page.says('Loft'));
});
test('a word that this page does not know stands there as it came, and what was not said is not made up', () => {
  const page = opened((written) => {
    only(group(['Loft'], 'works', null, { limits: ['on-the-moon', 'hot'], runs: [run('Loft', 'A', 'b', 3, null), run('Loft', 'A', 'c', 30, null, 'drags'), { ...run('Loft', 'A', 'd', 0, 9), since: null, state: 'starts' }] }))(written);
    written.waiting = [job('A', 'e', 'of-its-own-will', 0, { not_rented: 'never', starts_about: clock('10:41') }), job('A', 'f', 'one-computer-only', 0)];
  });
  says(page, 'Working', 'This page has no words for “on-the-moon”.', 'Taking less work than usual: it is hot.', '3 min', '30 min, longer than usual', 'starting', 'This page has no words for “of-its-own-will”. This page has no words for “never”.', 'It can run only on one computer.');
  saysNot(page, 'Probably starts');
});
test('what stood here a while ago stands under its hour until the desk answers, and without the desk its hour stands and no button works', () => {
  const page = opened();
  page.event({ what: 'press', act: 'go', value: 'home' });
  page.wayTo('slow');
  page.after(55_000);
  page.press('More');
  page.press('go');
  page.event({ what: 'press', act: 'go', value: 'computers' });
  says(page, 'Work from Engine Room at 10:42.');
  page.after(6000);
  says(page, 'Asking the computers… Below stands how they were at 10:42.', 'Studio and Attic', '10 of 14 cores in use.', 'Attic, 12 of about 14 min', 'Rents when nothing here is free');
  saysNot(page, 'Work from Engine Room', 'silent since 10');
  assert.ok(steers(page).length > 2 && steers(page).every(({ off }) => off === true));
  page.wayTo('open');
  page.watches();
  says(page, 'Work from Engine Room at 10:43.');
  saysNot(page, ASKING);
  assert.ok(steers(page).every(({ off }) => off !== true));
  page.silence();
  page.after(120_000);
  says(page, 'Work from Engine Room at 10:43.');
  assert.ok(steers(page).every(({ off }) => off === true));
  /** Nobody waited for a computer then, which says nothing of now. */
  const empty = opened(waits());
  empty.wayTo('slow');
  empty.after(61_000);
  says(empty, 'Nothing waited then.');
  /** A refusal of a minute ago holds nothing that could stand below. */
  const refused = opened(() => {}, (one) => { Object.assign(one.machines!, { said: 'refused', code: 'some-day' }); });
  refused.wayTo('slow');
  refused.after(61_000);
  assert.deepEqual(refused.lines().slice(-1), [ASKING]);
});
test('a pause that is still on its way when the phone was away stays on its way, under the hour of the last answer', () => {
  /** Once nobody has answered the page yet, and once the desk itself still waits for the computers. */
  for (const isHeard of [false, true]) {
    const page = opened();
    page.machines!.becomes = { became: 'under-way' };
    if (isHeard) page.press('Pause both');
    page.wayTo('slow');
    if (!isHeard) page.press('Pause both');
    page.after(3 * 60_000);
    says(page, 'Asking the computers… Below stands how they were at 10:42.', ASKING, '10 of 14 cores in use.');
    saysNot(page, 'Paused.', 'Resume', 'nothing has changed');
    assert.equal(page.button('Pause both').off, true);
  }
});
test('whatever strange thing the desk gives, no computer is drawn out of it, and it never stops the page', () => {
  const good = opened().machines!.take({}) as any;
  const breaks: ((one: any) => void)[] = [(one) => { one.standing.groups[0].runs = null; }, (one) => { one.standing.groups[0].unseen = {}; }, (one) => { one.standing.at = 'now'; }, (one) => { one.standing.waiting[0].reasons = null; }, (one) => { one.standing.rented.works = 'two'; }, (one) => { delete one.orders; }, (one) => { one.standing.groups[0].machines[0].name = {}; }, (one) => { one.standing.unusual = [7]; }];
  for (const change of breaks) {
    const page = opened();
    const given = structuredClone(good);
    change(given);
    page.event({ what: 'computers', of: {}, given });
    says(page, 'This page does not understand what Front Desk says of the computers. Load it anew.');
    saysNot(page, 'Studio');
  }
});
test('where each of a group is out by a pause of its own, all of it is paused and can be resumed, and nothing of it is called free', () => {
  const hold = (by: string, on: string[] | null, more: object = {}) => ({ by, why: null, until: null, on, ...more });
  const pair = (held: Written['groups'][number]['held'], more: object = {}) => opened(only(group(['Loft', 'Barn'], 'free', null, { held, ...more })));
  for (const held of [[hold('person', ['Loft', 'Barn'])], [hold('person', ['Loft'], { why: 'for a film' }), hold('person', ['Barn'], { until: clock('11:15') })]]) {
    const page = pair(held);
    says(page, 'Paused. What is running will finish. Nothing new starts.');
    saysNot(page, 'Free', 'Barn is paused', 'Loft is paused', '“');
    assert.deepEqual(steers(page).map(({ act, value }) => [act, value]), [['resume', 'Loft']]);
  }
  says(pair([hold('program', ['Loft', 'Barn'], { why: 'copies' }), hold('person', ['Loft', 'Barn'])]), 'Paused. What is running will finish. Nothing new starts.', 'No new work for now. “copies”', 'Resume');
  /** One of another area stands beside them, and of that one nobody says anything. */
  const unseen = pair([hold('person', ['Loft', 'Barn'])], { hidden: { jobs: 0, cores: 0, computers: 1 } });
  says(unseen, 'Loft is paused. What is running there will finish.', 'Barn is paused. What is running there will finish.', 'Pause all');
  const mixed = pair([hold('person', ['Loft']), hold('program', ['Barn'])]);
  assert.deepEqual(mixed.lines().slice(3, 8), ['Loft and Barn', 'No new work for now.', 'Pause both', 'Loft is paused. What is running there will finish.', 'Barn gets no new work for now.']);
  says(pair([hold('person', ['Loft'])]), 'Free', 'Loft is paused. What is running there will finish.');
});
test('what the queue says since then of a graphics card changes no line, a computer that left is in no line, and a word that is not said leaves no gap', () => {
  const newest = structuredClone(partOut) as any;
  for (const one of newest.groups) { one.hidden.gpu_jobs = 2; for (const machine of one.computers) machine.gpu = { name: 'A card', load_percent: 90 }; for (const job of one.runs) job.gpu = true; }
  assert.deepEqual(isWhole(newest, 'with a card').lines(), drawing(partOut).lines());
  const left = structuredClone(partOut) as any;
  for (const one of left.groups) { one.computers = one.computers.filter(({ name }: any) => name !== 'Heron'); one.runs = one.runs.filter(({ on }: any) => on !== 'Heron'); one.held = []; }
  for (const one of left.waiting) one.reasons = one.reasons.filter(({ on }: any) => on !== 'Heron');
  saysNot(isWhole(left, 'one left'), 'Heron');
  const silent_ = structuredClone(partOut) as any;
  for (const one of silent_.groups) for (const hold of one.held) hold.why = null;
  for (const one of silent_.waiting) for (const reason of one.reasons) reason.why = null;
  const page = isWhole(silent_, 'without a reason');
  assert.deepEqual(page.lines().filter((line) => /“\s*”|: \.|:$|^\W*$/.test(line)), []);
});
test('what a desk of version 0.1.1 says of the computers is drawn, though it says none of what came since', () => {
  const page = opened((written) => { written.groups[0]!.held = byPerson(); });
  const given = structuredClone(opened((written) => { written.groups[0]!.held = byPerson(); }).machines!.take({}) as any);
  for (const one of given.standing.groups) { delete one.ownJobs; for (const hold of one.held) delete hold.on; }
  for (const { reasons } of given.standing.waiting) for (const one of reasons) { delete one.needs; delete one.free; }
  const lines = page.lines();
  page.event({ what: 'computers', of: {}, given });
  says(page, 'Studio and Attic', 'Paused. What is running will finish. Nothing new starts.', 'Resume');
  assert.deepEqual(page.lines(), lines);
});
test('every hour is told by the clock of the device', () => {
  const page = toComputers(open(HANNA, () => {}, { zone: 'UTC', written: computers() }));
  const here = opened().lines().join(' ').match(/\d+:\d\d/g)!.map((hour) => hour.split(':').map(Number) as [number, number]);
  const there = page.lines().join(' ').match(/\d+:\d\d/g)!.map((hour) => hour.split(':').map(Number) as [number, number]);
  assert.ok(here.length > 2);
  assert.deepEqual(there.map(([hour, minute]) => hour * 60 + minute), here.map(([hour, minute]) => (hour * 60 + minute + 1440 - 345) % 1440));
});

const SAVED: Record<string, any> = { first, lacks, nobody, drags, minute, reader, silent, after, held, newer, partOut, oneHidden, pair, todays, transcribes };
/** The page at the hour of this answer, with nothing in it but what Engine Room wrote. */
function drawing(raw: any): Page {
  const told = readStatus(JSON.stringify(raw));
  if (told?.kind !== 'standing') throw new Error('nobody can read it');
  const at = new Date(raw.at).toISOString();
  const page = open(HANNA, () => {}, { at });
  page.machines!.take = () => ({ at, said: 'standing', code: null, standing: present(told.standing), silent: false, orders: [] });
  return toComputers(page);
}
const HOLES = /\{\w+\}|undefined|null|NaN|\[object|This page/;
/** Everything that has a name in the answer stands on the page, and nobody hears more than was said. */
function isWhole(raw: any, name: string): Page {
  const page = drawing(raw);
  for (const line of page.everything()) assert.doesNotMatch(line, HOLES, name);
  for (const { held, computers } of raw.groups) for (const { name: computer, state } of computers) assert.equal(page.says(computer), !(held?.some(({ by }: any) => by === 'person') && state === 'silent'), `${name}: ${computer}`);
  for (const { project, title } of [...raw.groups.flatMap((one: any) => one.runs), ...raw.waiting, ...raw.rented?.runs ?? []]) if (project && title) assert.ok(page.lines().includes(`${project.split('/').at(-1)}: ${title}`), `${name}: ${title}`);
  assert.equal(steers(page).length > 0, raw.may_steer, name);
  return page;
}
test('each answer that Engine Room really wrote is drawn whole, and every word of it is one that the page knows', () => {
  for (const [name, raw] of Object.entries(SAVED)) isWhole(raw, name);
  says(drawing(drags), '12 min, longer than usual', 'starting');
  says(drawing(partOut), 'Heron and Mill', 'Heron is paused. What is running there will finish.', 'Pause both');
  /** Its reader may only look, and so reads nothing about what a pause does. */
  says(drawing(oneHidden), 'And 1 more, without a name here');
  saysNot(drawing(oneHidden), 'so a pause');
});
test('a queue that knows less than Engine Room writes null, and the page says nothing in its place', () => {
  const unknown = (one: any, ...fields: string[]) => { for (const field of fields) one[field] = null; };
  for (const [name, whole] of Object.entries(SAVED)) {
    const raw = structuredClone(whole);
    /** It knows single computers only, each by its own name. */
    raw.groups = raw.groups.flatMap((group: any) => group.computers.map((one: any) => ({ ...group, name: one.name, computers: [one], runs: group.runs.filter(({ on }: any) => on === one.name), hidden: { jobs: 0, cores: 0, computers: 0 } })));
    for (const group of raw.groups) { unknown(group, 'limits', 'cores', 'given'); unknown(group.computers[0], 'load_percent', 'disk_free_mb', 'memory_free_mb', 'since'); }
    for (const job of [...raw.groups.flatMap((one: any) => one.runs), ...raw.waiting, ...raw.rented?.runs ?? []]) { unknown(job, 'usual_seconds', 'starts_about', 'not_rented', 'tree', 'command_sum'); if (job.reasons) job.reasons = []; }
    if (raw.rented) unknown(raw.rented, 'limit_day', 'limit_month', 'ends_at', 'why_not_more', 'works', 'currency');
    for (const one of raw.unusual) unknown(one, 'since');
    delete raw.wrong_tuning;
    const page = isWhole(raw, name);
    assert.doesNotMatch(page.lines().join('\n'), /usually \d/, name);
    saysNot(page, 'busy', 'of about', 'Probably starts', 'low on memory', 'share', 'since', 'At this rate');
  }
  const bare = structuredClone(nobody) as any;
  Object.assign(bare.waiting[0], { reasons: [], since: null });
  assert.ok(drawing(bare).lines().includes('No computer can run it now.'));
});
test('a real answer of the queue of today reads well: a project by its address, a job that has no title, and nothing of the two that are taken out and silent', () => {
  const page = drawing(todays);
  for (const line of page.everything()) assert.doesNotMatch(line, /Heron|Skiff|Resume/);
  assert.deepEqual(page.lines().slice(page.lines().indexOf('Anvil and Kettle')), ['Anvil and Kettle', 'Working', 'Pause all', 'They share one processor with a computer of another area, so a pause stops that one too.', 'Taking less work than usual: low on memory.', 'Taking one job at a time.', 'tidebook: Tides page', 'Kettle, 6 min', 'And 1 more, without a name here', 'Gable', 'Free', 'Pause',
    'Waits for a computer', 'harbour', 'Since 17:50. No computer has room for it now.', 'lantern: Lantern pictures', 'Since 17:51. 1 ahead of it. No computer has room for it now.', 'Rented computers', 'Rents nothing', 'Nothing is being spent.', 'Today $0.', '$12.35 of $50 a month used.', 'Rent computers', `Work from Engine Room at ${page.lines().at(-1)!.split(' ').at(-1)}`]);
});
test('an answer of queue 0.4.0 says which computers a program holds, the whole group or one of it, and that one waits for the silent one beside it', () => {
  assert.deepEqual(drawing(transcribes).lines().slice(3, -1), ['Heron and Mill', 'No new work until 17:56. \u201ctranscription\u201d', 'Pause both', 'They share one processor, so pausing one pauses both.', 'harbour: Timetable import', 'Mill, 16 min', 'And 3 more, without a name here', 'Settings', 'Anvil', 'No new work until 19:44. \u201ca trial\u201d', 'Pause', 'Settings',
    'Waits for a computer', 'booking: Prices', 'Since 17:47. 2 ahead of it. No computer can run it now.', 'Mill: paused. Anvil: paused. Heron: no Linux.', 'And 3 more, without a name here', 'Areas']);
  const one = structuredClone(transcribes) as any;
  one.groups[0].held[0].on = ['Mill'];
  one.waiting[0].reasons = [{ on: 'Heron', why: 'group-waits', program: null, needs_cores: null, free_cores: null }, { on: 'Mill', why: 'silent', program: null, needs_cores: null, free_cores: null }];
  says(isWhole(one, 'one of the group'), 'Working', 'Mill gets no new work until 17:56. \u201ctranscription\u201d', 'Heron: the computer beside it is silent. Mill: silent.');
});
test('the queue of today is drawn whole: what a program holds and "Resume" leaves alone, a wait without a reason, and a computer it left out', () => {
  const page = opened((written) => { Object.assign(written, today()); });
  for (const line of page.everything()) assert.doesNotMatch(line, HOLES);
  says(page, 'Paused. What is running will finish. Nothing new starts.', 'No new work until 11:15. “the pictures of the shop are being made”', 'Silent. It may be asleep.', '12 min', 'Studio: paused. Attic: another reason.', '1 ahead of it.', 'Today $3.10 of $8.', '$41.20 of $60 a month used.');
  saysNot(page, 'Probably starts', 'At this rate');
  page.press('Resume');
  says(page, 'No new work until 11:15. “the pictures of the shop are being made”');
  says(page, 'Paused. What is running will finish. Nothing new starts.', 'Not resumed: a program still holds it, and “Resume” would end that too. Press it again when the program is done.');
  assert.deepEqual(steers(page).map(({ act, value }) => [act, value]), [['resume', 'Studio'], ['pause', 'Attic'], ['rent', 'off']]);
  /** A pause of a program alone is none that a person could end. */
  page.machines!.written.groups[0]!.held!.shift();
  page.machines!.orders = [];
  page.watches();
  assert.deepEqual(steers(page).map(({ act, value }) => [act, value]), [['pause', 'Studio'], ['pause', 'Attic'], ['rent', 'off']]);
});
test('a refusal to rent speaks of renting alone, for the computers can still be paused', () => {
  const page = opened();
  page.machines!.becomes = { became: 'turned-down', code: 'may-not-steer' };
  page.press('Rent computers');
  says(page, 'Engine Room refused it: this page may not switch renting on or off.', 'Rents when nothing here is free');
  saysNot(page, 'may not change anything');
  page.machines!.becomes = null;
  page.press('Pause both');
  says(page, 'Paused. What is running will finish. Nothing new starts.');
});

const loft = (cores: readonly [number, number] | null, state = 'works', more: Partial<Written['groups'][number]> = {}) => opened(only(group(['Loft'], state, cores, more)));
const bars = (page: Page) => page.all().filter(({ look }) => look === 'bar').map((bar) => bar.children.map((one) => `${(one as Drawn).look} ${(one as Drawn)['style']}`));

test('the share of work beside the jobs stands nowhere on a card, neither as words nor as a bar', () => {
  const page = opened(only(group(['Loft'], 'works', null, { computers: [{ name: 'Loft', state: 'works', since: null, load_percent: 2 } as never] })));
  says(page, 'Working');
  saysNot(page, 'busy', '2%', 'cores in use');
  assert.deepEqual(bars(page), []);
});
test('a card says in whole cores what is in use, with a bar of used and free, also on a free computer and never above what there is', () => {
  for (const [cores, state, used, free] of [[[14, 14], 'works', 14, 0], [[3.5, 14], 'free', 4, 10], [[15.2, 14], 'works', 14, 0], [[0, 8], 'free', 0, 8]] as const) {
    const page = loft(cores, state);
    says(page, `${used} of ${used + free} cores in use.`, `In use ${used}Free ${free}`);
    assert.deepEqual(bars(page), [[...used ? [`all --n: ${used}`] : [], ...free ? [`free --n: ${free}`] : []]], `${cores}`);
  }
});
test('a silent or sleeping computer has no line of cores and no bar, and one whose numbers are missing says only what is known', () => {
  const nothing = [loft([6, 8], 'silent'), loft([6, 8], 'asleep'), loft(null), loft(null, 'free'), loft(null, 'works', { processors: 8 })];
  for (const page of nothing) saysNot(page, 'cores in use', 'cores are in use');
  const some: [object, string][] = [[{ used_cores: 6 }, '6 cores in use.'], [{ processors: null, used_cores: 6 }, '6 cores in use.'], [{ processors: 8, used_cores: null }, 'Cores in use: not known.']];
  const known = some.map(([more, line]) => { const page = loft(null, 'works', more); says(page, line); return page; });
  for (const page of [...nothing, ...known]) assert.deepEqual(bars(page), []);
});
test('a state from the desk of the version before, which says nothing of the cores here, is drawn without a line and a bar', () => {
  const page = opened();
  const given = structuredClone(page.machines!.take({})) as any;
  for (const one of given.standing.groups) { delete one.usage; for (const machine of one.machines) machine.load = 2; }
  page.event({ what: 'computers', of: {}, given });
  says(page, 'Studio and Attic', 'Working');
  saysNot(page, 'busy', 'cores in use');
  assert.ok(!page.says('This page does not understand'));
  assert.deepEqual(bars(page), []);
});

test('#computers-set-aside: a job that Engine Room has set aside says so, in a group of its own, and nobody is asked to wait for it', () => {
  const words = 'Engine Room has a fault and cannot place this job. All others go on.';
  const page = reach('computers-set-aside');
  assert.ok(page.lines().some((line) => line.includes(words)), page.lines().join('\n'));
  assert.equal(page.lines().filter((line) => line.includes(words)).length, 1);
  assert.equal(page.buttons().filter((one) => one.act === 'first-ask').length, 2);
  page.press('Show the 3 jobs one by one');
  assert.equal(page.lines().filter((line) => line.includes(words)).length, 2);
});
test('#computers-no-job-begins: the first line says since when no job begins, once, with what to give to an agent', () => {
  const page = reach('computers-no-job-begins');
  assert.ok(page.lines().includes('No job begins since 10:40: Engine Room has a fault in itself.'), page.lines().join('\n'));
  assert.ok(!page.says('Something') && !page.says('It needs you'));
  assert.ok(page.buttons().some((one) => one.act === 'copy-for-agent' && one.value?.includes('no job begins')));
});
test('#computers-list-incomplete: a fault that only keeps something out of the list is a note, with what to give to an agent', () => {
  const page = reach('computers-list-incomplete');
  assert.ok(page.lines().some((line) => line.includes('Engine Room has a fault in itself, and something may be missing here.')));
  assert.ok(page.buttons().some((one) => one.act === 'copy-for-agent' && one.value?.includes('something is missing')));
  assert.ok(!reach('computers').says('fault in itself'));
});
const aside = (more: (written: Written) => void = () => {}) => toComputers(room((written) => {
  for (const n of [1, 2]) written.waiting[n] = job('Till reports', 'all tests', null as unknown as string, n, { since: clock('9:58'), set_aside: true });
  written.standing = [{ project: 'Till reports', count: 2, why: null, since: clock('9:58'), ends_by: null, on: null }, { project: 'Carrier rates', count: 1, why: 'no-free-mac', since: clock('9:41'), ends_by: null, on: null }] as never;
  written.first = null;
  more(written);
})(HANNA));
const stuck = (written: Written) => { written.in_itself = { nothing_begins: clock('10:40'), list_incomplete: null }; };
const pausedWhole = (written: Written) => { written.pause = { on: true, by: 'person', since: clock('10:00'), until: null, running: 1, reaches: { computers: 3, hidden: 0 } } as never; };
test('a job set aside is said of one or of several, and that all others go on only while something can go on', () => {
  const one = 'Engine Room has a fault and cannot place this job.';
  const several = 'Engine Room has a fault and cannot place these jobs.';
  const page = aside();
  assert.ok(page.says(`${several} All others go on.`), page.lines().join('\n'));
  page.press('Show the 3 jobs one by one');
  assert.ok(page.says(`${one} All others go on.`));
  for (const halted of [stuck, pausedWhole]) {
    const still = aside(halted);
    assert.ok(still.says(several) && !still.says('All others go on.'), still.lines().join('\n'));
  }
});
test('while no job begins, nothing of a computer that comes stands under the switch, as in a pause of everything', () => {
  const coming = { 'service-pauses': 'the next try comes by itself', 'names no reason': 'Engine Room names no reason', next: 'One comes when a job waits' };
  for (const [is, words] of Object.entries(coming)) {
    const under = (more: (written: Written) => void) => opened((written) => {
      Object.assign(written.rented!, { on: true, why_not_more: is === 'service-pauses' ? is : null, works: 0, there: 0 });
      if (is === 'next') Object.assign(written, { waiting: [], waiting_hidden: 0 });
      more(written);
    });
    assert.ok(under(() => {}).says(words), under(() => {}).lines().join('\n'));
    assert.ok(!under(stuck).says(words), is);
  }
});
test('with both faults at once the note only adds what may be missing, and one text for an agent says both', () => {
  const page = opened((written) => { written.in_itself = { nothing_begins: clock('10:40'), list_incomplete: clock('10:38') }; });
  assert.ok(page.lines().some((line) => line.includes('Something may be missing here too.')), page.lines().join('\n'));
  assert.ok(!page.says('and something may be missing here'));
  const copies = page.buttons().filter((one) => one.act === 'copy-for-agent' && one.value?.includes('fault in itself'));
  assert.equal(copies.length, 1);
  assert.match(copies[0]!.value!, /no job begins since 2026-\S+, and something is missing in “lease status” since 2026-\S+\./);
});
test('while no job begins, nobody is asked to wait for one', () => {
  assert.equal(aside(stuck).buttons().filter((one) => one.act === 'first-ask').length, 0);
  assert.ok(aside().buttons().some((one) => one.act === 'first-ask'));
});
test('in a pause of everything beside the fault, nothing is said to wait for the person alone', () => {
  assert.ok(aside(pausedWhole).says('Nothing new starts until you resume it.'));
  assert.ok(!aside((written) => { pausedWhole(written); stuck(written); }).says('until you resume it'));
});
test('while no job begins, no job is said to start about an hour', () => {
  const coming = (more: (written: Written) => void = () => {}) => toComputers(open(HANNA, () => {}, { zone: 'UTC', written: ((written) => { more(written); return written; })(computers()) }));
  assert.ok(coming().says('Probably starts about'));
  assert.ok(!coming(stuck).says('Probably starts about'));
});
