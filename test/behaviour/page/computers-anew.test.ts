import assert from 'node:assert/strict';
import test from 'node:test';
import type { Drawn, Page } from '../../../sim/page.ts';
import type { Written } from '../../../sim/things/engine-room.ts';
import { ANSWERS } from '../../../sim/worlds/computers-answers.ts';
import { answered, moded, words } from '../../../sim/worlds/computers-anew.ts';
import { run } from '../../../sim/worlds/hanna-computers.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';
import { clock } from '../../../sim/worlds/hanna-asks.ts';
import { toComputers } from '../../../sim/worlds/computers-states.ts';
import { open } from '../../../sim/worlds/hanna-page.ts';

const HANNA = { who: 'hanna', device: 'phone' } as const;
const slow = (change: (written: Written) => void) => answered(ANSWERS.slow, change)(HANNA);
const well = (change: (written: Written) => void) => answered(ANSWERS.well, change)(HANNA);
const says = (page: Page, ...lines: string[]) => { for (const line of lines) assert.ok(page.lines().includes(line), `${line}\n--\n${page.lines().join('\n')}`); };
const saysNot = (page: Page, ...words: string[]) => { for (const one of words) assert.ok(!page.says(one), one); };
const steers = (page: Page) => page.buttons().filter(({ act }) => /^(pause|resume|rent)/.test(act ?? '')).map(({ act, value }) => value && act !== 'resume-all' ? `${act} ${value}` : act);
/** The line right after this one. */
const after = (page: Page, line: string) => page.lines()[page.lines().indexOf(line) + 1];
const piecesOf = (page: Page) => page.all().filter(({ look }) => look === 'bar').map((bar) => bar.children.map((one) => `${(one as Drawn).look} ${(one as Drawn)['style']}`));

