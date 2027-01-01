import assert from 'node:assert/strict';
import test from 'node:test';
import type { Standing } from '../../../src/computers/domain/standing.ts';
import { readStatus } from '../../../src/computers/forms/status.ts';
import byHand from '../../saved/computers/status/First, kept off and a job in shares.json' with { type: 'json' };
import first from '../../saved/computers/status/1.json' with { type: 'json' };
import minute from '../../saved/computers/status/An ordinary minute.json' with { type: 'json' };
import newer from '../../saved/computers/status/An ordinary minute of 0.3.1.json' with { type: 'json' };
import partOut from '../../saved/computers/status/One of two computers with one processor out.json' with { type: 'json' };
import nobody from '../../saved/computers/status/A job that nobody can take.json' with { type: 'json' };
import reader from '../../saved/computers/status/A reader who may not steer and sees one area.json' with { type: 'json' };
import silent from '../../saved/computers/status/A silent computer and one short of memory.json' with { type: 'json' };
import transcribes from '../../saved/computers/status/A transcription and a trial of 0.4.0.json' with { type: 'json' };
import after from '../../saved/computers/status/After out.json' with { type: 'json' };
import held from '../../saved/computers/status/One computer out by a person and one by a program.json' with { type: 'json' };
import ended from '../../saved/computers/status/Refused, connection-ended.json' with { type: 'json' };
import notSteer from '../../saved/computers/status/Refused, may-not-steer.json' with { type: 'json' };
import unknown from '../../saved/computers/status/Refused, unknown-group.json' with { type: 'json' };

const SAVED = { first, minute, newer, partOut, nobody, reader, silent, after, held, transcribes };
function standingOf(text: string): Standing { const told = readStatus(text); if (told?.kind !== 'standing') throw new Error(`it says ${JSON.stringify(told)}`); return told.standing; }
const ordinary = () => structuredClone(minute) as any;