test('#computers-well, #computers-slow, #computers-nothing: the first line says how all of it stands, how many jobs wait and since when', () => {
  const page = reach('computers-well');
  assert.deepEqual(page.lines().slice(2, 6), ['All is well.', '3 jobs wait, the first since 10:40.', 'Pause all', 'Running work finishes, and nothing new starts. This also pauses 2 computers of another area.']);
  says(reach('computers-slow'), 'Work waits longer than usual, because jobs already have all the cores that they may have.', '13 jobs wait, the first since 10:01. Probably done about 11:17.');
  assert.equal(after(reach('computers-nothing'), 'All is well.'), 'No job waits.');
  /** It passes by itself only when nothing below needs somebody, and an Engine Room that does not say the oldest hour of all leaves those named here. */
  says(slow((one) => { one.standing = []; delete one.state!['waiting_since']; }), 'It passes by itself. 13 jobs wait, the first of those named here since 10:01. Probably done about 11:17.');
  says(slow((one) => { one.state!['why'] = 'of-a-new-kind'; one.state!['likely_done_at'] = null; one.standing = []; one.waiting_hidden = 0; }), 'Work waits longer than usual, for another reason.', 'It passes by itself. 10 jobs wait, the first since 10:01.');
  says(slow((one) => { Object.assign(one.state!, { ends_by: 'project', waiting_since: undefined }); one.waiting.splice(1); one.waiting_hidden = 0; one.standing = []; }), 'Its project has to change something. 1 job waits, since 10:01. Probably done about 11:17.');
  /** An hour that is over is no promise any more. */
  saysNot(slow((one) => { one.state!['likely_done_at'] = one.at; }), 'Probably done');
});
test('#computers-broken, #computers-broken-otherwise, #computers-broken-paused: what is broken, since when and who sees to it, and a pause beside it', () => {
  says(reach('computers-broken'), 'Something has been broken since 10:19.', 'It needs you: below stands what to give to an agent. 3 jobs wait, the first since 10:40.', 'Copy for an agent');
  says(reach('computers-broken-otherwise'), 'What Engine Room says of it stands below. Its project has to change something. 3 jobs wait, the first since 10:40.');
  const both = reach('computers-broken-paused');
  says(both, 'Something has been broken since 10:19.', 'Resume all');
  assert.ok(both.says('Paused since 9:50. 3 jobs still run and will finish. New work starts again at 11:32.'));
});
test('#computers-all-paused, #computers-all-paused-by-program: a pause of everything stands above and ends there, and no card repeats it or has a button of its own', () => {
  const page = reach('computers-all-paused');
  says(page, 'Paused since 9:50.', '3 jobs still run and will finish. New work starts again at 11:32. 9 jobs wait, the first since 9:52.', '3 of 12 cores in use.', 'harbour: Harbour waves');
  assert.deepEqual(steers(page), ['resume-all', 'rent off']);
  saysNot(page, 'What is running will finish', 'lunch', 'pausing one', 'A pause stops');
  const program = reach('computers-all-paused-by-program');
  says(program, 'Paused by a program since 9:50.', 'No job runs any more. Nothing new starts until you resume it. 9 jobs wait, the first since 9:52.');
  /** "Free" would say that new work starts there. */
  const bare = answered(ANSWERS.paused, (one) => { delete one.state; for (const of of one.groups) { delete of.used_cores; of.runs = []; for (const machine of of.computers) machine.state = 'free'; } })(HANNA);
  says(bare, 'Paused since 9:50.', 'Nothing runs here.');
  assert.ok(!bare.lines().includes('Free'));
  /** Asleep during such a pause it stays, for nobody took it out. */
  says(answered(ANSWERS.paused, (one) => { one.groups[0]!.runs = []; Object.assign(one.groups[0]!.computers[0]!, { state: 'asleep', since: null }); })(HANNA), 'Anvil is asleep.');
});
test('#computers-pause-reaches-none, #computers-pause-reaches-one: a pause says before the touch whom else it stops', () => {
  says(reach('computers-pause-reaches-none'), 'Running work finishes, and nothing new starts.');
  says(reach('computers-pause-reaches-one'), 'Running work finishes, and nothing new starts. This also pauses a computer of another area.');
  const looks = reach('computers-anew-looks-only');
  assert.deepEqual(steers(looks), []);
  saysNot(looks, 'so a pause', 'pausing one', 'nothing new starts');
});
test('#computers-slow: what stands still is told in groups with one reason each, and a code without words is another reason', () => {
  const page = reach('computers-slow');
  assert.equal(after(page, '6 jobs of harbour'), 'The first since 10:01. Cores are free on Heron, but all jobs together may have only 6 there, and each of these needs 5.');
  assert.equal(after(page, '3 jobs of tidebook'), 'The first since 10:30. This work cannot run on a rented computer.');
  assert.equal(after(page, '1 job without a project'), 'Since 10:24. Anvil can give 2 more cores to jobs, and this one needs 6.');
  const line = (why: string, more: Record<string, unknown> = {}) => after(slow((one) => { one.standing = [{ project: 'x', count: 2, why, since: null, ends_by: 'by-itself', on: null, needs_cores: null, free_cores: null, ceiling: null, ...more }]; }), '2 jobs of x');
  const lines: [string, Record<string, unknown>, string][] = [
    ['ceiling', {}, 'Jobs already have all the cores that they may have.'], ['ceiling', { on: 'Heron' }, 'Jobs already have all the cores that they may have on Heron.'], ['cores', {}, 'No computer has room now.'], ['cores', { on: 'Heron', needs_cores: 4, free_cores: 0 }, 'Heron can give no more cores to jobs now.'],
    ['cores', { on: 'Heron', needs_cores: 4, free_cores: 1 }, 'Heron can give 1 more core to jobs, and each of these needs 4.'], ['kept-off', { on: 'Heron' }, 'The project keeps off Heron for now.'], ['t3-late', {}, 'T3 answers late, and nothing new starts until it is quick again.'],
    ['money-used-up', { ends_by: 'person' }, 'The money for renting is used up.'], ['silent', { on: 'Heron' }, 'Only Heron can take it, and it does not answer now.'], ['short-memory', { on: 'Heron' }, 'Heron: low on memory.'], ['hot', {}, 'On several computers: too hot.'],
    ['lacks', { on: 'Heron' }, 'Heron: a program is missing or too old.'], ['system', { on: 'Heron' }, 'Heron: the wrong system.'], ['of-a-new-kind', { on: 'Heron' }, 'The reason is not known.'], ['constructor', {}, 'The reason is not known.'], ['reserved', {}, 'Running jobs have the free cores and may take them again.'],
  ];
  for (const [why, more, words] of lines) assert.equal(line(why, more), words, why);
  /** While everything is paused no group says it again. */
  saysNot(reach('computers-all-paused'), 'Everything is paused.\n');
});
test('#computers-each-job: each job by itself is one touch away, and folded again by the next', () => {
  const page = reach('computers-slow');
  saysNot(page, 'Since 10:01. No computer');
  page.press('one-by-one');
  assert.deepEqual(page.lines(), reach('computers-each-job').lines());
  assert.equal(page.lines().filter((line) => line === 'harbour: Harbour waves').length, 6 + 3);
  page.press('one-by-one');
  assert.deepEqual(page.lines(), reach('computers-slow').lines());
});
test('#computers-cores-unknown: cores are said in whole numbers that add up, in pieces that have words, and what nobody knows has no bar', () => {
  const page = reach('computers-well');
  says(page, '7 of 12 cores in use.', '8 of 14 cores in use.');
  assert.deepEqual(piecesOf(page), [['ours --n: 5', 'other --n: 2', 'free --n: 5'], ['ours --n: 5', 'other --n: 3', 'free --n: 6']]);
  const cores = (used: number | null, byJobs: number | null) => well((one) => { one.groups = [{ ...one.groups[0]!, processors: 10, used_cores: used, used_by_jobs: byJobs }]; });
  for (const [used, byJobs, pieces] of [[10.4, 10.4, ['ours --n: 10']], [0.4, 0.4, ['free --n: 10']], [2.4, 2.6, ['ours --n: 2', 'free --n: 8']], [3.5, 1.5, ['ours --n: 2', 'other --n: 2', 'free --n: 6']]] as [number, number, string[]][]) assert.deepEqual(piecesOf(cores(used, byJobs)), [pieces]);
  const unknown = reach('computers-cores-unknown');
  says(unknown, 'Cores in use: not known.');
  assert.deepEqual(piecesOf(unknown), []);
});
test('#computers-away: one that is away is one quiet line without a button, unless something of it has to be told', () => {
  const page = reach('computers-away');
  says(page, 'Anvil has been asleep since 10:00.', 'All is well.');
  assert.ok(!page.lines().includes('Anvil'));
  const silent = (more: object) => well((one) => { Object.assign(one.groups[0]!, { runs: [], used_cores: null, used_by_jobs: null, computers: ['Anvil', 'Barn'].map((name) => ({ name, state: 'silent', since: null, load_percent: null })), ...more }); });
  says(silent({}), 'Anvil and Barn are silent.');
  says(silent({ runs: [run('Anvil', 'x', 'y', 3, null)] }), 'Anvil and Barn', 'Silent. It may be asleep.', 'x: y');
});
test('a project is called by its short name unless two would then be called the same, and jobs that read the same are one line', () => {
  const page = reach('computers-much');
  says(page, 'brook/tidebook: Tides page', 'Its guest, 4 jobs, the oldest 13 min', '14 jobs of brook/tidebook', '9 jobs of osprey/tidebook', '7 jobs of harbour');
  says(reach('computers-well'), 'tidebook: Tides page', '3 jobs, the oldest 6 min');
});
test('how long a run probably takes is said only until it has run so long', () => {
  const time = (minutes: number, usual: number | null, more: object = {}) => well((one) => { one.groups = [{ ...one.groups[0]!, runs: [{ ...run('Anvil', 'x', 'y', minutes, usual), ...more }] }]; });
  const line = (page: Page) => after(page, 'x: y');
  assert.equal(line(time(4, 6)), '4 of about 6 min');
  assert.equal(line(time(4, 2)), '4 min');
  assert.equal(line(time(4, 2, { expected_seconds: 360 })), '4 of about 6 min');
  assert.equal(line(time(4, 6, { expected_seconds: null })), '4 min');
  assert.equal(line(time(13, 2, { state: 'drags' })), '13 min, longer than usual');
  assert.ok(time(13, 2, { state: 'drags' }).all().some(({ look, children }) => look === 'am' && children[0] === '13\u00a0min, longer than usual'));
});
test('#computers-rented-on, #computers-rented-off, #computers-money-used-up: the price of what is there, until when the money lasts, and who switched it', () => {
  says(reach('computers-rented-on'), 'Together they cost $1.80 an hour.', 'At this rate the money lasts until 13:00.', 'On since 8:47, switched by a program.');
  const off = reach('computers-rented-off');
  says(off, 'Rents nothing', 'Off since 9:34, switched by hand.');
  saysNot(off, 'an hour');
  says(reach('computers-money-used-up'), 'Work waits longer than usual, because the money for renting is used up.', 'It needs you. 5 jobs wait, the first since 10:03. Probably done about 11:37.');
  /** What was switched since and what stands there now are two things. */
  saysNot(slow((one) => { (one.rented as any).switched.on = false; }), 'switched by');
});
test('#computers-well, #computers-without-usual, #computers-much: how many jobs today, of which projects, and whether that is more than usual', () => {
  assert.deepEqual(reach('computers-well').lines().slice(-5, -1), ['Today', '1,155 jobs, more than usual', 'By this hour it is usually about 1,010.', 'harbour 569, tidebook 468, letters 40, and 78 without a name here.']);
  assert.ok(reach('computers-without-usual').lines().includes('1,293 jobs'));
  const jobs = (n: number, usual: number, since?: string) => well((one) => { Object.assign(one.today!, { jobs: n, usual_by_now: usual, ...since && { since } }); });
  says(jobs(109, 100), '109 jobs, about as many as usual');
  says(jobs(89, 100), '89 jobs, fewer than usual');
  says(jobs(111, 100, ANSWERS.well.at), '111 jobs, more than usual');
  assert.ok(reach('computers-much').says('117 of other projects, and 212 without a name here.'));
  says(reach('computers-nothing'), 'No job yet');
});
test('#computers-anew-silent: while Engine Room is silent the first line speaks of then, and nothing can be touched', () => {
  const page = reach('computers-anew-silent');
  says(page, 'Work waited longer than usual at 10:14.');
  saysNot(page, 'It passes by itself');
  assert.ok(page.buttons().filter(({ act }) => /^(pause|resume|rent)/.test(act ?? '')).every(({ off }) => off === true));
});
test('#computers-engine-before: an Engine Room that says none of the new fields is drawn as before, and each missing field takes away its own words alone', () => {
  const before = reach('computers-engine-before');
  for (const words of ['Pause all\n', 'What stands still', 'cores in use', 'Today\n', 'switched', 'an hour']) assert.ok(!`${before.lines().filter((line) => line !== 'Pause all').join('\n')}\n`.includes(words), words);
  says(before, 'Working', 'Waits for a computer');
  const whole = reach('computers-slow').lines();
  const lost = (name: string) => { const left = reach(name).lines(); return whole.filter((line) => !left.includes(line)); };
  assert.deepEqual(lost('computers-without-pause'), ['Running work finishes, and nothing new starts. This also pauses 2 computers of another area.', 'Pause these 3']);
  assert.deepEqual(lost('computers-without-price'), ['Together they cost $1.80 an hour.']);
  assert.deepEqual(lost('computers-without-switched'), ['On since 6:32, switched by hand.']);
  assert.deepEqual(lost('computers-without-state').length, 2);
  assert.deepEqual(lost('computers-without-expected'), []);
  assert.deepEqual(lost('computers-without-ceiling').length, 2);
  says(reach('computers-without-processors'), '10 cores in use.');
  says(reach('computers-without-cores-of-jobs'), '10 of 12 cores in use.');
  assert.deepEqual(piecesOf(reach('computers-without-cores-of-jobs'))[0], ['all --n: 10', 'free --n: 2']);
  says(reach('computers-without-cores'), 'Working');
  assert.ok(!reach('computers-without-today').lines().includes('Today'));
  says(reach('computers-without-standing'), 'Waits for a computer');
});
test('strange things in a new field take away that field alone', () => {
  const strange = slow((one) => { Object.assign(one, { state: 7, standing: 'many', today: { jobs: -1 }, pause: { on: 'yes' } }); Object.assign(one.rented!, { price_hour: 'dear', switched: [] }); for (const group of one.groups) Object.assign(group, { processors: 0, used_cores: 'all' }); });
  says(strange, 'Waits for a computer', 'Cores in use: not known.');
  saysNot(strange, 'does not understand', 'Today\n', 'an hour', 'switched');
});

test('#computers-pause-all-under-way, #computers-pause-all-unknown, #computers-pause-all-lapsed, #computers-pause-all-taken, #computers-pause-all-refused, #computers-resume-all-under-way: what became of a pause of everything stands below its button, in words that name all computers', () => {
  const under = reach('computers-pause-all-under-way');
  says(under, 'Asking all computers to pause…');
  assert.equal(under.button('Pause all').off, true);
  assert.ok(under.buttons().filter(({ act }) => act === 'pause').every(({ off }) => off === true));
  says(reach('computers-pause-all-unknown'), 'Cannot tell whether all computers paused. The page asks again for a minute.');
  const lapsed = reach('computers-pause-all-lapsed');
  says(lapsed, 'The computers did not answer within a minute, so the request to pause all of them has ended. Nothing more will happen from it.', 'Try again');
  lapsed.machines!.becomes = null;
  lapsed.press('Try again');
  says(lapsed, 'Resume all');
  says(reach('computers-pause-all-taken'), 'Engine Room says that all computers are paused, though what stands above does not show it.');
  says(reach('computers-pause-all-refused'), 'Engine Room refused it: this page may look and may not change anything.');
  const resume = reach('computers-resume-all-under-way');
  says(resume, 'Asking all computers to go on…');
  assert.equal(resume.button('Resume all').off, true);
});
test('#computers-pause-all: a touch pauses every computer, and the next one lets them go on', () => {
  const page = reach('computers-pause-all');
  says(page, 'Resume all');
  assert.ok(page.says('Paused since 10:42.'));
  assert.deepEqual(steers(page), ['resume-all', 'rent off']);
  page.press('Resume all');
  says(page, 'All is well.', 'Pause all');
});
test('#computers-unusual: while renting is broken its card says so and since when, and does not say that it rents', () => {
  const page = reach('computers-unusual');
  says(page, 'Nothing can be rented since 9:05.');
  assert.ok(!page.lines().includes('Rents when nothing here is free'));
});
test('why no rented computer takes a job is told at the top and in the group, and a reason that nobody gives is not known', () => {
  for (const [why, ends, words] of [['card-says-no', 'person', 'Rented computers may not take this work. You can change that.'], ['project-says-no', 'project', 'This work cannot run on a rented computer.'], [null, null, 'The reason is not known.']] as const) {
    const page = slow((one) => { one.standing = [{ project: 'x', count: 2, why, since: null, ends_by: ends, on: null, needs_cores: null, free_cores: null, ceiling: null }]; if (why) Object.assign(one.state!, { why, ends_by: ends }); });
    assert.equal(after(page, '2 jobs of x'), words);
    if (why) says(page, 'Work waits longer than usual, because rented computers may not take this work.');
  }
});
test('rented computers that are there are told apart from those that work, and the price is that of all that are there', () => {
  const rent = (more: Record<string, unknown>) => well((one) => { Object.assign(one.rented!, { price_hour: 1.2, runs: [], ...more }); });
  says(rent({ works: 1, computers: 2 }), '2 rented computers are here, 1 works now.', 'Together they cost $1.20 an hour.');
  says(rent({ works: 0, computers: 1 }), '1 rented computer is here, none works now.', 'It costs $1.20 an hour.');
  says(rent({ works: 2, computers: 3 }), '3 rented computers are here, 2 work now.');
  says(rent({ works: 1, computers: 1 }), '1 rented computer works now.', 'It costs $1.20 an hour.');
  const older = rent({ works: 1, computers: undefined });
  says(older, '1 rented computer works now.', 'The rented ones cost $1.20 an hour.');
  for (const computers of [undefined, 0, 2]) saysNot(rent({ on: false, works: 0, computers }), 'Nothing is being spent.');
  says(rent({ on: false, works: 0, computers: 0, price_hour: 0 }), 'Nothing is being spent.');
});
test('a pause whose hour has passed is not said to wait for you', () => {
  const page = answered(ANSWERS.paused, (one) => { one.pause!['until'] = one.at; })(HANNA);
  assert.ok(page.says('It should have ended at 10:42.'));
  saysNot(page, 'Nothing new starts until you resume it', 'New work starts again');
});
test('a reason without a computer is about several only where there are several', () => {
  const line = (groups: number) => after(well((one) => { one.groups = one.groups.slice(0, groups); one.standing = [{ project: 'x', count: 2, why: 'silent', since: null, ends_by: 'by-itself', on: null, needs_cores: null, free_cores: null, ceiling: null }]; }), '2 jobs of x');
  assert.equal(line(1), 'Anvil: silent.');
  assert.equal(line(3), 'On several computers: silent.');
});
test('an open order for all computers stands once, also where Engine Room says nothing of a pause', () => {
  const page = answered(ANSWERS.slow)(HANNA);
  page.machines!.becomes = { became: 'nobody-knows' };
  page.press('Pause all');
  delete page.machines!.written.pause;
  page.watches();
  assert.ok(!page.says('Running work finishes'), 'the answer without the field has come');
  assert.equal(page.lines().filter((line) => line.startsWith('Cannot tell whether all computers paused')).length, 1);
});
test('the row of a job says why no rented computer takes it, by the field that came later where it stands', () => {
  const rows = (more: Record<string, unknown>) => { const page = slow((one) => { one.waiting = [{ ...one.waiting[0]!, project: 'x', title: 'y', ...more }]; one.waiting_hidden = 0; }); page.press('one-by-one'); return after(page, 'x: y')!; };
  for (const [more, words] of [[{ not_rented: 'project-says-no' }, 'This work cannot run on a rented computer.'], [{ not_rented: null, never_rented: 'card-says-no' }, 'Rented computers may not take this work.'], [{ not_rented: null, never_rented: 'gpu' }, 'It needs a graphics card, and no rented computer has one.']] as const) assert.ok(rows(more).includes(words), words);
  const unknown = rows({ not_rented: null, never_rented: 'of-a-new-kind' });
  assert.ok(!unknown.includes('rented') && !unknown.includes('of-a-new-kind'), unknown);
});
test('a code that says something of a computer and of renting is told by who can change it', () => {
  const line = (ends: string) => after(slow((one) => { one.standing = [{ project: 'x', count: 2, why: 'gpu', since: null, ends_by: ends, on: null, needs_cores: null, free_cores: null, ceiling: null }]; }), '2 jobs of x');
  assert.equal(line('project'), 'It needs a graphics card, and no rented computer has one.');
  assert.equal(line('person'), 'On several computers: no graphics card. You can change that.');
});
test('a reason of renting names none of the computers here, also where the page knows of one alone', () => {
  const alone = (why: string, ends: string) => answered(ANSWERS.slow, (one) => { one.groups.splice(1); one.groups[0]!.computers.splice(1); one.groups[0]!.hidden.computers = 0; one.standing = [{ project: 'x', count: 2, why, since: null, ends_by: ends, on: null, needs_cores: null, free_cores: null, ceiling: null }]; })(HANNA);
  assert.equal(after(alone('lacks', 'by-itself'), '2 jobs of x'), 'Anvil: a program is missing or too old.');
  assert.equal(after(alone('lacks', 'project'), '2 jobs of x'), 'The reason is not known.');
  assert.equal(after(alone('client-file', 'project'), '2 jobs of x'), 'One of its files is also in a client\'s repository, so it may not run on a rented computer.');
  assert.equal(after(alone('money-used-up', 'person'), '2 jobs of x'), 'The money for renting is used up.');
});
/** What one card says, from its name to the next one. */
const cardOf = (page: Page, name: string) => { const lines = page.lines(); const from = lines.indexOf(name); return lines.slice(from, from + 8); };
test('#computers-no-jobs: a computer whose settings give jobs no cores says until when, and nothing on its card reads as a fault', () => {
  const page = reach('computers-no-jobs');
  says(page, 'No jobs run here until 18:00.', 'No jobs run here for now.', 'No jobs run on Mill until 18:00.');
  assert.ok(page.says('In use 1Free'), page.lines().join('\n'));
  saysNot(page, 'at most 0', 'No jobs run on Weir', 'Jobs 0, at most');
  assert.equal(cardOf(page, 'Attic').includes('No jobs run here for now.'), true, page.lines().join('\n'));
  /** An hour that is over is no promise any more, and one that does not answer says only that. */
  const late = answered(ANSWERS.well, (one) => { for (const machine of one.groups[0]!.computers) machine.no_cores = { until: one.at }; one.groups[0]!.ceiling = 0; })(HANNA);
  says(late, 'No jobs run here for now.');
  saysNot(answered(ANSWERS.well, (one) => { for (const machine of one.groups[0]!.computers) Object.assign(machine, { state: 'silent', since: null, no_cores: { until: null } }); })(HANNA), 'No jobs run');
});
test('who may not pause hears of a pause of everything by its end alone', () => {
  const told = (until: string | null) => answered(ANSWERS.well, (one) => { one.may_steer = false; delete one.pause; Object.assign(one.state!, { is: 'broken', paused: { until } }); })(HANNA);
  assert.ok(told(null).says('Everything is paused.'));
  saysNot(told(null), 'until you resume', 'still run', 'New work starts again');
  assert.ok(told('2031-03-10T23:00:00Z').says('New work starts again at'));
});