test('every answer that Engine Room really wrote is read, and nothing of it that the page does not draw goes on', () => {
  for (const [name, raw] of Object.entries(SAVED)) {
    const standing = standingOf(JSON.stringify(raw));
    assert.deepEqual([standing.groups.length, standing.waiting.length, standing.unseenWaiting, standing.unusual.length, standing.rented === null], [raw.groups.length, raw.waiting.length, raw.waiting_hidden, raw.unusual.length, raw.rented === null], name);
    for (const field of ['tree', 'command_sum', 'typed_on', 'typed_at', 'disk_free_mb', 'number', '5e0b7c41']) assert.ok(!JSON.stringify(standing).includes(field), `${name}: ${field}`);
  }
});
test('the refusals that Engine Room wrote are told by their codes, and what came to the form since changes nothing', () => {
  assert.deepEqual([ended, notSteer, unknown].map((one) => readStatus(JSON.stringify(one))), ['connection-ended', 'may-not-steer', 'unknown-group'].map((code) => ({ kind: 'refused', code })));
  const { wrong_tuning: _, ...without } = structuredClone(minute) as any;
  assert.deepEqual(readStatus(JSON.stringify(minute)), readStatus(JSON.stringify(without)));
  assert.deepEqual(readStatus(JSON.stringify({ ...without, wrong_tuning: [{ path: 'a', why: 'b', holds: 1 }] })), readStatus(JSON.stringify(without)));
});
test('it reads who may steer, what is held and by whom, what waits and why', () => {
  const [mine, others, stopped, none] = [minute, reader, held, nobody].map((one) => standingOf(JSON.stringify(one))) as [Standing, Standing, Standing, Standing];
  assert.deepEqual([mine.at, mine.maySteer, others.maySteer, others.groups.at(-1)], ['2027-04-14T12:10:00.000Z', true, false, { name: null, held: null, limits: [], ownJobs: false, machines: [], runs: [], unseen: { jobs: 1, machines: 1 }, usage: null }]);
  assert.deepEqual(mine.groups[0]?.runs, [{ project: 'brook/tidebook', title: 'Tides page', on: 'Anvil', since: '2027-04-14T12:06:05.000Z', usual: 360, state: 'runs' }]);
  assert.deepEqual(stopped.groups.map(({ held: by }) => by), [[{ by: 'person', why: 'Needed for a call', until: null, on: null }], [{ by: 'program', why: 'Recording a film', until: '2027-04-14T12:40:00.000Z', on: null }], []]);
  assert.equal(none.waiting[0]?.since, new Date(nobody.waiting[0]!.since).toISOString());
  assert.deepEqual(none.waiting[0]?.reasons, [...[['Anvil', 'out'], ['Heron', 'system'], ['Gable', 'may-not-go']].map(([on, why]) => ({ on, why, program: null, needs: null, free: null }))]);
});
test('it reads which of a group is out, whose disk leaves room for its own work alone, and how many cores are missing, and an older queue says none of it', () => {
  const [part, now, before] = [partOut, newer, minute].map((one) => standingOf(JSON.stringify(one))) as [Standing, Standing, Standing];
  assert.deepEqual(part.groups.find(({ name }) => name === 'Desk')?.held, [{ by: 'person', why: 'Needed for a call', until: null, on: ['Heron'] }]);
  const cores = ({ waiting }: Standing) => waiting.flatMap(({ reasons }) => reasons.filter(({ why }) => why === 'cores').map(({ on, needs, free }) => [on, needs, free]));
  assert.deepEqual([cores(now), cores(before).flatMap(([, ...rest]) => rest).every((one) => one === null)], [[['Anvil', 5, 2], ['Gable', 3, 1]], true]);
  const own = (said: unknown) => { const one = ordinary(); one.groups[0].only_own_jobs = said; return standingOf(JSON.stringify(one)).groups[0]?.ownJobs; };
  assert.deepEqual([true, false, null, undefined, 'true', 1].map(own), [true, false, false, false, false, false]);
});
test('it reads of queue 0.4.0 that one pause holds a whole group, and nothing of its graphics cards', () => {
  const { groups, waiting } = standingOf(JSON.stringify(transcribes));
  assert.deepEqual(groups.map(({ name, held: by }) => [name, by]), [['Desk', [{ by: 'program', why: 'transcription', until: '2027-04-14T12:11:00.000Z', on: null }]], ['Anvil', [{ by: 'program', why: 'a trial', until: '2027-04-14T13:59:40.000Z', on: null }]]]);
  assert.deepEqual(waiting[0]?.reasons.map(({ on, why }) => [on, why]), [['Heron', 'system'], ['Mill', 'out'], ['Anvil', 'out']]);
  assert.doesNotMatch(JSON.stringify([groups, waiting]), /gpu/);
});
test('an answer from which something is missing that says how much was left out is no answer at all', () => {
  const breaks: ((one: any) => void)[] = [
    (one) => { delete one.at; }, (one) => { one.at = 'yesterday'; }, (one) => { one.at = '2027-04-14'; }, (one) => { delete one.form; }, (one) => { one.form = '1'; }, (one) => { one.form = 0; }, (one) => { one.groups = {}; }, (one) => { one.groups[0] = null; },
    (one) => { delete one.groups[1].hidden; }, (one) => { one.groups[1].hidden.jobs = -1; }, (one) => { one.groups[1].hidden.computers = 'some'; }, (one) => { one.groups[1].runs = null; }, (one) => { one.groups[0].held = 'person'; }, (one) => { one.groups[0].limits = [7]; },
    (one) => { delete one.waiting_hidden; }, (one) => { one.waiting = [null]; }, (one) => { delete one.rented; }, (one) => { one.rented = { on: true }; }, (one) => { delete one.unusual; }, (one) => { one.refused = 7; },
  ];
  for (const change of breaks) { const one = ordinary(); change(one); assert.equal(readStatus(JSON.stringify(one)), null, String(change)); }
  for (const text of ['', 'null', '[]', '7', '"standing"', '{', '{}']) assert.equal(readStatus(text), null, text);
});
test('one that is only unclear in a part stands with that part unsaid, and nothing unsaid opens anything', () => {
  const one = ordinary();
  delete one.may_steer;
  Object.assign(one.groups[0].computers[0], { name: '  ', state: 7, since: 'soon', load_percent: -3 });
  Object.assign(one.groups[2].runs[0], { title: 'a'.repeat(301), usual_seconds: '9', since: null });
  Object.assign(one.waiting[0], { reasons: 'none', starts_about: 'later', since: 'a while', ahead: null });
  const { maySteer, groups, waiting } = standingOf(JSON.stringify(one));
  assert.deepEqual([maySteer, groups[0]?.machines, groups[2]?.runs[0]?.title, groups[2]?.runs[0]?.usual, waiting[0]?.reasons, waiting[0]?.startsAbout, waiting[0]?.since, waiting[0]?.ahead], [false, [{ name: null, state: null, since: null }], null, null, [], null, null, null]);
  for (const yes of ['true', 1, {}]) assert.equal(standingOf(JSON.stringify({ ...one, may_steer: yes })).maySteer, false);
});
test('whether something is held or rented is said, or nobody knows it', () => {
  const one = ordinary();
  one.groups[0].held = null;
  one.rented = { ...first.rented, on: null };
  const { groups, rented } = standingOf(JSON.stringify(one));
  assert.deepEqual([groups[0]?.held, groups[1]?.held, rented?.on], [null, [], null]);
  for (const on of ['true', 1, undefined]) assert.equal(standingOf(JSON.stringify({ ...one, rented: { ...one.rented, on } })).rented?.on, null);
});
test('a word that nobody here knows stays the word that came, and a later form is called one', () => {
  const one = ordinary();
  one.groups[0].limits = ['on-the-moon'];
  one.waiting[0].why = 'of-its-own-will';
  const { groups, waiting } = standingOf(JSON.stringify(one));
  assert.deepEqual([groups[0]?.limits, waiting[0]?.why], [['on-the-moon'], 'of-its-own-will']);
  assert.deepEqual(readStatus(JSON.stringify({ form: 2, anything: [] })), { kind: 'newer' });
  assert.deepEqual(readStatus('{ "form": 1, "refused": "some-day" }'), { kind: 'refused', code: 'some-day' });
});

test('the cores of a group are read as other numbers are, its load is passed over, and the form stays 1', () => {
  const read = (more: object) => { const one = ordinary(); Object.assign(one.groups[0], more); const [group] = standingOf(JSON.stringify(one)).groups; return group!.usage; };
  const unknown = { cores: null, used: null, byJobs: null, ceiling: null };
  assert.deepEqual(read({ processors: 14, used_cores: 10.1, used_by_jobs: 9, ceiling: 14, used_at: '2027-04-14T12:10:00Z' }), { cores: 14, used: 10.1, byJobs: 9, ceiling: 14 });
  assert.equal(read({}), null);
  assert.deepEqual(read({ processors: null, used_cores: null }), unknown);
  assert.deepEqual(read({ processors: '14', used_cores: -1 }), unknown);
});
test('it reads the mode of a computer only when it is whole, and an older queue says none', () => {
  const full = { is: 'full', by: 'person', since: '2027-04-14T12:00:00Z', until: '2027-04-14T16:00:00Z', cores: { full: 13, shared: 10 } };
  const mode = (said: unknown) => { const one = ordinary(); if (said !== undefined) one.groups[0].mode = said; return standingOf(JSON.stringify(one)).groups[0]?.mode; };
  assert.deepEqual(mode(full), { is: 'full', by: 'person', since: '2027-04-14T12:00:00.000Z', until: '2027-04-14T16:00:00.000Z', cores: { full: 13, shared: 10 } });
  assert.deepEqual(mode({ ...full, is: 'shared', by: 'seen', until: null })?.until, null);
  assert.equal(mode(undefined), undefined);
  for (const said of [null, 7, { ...full, is: 'half' }, { ...full, by: null }, { ...full, until: null }, { ...full, cores: { full: 13, shared: null } }]) assert.equal(mode(said), null, JSON.stringify(said));
});

test('it reads which project goes first, which keeps off a computer and how far a job in parts is, and an older queue says none of it', () => {
  const { first: goes, avoids, avoidsHidden, groups, waiting } = standingOf(JSON.stringify(byHand));
  assert.deepEqual([goes, avoids, avoidsHidden], [{ project: 'brook/harbour', since: '2027-04-14T08:12:00.000Z', until: '2027-04-14T16:00:00.000Z' }, [{ project: 'brook/harbour', since: '2027-04-14T08:12:00.000Z', until: '2027-04-15T06:00:00.000Z', on: 'Anvil', why: 'harbour release' }], 0]);
  assert.deepEqual(groups[0]?.runs[0]?.shares, { of: 8, done: 3, red: 1, didNotRun: 0, waits: 3, running: ['Anvil', null] });
  assert.equal(waiting[0]?.why, 'nobody-takes-work');
  assert.deepEqual(waiting[0]?.reasons, [{ on: 'Anvil', why: 'kept-off', program: null, needs: null, free: null, until: '2027-04-15T06:00:00.000Z', because: 'harbour release' }]);
  const older = standingOf(JSON.stringify(minute));
  assert.deepEqual(['first' in older, 'avoids' in older, 'avoidsHidden' in older, older.groups[0]?.runs[0]?.shares], [false, false, false, undefined]);
});
test('no project goes first only when Engine Room says null, and a word or a part of a job that is not whole is not said', () => {
  const read = (change: (one: any) => void) => { const one = structuredClone(byHand) as any; change(one); return standingOf(JSON.stringify(one)); };
  assert.equal(read((one) => { one.first = null; }).first, null);
  for (const said of [7, 'brook/harbour', { project: 'x' }, { project: 'x', until: 'later' }]) assert.equal('first' in read((one) => { one.first = said; }), false, JSON.stringify(said));
  assert.equal(read((one) => { one.first.project = null; }).first?.project, null);
  assert.deepEqual(read((one) => { one.avoids[0].until = null; }).avoids, []);
  for (const [said, counted] of [[2, 2], [undefined, 0]]) assert.equal(read((one) => { one.groups[0].runs[0].shares.did_not_run = said; }).groups[0]?.runs[0]?.shares?.didNotRun, counted);
  for (const change of [(its: any) => { its.of = 0; }, (its: any) => { delete its.red; }, (its: any) => { its.running = 2; }]) assert.equal(read((one) => { change(one.groups[0].runs[0].shares); }).groups[0]?.runs[0]?.shares, undefined);
});