const sent = (page: Page) => page.machines!.asked.filter((one) => one.do);
const modeButtons = (page: Page) => page.buttons().filter(({ act }) => /^(mode-|full|shared)/.test(act ?? '')).map(({ act }) => act);
test('#computers-mode-more, #computers-mode-fewer: while nobody has said a word one quiet button offers the other mode, and only where the two differ', () => {
  const more = reach('computers-mode-more');
  assert.equal(more.button('Give jobs more cores').look.includes('sm'), true);
  says(reach('computers-mode-fewer'), 'Give jobs fewer cores');
  assert.equal(more.lines().filter((line) => line.startsWith('They share one processor')).length, 1);
  for (const change of [moded('shared', 'seen', { cores: { full: 8, shared: 8 } }), moded('shared', 'seen', { cores: { full: null, shared: 8 } }), moded('shared', 'person', { cores: { full: 8, shared: 8 } }), (written: Written) => { written.groups[0]!.mode = null; }]) assert.deepEqual(modeButtons(well(change)), []);
  assert.deepEqual(modeButtons(reach('computers-well')), []);
});
test('#computers-mode-choice: a touch opens the times of "Not now" with what will change, and nothing is sent before one is chosen', () => {
  const page = reach('computers-mode-choice');
  says(page, 'Jobs may then take up to 11 cores, now up to 8.', 'For an hour', 'Until this evening', 'Until tomorrow morning', 'Until another day…', 'Not now');
  assert.deepEqual(modeButtons(page), ['mode-until', 'mode-until', 'mode-until', 'mode-days', 'mode-not-now']);
  assert.deepEqual(sent(page), []);
  const fewer = well(moded('full'));
  fewer.press('Give jobs fewer cores');
  says(fewer, 'Jobs may then take up to 8 cores, now up to 11.');
  page.press('For an hour');
  assert.deepEqual(sent(page).map((one) => one.do), ['full']);
  says(page, 'Jobs may take up to 11 cores until 11:42.', 'End it');
});
test('#computers-mode-not-now: "Not now" closes the choice, and nothing is sent', () => {
  const page = reach('computers-mode-not-now');
  assert.deepEqual([modeButtons(page), sent(page)], [['mode-ask'], []]);
});
test('#computers-mode-days, #computers-mode-day: another day is chosen by its name, is sent as that name, and the card says when it begins', () => {
  const days = reach('computers-mode-days');
  says(days, 'Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Not now');
  saysNot(days, 'Wednesday', 'For an hour');
  const page = reach('computers-mode-day');
  assert.deepEqual(sent(page).map(({ do: what, day }) => [what, day]), [['full', 'saturday']]);
  says(page, 'Jobs may take up to 11 cores until Saturday, 0:00.');
});
test('a day that begins at another moment for the desk than for the person is not offered', () => {
  const page = answered(ANSWERS.well, moded('shared'), (before) => { before.machines!.zone = 'UTC'; })(HANNA);
  page.press('Give jobs more cores');
  says(page, 'For an hour');
  saysNot(page, 'Until another day');
});
test('the days stand right before and right after midnight', () => {
  for (const at of ['23:59', '0:01']) {
    const written = structuredClone(ANSWERS.well) as Written;
    moded('shared')(written);
    const page = toComputers(open(HANNA, () => {}, { written, at: clock(at) }));
    page.press('Give jobs more cores');
    page.press('Until another day…');
    assert.equal(page.buttons().filter(({ act }) => act === 'mode-day').length, 5);
    assert.ok(page.lines().includes('Friday'), `${at}\n${page.lines().join('\n')}`);
  }
});
test('a time more than a day ahead is not offered, for Engine Room takes the next such hour', () => {
  const written = structuredClone(ANSWERS.well) as Written;
  moded('shared')(written);
  const page = toComputers(open(HANNA, () => {}, { written, at: clock('2:00') }));
  page.press('Give jobs more cores');
  says(page, 'For an hour', 'Until this evening');
  saysNot(page, 'Until tomorrow morning');
});
test('where the clocks go back, a time that comes for the second time is not offered', () => {
  const written = structuredClone(ANSWERS.well) as Written;
  moded('shared')(written);
  const opened = open(HANNA, () => {}, { written, at: '2027-04-03T13:10:00.000Z' });
  opened.machines!.zone = 'Pacific/Auckland';
  const page = toComputers(opened);
  page.press('Give jobs more cores');
  says(page, 'Until tomorrow morning');
  saysNot(page, 'For an hour');
});
test('"Until this evening" pressed in the last minute before it says that the time is over, and nothing is sent', () => {
  const written = structuredClone(ANSWERS.well) as Written;
  moded('shared')(written);
  const page = toComputers(open(HANNA, () => {}, { written, at: '2026-12-23T12:14:30.000Z' }));
  page.press('Give jobs more cores');
  page.press('Until this evening');
  says(page, 'Nothing has changed. That time is over.', 'Give jobs more cores');
  assert.deepEqual(sent(page), []);
});
test('#computers-mode-full, #computers-mode-shared: a word by hand says until when, and "End it" ends it; who may only look reads it and has no button', () => {
  const full = reach('computers-mode-full');
  says(full, 'Jobs may take up to 11 cores until 17:30.', 'End it');
  says(reach('computers-mode-shared'), 'Jobs may take only 8 cores until tomorrow, 5:30.');
  full.press('End it');
  assert.deepEqual(sent(full), [{ do: 'full-end', group: 'Anvil', saw: { is: 'full', since: null, until: '2026-12-23T11:45:00.000Z' } }]);
  says(full, 'Give jobs more cores');
  const looks = well((written) => { moded('full', 'person')(written); written.may_steer = false; delete written.pause; });
  says(looks, 'Jobs may take up to 11 cores until 17:30.');
  assert.deepEqual(modeButtons(looks), []);
});
test('during a pause of everything, for a silent computer and for a name that reads as an option there is no button', () => {
  assert.deepEqual(modeButtons(answered(ANSWERS.paused, moded('shared'))(HANNA)), []);
  assert.deepEqual(modeButtons(well((written) => { moded('shared')(written); for (const machine of written.groups[0]!.computers) machine.state = 'silent'; })), []);
  assert.deepEqual(modeButtons(well((written) => { moded('shared')(written); written.groups[0]!.name = '--all'; })), []);
});
test('#computers-mode-under-way, #computers-mode-refused: what became of it stands on the card', () => {
  const under = reach('computers-mode-under-way');
  says(under, 'Asking the computers…');
  assert.equal(under.button('Give jobs more cores').off, true);
  says(reach('computers-mode-refused'), 'Engine Room refused it: this page may look and may not change anything.');
});
test('a lapsed request for a mode asks again for the same end', () => {
  const page = well(moded('shared'));
  page.machines!.becomes = { became: 'lapsed' };
  page.press('Give jobs more cores');
  page.press('For an hour');
  says(page, 'Try again');
  page.machines!.becomes = null;
  page.press('Try again');
  const [first, second] = sent(page);
  assert.deepEqual(second, first);
  says(page, 'Jobs may take up to 11 cores until 11:42.');
});
test('where jobs may have no cores and one still runs, the bar says only what they use', () => {
  const none = well((written) => { Object.assign(written.groups[0]!, { ceiling: 0, used_by_jobs: 1, used_cores: 2 }); written.groups[0]!.runs.splice(1); });
  assert.ok(none.says('Jobs 1Other work'), none.lines().join('\n'));
  saysNot(none, 'at most 0');
});
test('whoever may only look does not read that they can change what waits', () => {
  const stands = (maySteer: boolean) => slow((written) => { written.may_steer = maySteer; if (!maySteer) delete written.pause; written.standing = [{ project: 'x', count: 2, why: 'card-says-no', since: null, ends_by: 'person', on: null, needs_cores: null, free_cores: null, ceiling: null }]; });
  says(stands(true), 'Rented computers may not take this work. You can change that.');
  says(stands(false), 'Rented computers may not take this work.');
});

const pressed = (page: Page) => sent(page).map(({ do: what, project, computer, until }) => [what, computer, project, until].filter((one) => one !== undefined));
test('#computers-first-button, #computers-first-choice, #computers-first-choice-instead: each group of a named project has the button, which opens the choice in its row and says what it replaces', () => {
  const button = reach('computers-first-button');
  assert.equal(button.buttons().filter(({ act }) => act === 'first-ask').length, 2);
  const choice = reach('computers-first-choice');
  says(choice, 'Jobs of harbour then go first.', 'For two hours', 'Until this evening', 'Until tomorrow morning', 'Not now');
  choice.press('Not now');
  saysNot(choice, 'then go first');
  says(reach('computers-first-choice-instead'), 'Jobs of letters go first until 16:00.', 'Jobs of harbour then go first, in place of letters.');
  const nameless = answered(ANSWERS.slow, words(''))(HANNA);
  nameless.press('I am waiting for this');
  says(nameless, 'Jobs of harbour then go first, in place of a project without a name here.');
});
test('a project that waits for several reasons has “I am waiting for this” on its first group alone', () => {
  const again = words(null, (written) => { written.standing = [written.standing![0]!, { ...written.standing![0]!, why: 'hot', count: 2 }]; });
  const page = answered(ANSWERS.slow, again)(HANNA);
  assert.equal(page.buttons().filter(({ act }) => act === 'first-ask').length, 1);
});
test('"For two hours" is sent with the whole name of the project, and the card then says until when, with no button on that group', () => {
  const page = answered(ANSWERS.slow, words())(HANNA);
  page.press('I am waiting for this');
  page.press('For two hours');
  assert.deepEqual(pressed(page), [['first', 'brook/harbour', '2026-12-23T06:57:03.200Z']]);
  says(page, 'Jobs of harbour go first until 12:42.', 'End it');
  assert.equal(page.buttons().filter(({ act }) => act === 'first-ask').length, 1);
});
test('#computers-first-set, #computers-first-nameless: "End it" ends what the card showed, and a project without a name here has no button', () => {
  const page = reach('computers-first-set');
  says(page, 'Jobs of harbour go first until 16:00.');
  page.press('End it');
  assert.deepEqual(pressed(page), [['first-end', 'brook/harbour']]);
  saysNot(page, 'go first until');
  const nameless = reach('computers-first-nameless');
  says(nameless, 'Jobs of a project without a name here go first until 16:00.');
  assert.deepEqual(nameless.buttons().filter(({ act }) => act === 'first-end'), []);
  /** It stands there also when nothing of it waits, and an hour that is over is gone. */
  const empty = answered(ANSWERS.well, words('brook/lantern', (written) => { written.standing = []; written.waiting = []; written.waiting_hidden = 0; }))(HANNA);
  says(empty, 'Jobs of lantern go first until 16:00.');
  saysNot(answered(ANSWERS.well, words(null, (written) => { written.first = { project: 'brook/lantern', by: 'person', typed_on: null, since: written.at, until: clock('9:00') }; }))(HANNA), 'go first');
});
test('no button to go first where Engine Room says nothing of it, during a pause of everything, or for whoever may only look', () => {
  for (const change of [() => {}, words(null, (written) => { written.pause = { on: true, by: 'person', since: written.at, reaches: { computers: 1, hidden: 0 } }; }), words(null, (written) => { written.may_steer = false; delete written.pause; })]) {
    assert.deepEqual(answered(ANSWERS.slow, change)(HANNA).buttons().filter(({ act }) => act?.startsWith('first')), []);
  }
});
test('#computers-first-refused: what became of it stands under the heading', () => {
  says(reach('computers-first-refused'), 'Engine Room refused it: this page may look and may not change anything.');
});
test('a lapsed request to go first asks again for the same end', () => {
  const page = answered(ANSWERS.slow, words())(HANNA);
  page.machines!.becomes = { became: 'lapsed' };
  page.press('I am waiting for this');
  page.press('For two hours');
  page.machines!.becomes = null;
  page.press('Try again');
  const [one, other] = sent(page);
  assert.deepEqual(other, one);
  says(page, 'Jobs of harbour go first until 12:42.');
});
test('#computers-kept-off: the card says until when and why a project keeps off, and "End it" lets it back', () => {
  const page = reach('computers-kept-off');
  says(page, 'Jobs of harbour keep off this computer until tomorrow, 6:00: “harbour release”. What runs here finishes.', 'And 1 more project keeps off a computer.');
  page.press('End it');
  assert.deepEqual(pressed(page), [['avoid-end', 'Anvil', 'brook/harbour']]);
  saysNot(page, 'keep off this computer');
  const nameless = answered(ANSWERS.well, words(null, (written) => { written.avoids = [{ project: null, by: 'person', typed_on: null, since: written.at, until: clock('18:00'), on: 'Anvil', why: 'lunch' }]; }))(HANNA);
  says(nameless, 'Jobs of a project without a name here keep off this computer until 18:00: “lunch”.');
  assert.deepEqual(nameless.buttons().filter(({ act }) => act === 'avoid-end'), []);
});
test('#computers-kept-off-group: a group that a project keeps off says until when and why, job by job too', () => {
  const page = reach('computers-kept-off-group');
  assert.ok(page.says('The project keeps off Anvil until tomorrow, 6:00: “harbour release”.'));
  page.press('one-by-one');
  assert.equal(page.lines().filter((line) => line.includes('Anvil: the project keeps off it until tomorrow, 6:00.')).length, 2);
  const endless = answered(ANSWERS.slow, words(null, (written) => { written.waiting = [{ project: 'brook/harbour', title: 'all tests', since: written.at, system: 'any', why: 'nobody-takes-work', on: null, ahead: 0, not_rented: null, starts_about: null, reasons: [{ on: 'Anvil', why: 'kept-off', program: null }] }]; written.standing = []; }))(HANNA);
  endless.press('one-by-one');
  assert.ok(endless.lines().some((line) => line.includes('Anvil: the project keeps off it for now.')));
});
test('a card of several computers names the one that a project keeps off, and says that what runs there finishes only while it does', () => {
  const page = answered(ANSWERS.well, words(null, (written) => { Object.assign(written.groups[0]!, { computers: [{ name: 'Anvil', state: 'works', since: null }, { name: 'Weir', state: 'works', since: null }], runs: [] }); written.avoids = [{ project: 'brook/harbour', by: 'person', typed_on: null, since: written.at, until: clock('18:00'), on: 'Weir', why: 'lunch' }]; }))(HANNA);
  says(page, 'Jobs of harbour keep off Weir until 18:00: “lunch”.');
  saysNot(page, 'What runs here finishes.');
});
test('#computers-kept-away: a word on a computer that no card stands for is a line under the computers, and "End it" ends it', () => {
  const page = reach('computers-kept-away');
  says(page, 'Jobs of harbour keep off Attic until tomorrow, 6:00: “harbour release”.');
  saysNot(page, 'What runs here finishes.');
  page.press('End it');
  assert.deepEqual(pressed(page), [['avoid-end', 'Attic', 'brook/harbour']]);
  saysNot(page, 'keep off Attic');
});
test('#computers-shares, #computers-shares-failed, #computers-shares-elsewhere: a job in parts says how far it is and where else it runs', () => {
  says(reach('computers-shares'), '3 of 8 parts done, 2 run now.');
  saysNot(reach('computers-shares'), 'Parts also run', 'failed');
  says(reach('computers-shares-failed'), '3 of 8 parts done, 1 failed, 5 wait.');
  says(reach('computers-shares-no-result'), '8 of 8 parts done, 1 failed, 1 gave no result.');
  says(reach('computers-shares-elsewhere'), '4 of 8 parts done, 1 failed, 3 run now.', 'Parts also run on Heron and Mill.');
  assert.equal(reach('computers-first-much').says('11 of 24 parts done, 2 failed, 3 run now.'), true);
});
