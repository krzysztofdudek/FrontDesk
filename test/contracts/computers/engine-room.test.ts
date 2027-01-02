import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { invented } from '../../../sim/ports/computers/engine-room.ts';
import { makeRoom, type Written } from '../../../sim/things/engine-room.ts';
import { engineRoomBy } from '../../../src/computers/adapters/engine-room/command.ts';
import { isShown } from '../../../src/computers/domain/standing.ts';
import type { Setting } from '../../../src/computers/domain/settings.ts';
import { readList, readSet, type Listed } from '../../../src/computers/forms/settings.ts';
import type { Answered, EngineRoom } from '../../../src/computers/ports/engine-room.ts';
import { engineRoomFor, playing, type Says } from '../../driver/engine-room.ts';
import { savedText } from '../../driver/folder.ts';

const saved = (name: string) => savedText(`computers/status/${name}.json`);
const BEFORE = 'One computer out by a person and one by a program';
/** A name that a shell would take apart. */
const NAME = 'Gable; $(touch here) "and" more';
const PAUSE = { do: 'pause', group: NAME } as const;
const written = async () => { const said = JSON.parse(await saved(BEFORE)) as Written; said.groups.find(({ name }) => name === 'Gable')!.name = NAME; return said; };
const standingIn = (told: Answered) => { if (told === 'could not ask' || told.kind !== 'standing') throw new Error(`it said ${JSON.stringify(told)}`); return told.standing; };

type Day = 'ordinary' | 'ended' | 'silent' | 'refuses';
/** On the real side each question starts a program, so the contract asks no more than it has to. */
function contract(side: string, make: (t: TestContext, day: Day) => Promise<{ room: EngineRoom; hears?: () => Promise<string[][]> }>) {
  test(`${side} engine-room: an act is done, and the question after it says how the computers stand then, whatever stands in a name`, async (t) => {
    const { room, hears } = await make(t, 'ordinary');
    assert.equal(await room.act(PAUSE), 'done');
    const after = standingIn(await room.ask());
    assert.deepEqual([after.groups.map(({ name }) => name), after.maySteer, isShown(after, PAUSE)], [['Anvil', 'Heron', NAME], true, true]);
    if (hears) assert.deepEqual(await hears(), [['out', NAME], ['status', '--json']]);
  });
  test(`${side} engine-room: an end of the connection is told with its code, although it ends badly`, async (t) => {
    assert.deepEqual(await (await make(t, 'ended')).room.ask(), { kind: 'refused', code: 'connection-ended' });
  });
  test(`${side} engine-room: a refused act is told with its code`, async (t) => {
    assert.deepEqual(await (await make(t, 'refuses')).room.act(PAUSE), { refused: 'unknown-group' });
  });
  test(`${side} engine-room: silence is silence, and does not last for ever`, async (t) => {
    const { room } = await make(t, 'silent');
    assert.deepEqual(await Promise.all([room.ask(), room.act(PAUSE)]), ['could not ask', 'could not ask']);
  });
}

contract('simulated', async (_, day) => {
  const room = makeRoom(await written());
  if (day === 'ended') room.refuses = 'connection-ended';
  if (day === 'refuses') room.refusesActs = 'unknown-group';
  room.silent = day === 'silent';
  return { room: invented(room) };
});
const LIMITS = { limitMs: 10_000, largest: 100_000 };
const paused = async (): Promise<Says> => { const said = await written(); said.groups.find(({ name }) => name === NAME)!.held = [{ by: 'person', why: null, until: null }]; return { text: JSON.stringify(said) }; };
/** What the real command wrote to each of these calls, with invented names, and what it means here. */
const typed = async () => (JSON.parse(await savedText('computers/refusal/1.json')) as { typed: { typed: string; code: number; out?: string; err?: string; reads: string | null }[] }).typed;
const refusal = async (reads: string | null): Promise<Says> => { const one = (await typed()).find((of) => of.reads === reads); return { text: '', aside: one!.err!, code: one!.code }; };
const ENDED = { text: '{ "form": 1, "refused": "connection-ended" }\n', code: 1 };
contract('real', async (t, day) => {
  const { command, heard } = await engineRoomFor(t, day === 'silent' ? {} : { [`out ${NAME}`]: day === 'refuses' ? await refusal('unknown-group') : { text: 'done\n' }, 'status --json': day === 'ended' ? ENDED : await paused() });
  return { room: engineRoomBy(command, { ...LIMITS, ...day === 'silent' ? { limitMs: 300 } : {} }), hears: heard };
});
test('real engine-room: one that says too much is not listened to', async (t) => {
  assert.equal(await engineRoomBy((await engineRoomFor(t, { 'status --json': { text: await saved(BEFORE) } })).command, { ...LIMITS, largest: 1000 }).ask(), 'could not ask');
});
test('real engine-room: one that is not there is a silent one', async () => {
  assert.equal(await engineRoomBy({ program: 'no-such-program-anywhere', given: [] }, LIMITS).ask(), 'could not ask');
});

/** Everything else about the command holds with a program that is only played. */
const ENGINE = { program: 'engine-room', given: ['--quiet'] };
const saying = (says: Says) => engineRoomBy(ENGINE, LIMITS, playing({ '--quiet status --json': says })).ask();
test('simulated engine-room: the command that ends badly or gives no answer says nothing of the computers', async () => {
  const text = await saved(BEFORE);
  assert.equal(standingIn(await saying({ text })).groups.length, 3);
  for (const says of [{ text, code: 1 }, { text: text.slice(0, -5) }, { text: '', code: 1 }, { text: '' }]) assert.equal(await saying(says), 'could not ask');
  const broken = new Uint8Array([...new TextEncoder().encode(`${text.trimEnd().slice(0, -1)}, "more": "`), 0xff, ...new TextEncoder().encode('"}')]);
  assert.equal(await engineRoomBy(ENGINE, LIMITS, async () => ({ code: 0, said: broken })).ask(), 'could not ask');
});
test('simulated engine-room: the command tells a refusal and a newer form apart', async () => {
  assert.deepEqual(await saying({ text: '{ "form": 2, "computers": [] }' }), { kind: 'newer' });
  assert.deepEqual(await saying({ text: await saved('Refused, may-not-steer'), code: 1 }), { kind: 'refused', code: 'may-not-steer' });
});
test('simulated engine-room: a refusal for want of the key of the renting service is known, whatever that service is called', async () => {
  const aside = 'lease: renting needs the key of an account at ferry.example, and only a person at a terminal can give it. Type this there. Nothing changed\n';
  const room = engineRoomBy(ENGINE, LIMITS, playing({ '--quiet rent on': { text: '', aside, code: 1 } }));
  assert.deepEqual(await room.act({ do: 'rent-on' }), { refused: 'needs-key' });
});
test('simulated engine-room: the command gets each act as words of its own, after what the settings put before them', async () => {
  const heard: (readonly string[])[] = [];
  const room = engineRoomBy(ENGINE, LIMITS, async (program, given) => { heard.push([program, ...given]); throw new Error('silent'); });
  await room.ask();
  for (const act of [PAUSE, { do: 'resume', group: 'Gable' }, { do: 'pause-all' }, { do: 'resume-all', since: null }, { do: 'rent-on' }, { do: 'rent-off' }] as const) await room.act(act);
  /** A name that the command would read as an option never gets there. */
  for (const what of ['pause', 'resume'] as const) assert.equal(await room.act({ do: what, group: '--all' }), 'could not ask');
  assert.deepEqual(heard, [['status', '--json'], ['out', NAME], ['in', 'Gable'], ['pause'], ['go', 'on'], ['rent', 'on'], ['rent', 'off']].map((words) => ['engine-room', '--quiet', ...words]));
});
test('simulated engine-room: whether an act was done is said by the way the real command ends, and why it was not by its own words', async () => {
  for (const { code, out = '', err = '', reads, typed: words } of await typed()) {
    const came = await engineRoomBy(ENGINE, LIMITS, playing({ [`--quiet out ${NAME}`]: { text: out, aside: err, code } })).act(PAUSE);
    assert.deepEqual(came, code === 0 ? 'done' : reads === null ? 'could not ask' : { refused: reads }, `${words}: ${out}${err}`);
  }
  /** Whatever else a program writes when it fails is no refusal. */
  for (const aside of ['', 'Nothing changed', 'Error: spawn failed. Nothing changed', 'lease: something new']) assert.equal(await engineRoomBy(ENGINE, LIMITS, playing({ [`--quiet out ${NAME}`]: { text: '', aside, code: 1 } })).act(PAUSE), 'could not ask', aside);
});

/** The same for the pause of everything. The real adapter talks to a program that is only played, so that no more programs are started. */
type All = 'ordinary' | 'silent' | 'refuses';
const offering = (on: boolean) => async () => ({ ...await written(), pause: { on, reaches: { computers: 3, hidden: 0 } } });
const heardBy = (day: All) => async (): Promise<EngineRoom> => {
  const room = makeRoom(await offering(false)());
  if (day === 'refuses') room.refusesActs = 'may-not-steer';
  room.silent = day === 'silent';
  return invented(room);
};
const played = (day: All) => async (): Promise<EngineRoom> => {
  if (day === 'silent') return engineRoomBy(ENGINE, LIMITS, async () => { throw new Error('silent'); });
  const refused: Says = { text: '', aside: 'lease: this computer decides only about itself. Nothing changed\n', code: 1 };
  const done = day === 'refuses' ? refused : { text: 'done\n' };
  const after = JSON.stringify(await offering(true)()), before = JSON.stringify(await offering(false)());
  let isPaused = false;
  return engineRoomBy(ENGINE, LIMITS, async (program, given) => {
    const typed = given.join(' ');
    if (day === 'ordinary' && typed !== '--quiet status --json') isPaused = typed === '--quiet pause';
    return playing({ '--quiet pause': done, '--quiet go on': done, '--quiet status --json': { text: isPaused ? after : before } })(program, given);
  });
};
for (const [side, make] of [['simulated', heardBy], ['real', played]] as const) {
  test(`${side} engine-room: a pause of everything and its end are done, and the question after each says how it stands`, async () => {
    const room = await make('ordinary')();
    for (const act of [{ do: 'pause-all' }, { do: 'resume-all', since: null }] as const) {
      assert.equal(await room.act(act), 'done');
      assert.equal(isShown(standingIn(await room.ask()), act), true, act.do);
    }
  });
  test(`${side} engine-room: whoever may not steer is refused a pause of everything, and silence is silence`, async () => {
    assert.deepEqual(await (await make('refuses')()).act({ do: 'pause-all' }), { refused: 'may-not-steer' });
    assert.equal(await (await make('silent')()).act({ do: 'pause-all' }), 'could not ask');
  });
}
test('simulated engine-room: one more pause without an hour leaves the end of the one that runs, as the real queue does', async () => {
  const room = makeRoom(await offering(true)());
  Object.assign(room.written.pause!, { since: '2027-04-14T08:00:00Z', until: '2027-04-14T18:00:00Z' });
  assert.equal(await invented(room).act({ do: 'pause-all' }), 'done');
  assert.deepEqual([room.written.pause!['since'], room.written.pause!['until']], ['2027-04-14T08:00:00Z', '2027-04-14T18:00:00Z']);
});
test('simulated engine-room: the refusal of a computer that does not keep the queue is that of one that may not steer', async () => {
  const aside = 'lease: only somebody at the computer that keeps the queue can say this. Type it there. Nothing changed\n';
  assert.deepEqual(await engineRoomBy(ENGINE, LIMITS, playing({ '--quiet pause': { text: '', aside, code: 1 } })).act({ do: 'pause-all' }), { refused: 'may-not-steer' });
});

/** The same for the mode of a computer. */
const SAW = { is: 'shared', since: null, until: null } as const;
const TO_FULL = { saw: SAW, do: 'full', group: NAME, until: '2027-04-14T16:05:00.000Z', zone: 'UTC' } as const;
const moded = async (is: 'full' | 'shared', by: 'person' | 'seen') => { const said = await written(); said.groups.find(({ name }) => name === NAME)!.mode = { is, by, since: null, until: by === 'seen' ? null : '2027-04-14T16:05:00Z', cores: { full: 11, shared: 8 } }; return said; };
for (const [side, make] of [
  ['simulated', async (): Promise<EngineRoom> => invented(makeRoom(await moded('shared', 'seen')))],
  ['real', async (): Promise<EngineRoom> => {
    const [before, full] = [JSON.stringify(await moded('shared', 'seen')), JSON.stringify(await moded('full', 'person'))];
    let isFull = false;
    return engineRoomBy(ENGINE, LIMITS, async (program, given) => {
      const typed = given.join(' ');
      if (typed !== '--quiet status --json') isFull = !typed.endsWith('--end');
      return playing({ [`--quiet full ${NAME} --until 16:05`]: { text: 'done\n' }, [`--quiet full ${NAME} --end`]: { text: 'done\n' }, '--quiet status --json': { text: isFull ? full : before } })(program, given);
    });
  }],
] as const) {
  test(`${side} engine-room: a mode and its end are done, and the question after each says which holds`, async () => {
    const room = await make();
    for (const act of [TO_FULL, { do: 'full-end', group: NAME, saw: SAW }] as const) {
      assert.equal(await room.act(act), 'done');
      assert.equal(isShown(standingIn(await room.ask()), act), true, act.do);
    }
  });
}
test('simulated engine-room: the command gets a mode with the hour of this computer, and a name that reads as an option never', async () => {
  const heard: string[] = [];
  const room = engineRoomBy(ENGINE, LIMITS, async (_, given) => { heard.push(given.join(' ')); throw new Error('silent'); });
  for (const act of [TO_FULL, { saw: SAW, do: 'shared', group: 'Gable', until: '2027-04-14T01:15:00.000Z', zone: 'Asia/Kathmandu' }, { saw: SAW, do: 'full', group: 'Gable', until: '2027-04-14T01:15:00.000Z' }, { saw: SAW, do: 'shared', group: 'Gable', until: '2027-04-16T22:00:00.000Z', day: 'saturday', zone: 'UTC' }, { saw: SAW, do: 'full-end', group: 'Gable' }, { saw: SAW, do: 'shared-end', group: 'Gable' }, { saw: SAW, do: 'full-end', group: '--all' }] as const) await room.act(act);
  assert.deepEqual(heard, [`full ${NAME} --until 16:05`, 'shared Gable --until 7:00', 'shared Gable --until saturday', 'full Gable --end', 'shared Gable --end'].map((words) => `--quiet ${words}`));
});

/** The same for the project that goes first and the one that keeps off. */
const WORD = { project: 'brook/harbour', since: '2027-04-14T08:12:00.000Z', until: '2027-04-14T16:05:00.000Z' };
const TO_FIRST = { do: 'first', project: 'brook/harbour', until: '2027-04-14T16:05:00.000Z', zone: 'UTC', saw: null } as const;
const AVOID_END = { do: 'avoid-end', computer: NAME, project: 'brook/harbour', saw: { since: WORD.since, until: WORD.until } } as const;
const saidWord = { project: 'brook/harbour', by: 'person', typed_on: null, since: '2027-04-14T08:12:00Z', until: '2027-04-14T16:05:00Z' };
const worded = async (goes: boolean, kept: boolean) => ({ ...await written(), first: goes ? saidWord : null, avoids: kept ? [{ ...saidWord, on: NAME, why: 'harbour release' }] : [], avoids_hidden: 0 });
for (const [side, make] of [
  ['simulated', async (): Promise<EngineRoom> => invented(makeRoom(await worded(false, true)))],
  ['real', async (): Promise<EngineRoom> => {
    let [goes, kept] = [false, true];
    return engineRoomBy(ENGINE, LIMITS, async (program, given) => {
      const typed = given.join(' ');
      if (typed.startsWith('--quiet first')) goes = !typed.endsWith('--end');
      if (typed.startsWith('--quiet avoid')) kept = false;
      return playing({ '--quiet first --project brook/harbour --until 16:05': { text: 'done\n' }, '--quiet first --project brook/harbour --end': { text: 'done\n' }, [`--quiet avoid ${NAME} --project brook/harbour --end`]: { text: 'done\n' }, '--quiet status --json': { text: JSON.stringify(await worded(goes, kept)) } })(program, given);
    });
  }],
] as const) {
  test(`${side} engine-room: a project goes first and no longer, and one that keeps off is let back, and the question after each says how it stands`, async () => {
    const room = await make();
    for (const act of [TO_FIRST, { do: 'first-end', project: 'brook/harbour', saw: WORD }, AVOID_END] as const) {
      assert.equal(await room.act(act), 'done');
      assert.equal(isShown(standingIn(await room.ask()), act), true, act.do);
    }
  });
}
test('simulated engine-room: the command gets the whole name of a project, and a name that reads as an option never', async () => {
  const heard: string[][] = [];
  const room = engineRoomBy(ENGINE, LIMITS, async (_, given) => { heard.push([...given]); throw new Error('silent'); });
  for (const act of [TO_FIRST, { do: 'first-end', project: 'brook/harbour', saw: WORD }, AVOID_END] as const) await room.act(act);
  for (const act of [{ ...TO_FIRST, project: '--all' }, { ...AVOID_END, project: '-x' }, { ...AVOID_END, computer: '--all' }] as const) assert.equal(await room.act(act), 'could not ask');
  assert.deepEqual(heard, [['first', '--project', 'brook/harbour', '--until', '16:05'], ['first', '--project', 'brook/harbour', '--end'], ['avoid', NAME, '--project', 'brook/harbour', '--end']].map((words) => ['--quiet', ...words]));
});

/** The same for the settings. The answers are those that Engine Room 0.18.0 wrote, with invented names. */
const answer = (name: string) => savedText(`computers/settings/${name}.json`);
const listOf = async () => (JSON.parse(await answer('1')) as { settings: Setting[] }).settings;
const DAY = { id: 'rent.day', kind: 'rented', name: null, value: 8, was: 6 } as const;
const valueOf = (came: Listed | 'could not ask', id: string) => came !== 'could not ask' && came.kind === 'listed' ? came.list.settings.find((one) => one.id === id)?.value : came;
type Settles = 'ordinary' | 'silent' | 'older' | 'moved' | 'ended';
const REFUSALS: Partial<Record<Settles, { code: string; file: string }>> = { moved: { code: 'changed-meanwhile', file: 'Refused, changed-meanwhile' }, older: { code: 'too-old', file: 'Refused, too-old' }, ended: { code: 'connection-ended', file: 'Refused, connection-ended' } };
const settled: readonly [string, (day: Settles) => Promise<EngineRoom>][] = [
  ['simulated', async (day) => {
    const room = makeRoom(await written());
    room.settings = day === 'older' ? null : await listOf();
    room.silent = day === 'silent';
    if (day === 'moved') room.settings!.find(({ id }) => id === 'rent.day')!.value = 7;
    if (day === 'ended') room.refusesSet['rent.day'] = 'connection-ended';
    return invented(room);
  }],
  ['real', async (day) => {
    if (day === 'silent') return engineRoomBy(ENGINE, LIMITS, async () => { throw new Error('silent'); });
    const no = REFUSALS[day];
    const refused: Says | null = no ? { text: await answer(no.file), code: 1 } : null;
    const [before, done, tried] = [await answer('1'), await answer('Set, rent.day'), await answer('Tried, rent.month')];
    const after = JSON.stringify({ ...JSON.parse(before), settings: (await listOf()).map((one) => one.id === 'rent.day' ? { ...one, value: 8 } : one) });
    let isSet = false;
    return engineRoomBy(ENGINE, LIMITS, async (program, given) => {
      const typed = given.join(' ');
      if (typed.startsWith('--quiet set ') && !typed.includes('--try') && !refused) isSet = true;
      return playing({ '--quiet settings --json': day === 'older' ? refused! : { text: isSet ? after : before }, '--quiet set rent.day 8 --was 6 --from page --json': refused ?? { text: done }, '--quiet set rent.day 8 --was 6 --try --from page --json': { text: tried } })(program, given);
    });
  }],
];
for (const [side, make] of settled) {
  test(`${side} engine-room: a change of a setting comes back as it stands then, and the list after it says so`, async () => {
    const room = await make('ordinary');
    assert.equal(valueOf(await room.settings(), 'rent.day'), 6);
    const came = await room.set(DAY, false);
    assert.ok(came !== 'could not ask' && came.kind === 'set');
    assert.deepEqual([came.setting.id, came.setting.value, came.setting.set?.from, came.setting.spends], ['rent.day', 8, 'page', true]);
    assert.equal(valueOf(await room.settings(), 'rent.day'), 8);
  });
  test(`${side} engine-room: what would follow is told, and nothing changes`, async () => {
    const room = await make('ordinary');
    const came = await room.set(DAY, true);
    assert.ok(came !== 'could not ask' && came.kind === 'tried', JSON.stringify(came));
    assert.deepEqual(Object.keys(came.tried).toSorted(), ['costs_at_most', 'currency', 'ends_at', 'then', 'until']);
    assert.equal(valueOf(await room.settings(), 'rent.day'), 6);
  });
  test(`${side} engine-room: a refused change is told with its code, and silence is silence`, async () => {
    for (const day of ['moved', 'older', 'ended'] as const) {
      const came = await (await make(day)).set(DAY, false);
      assert.deepEqual(came !== 'could not ask' && came.kind === 'refused' && came.code, REFUSALS[day]!.code, day);
    }
    const silent = await make('silent');
    assert.deepEqual([await silent.settings(), await silent.set(DAY, false)], ['could not ask', 'could not ask']);
  });
}
test('simulated engine-room: the command gets a change as words that it reads, and never one that reads as an option', async () => {
  const heard: string[][] = [];
  const room = engineRoomBy(ENGINE, LIMITS, async (_, given) => { heard.push([...given]); throw new Error('silent'); });
  await room.settings();
  await room.set({ id: 'gives.shared', kind: 'computer', name: NAME, value: 55, was: 70 }, false);
  await room.set({ id: 'rent.month', kind: 'rented', name: null, value: 12.5, was: null }, true);
  await room.set({ id: 'rent.stays', kind: 'rented', name: null, value: true, was: false }, false);
  await room.set({ id: '--all', kind: 'rented', name: null, value: 1, was: null }, false);
  await room.set({ id: 'x', kind: 'rented', name: null, value: '--all', was: null }, false);
  assert.deepEqual(heard, [['settings', '--json'], ['set', 'gives.shared', '55', '--of', NAME, '--was', '70', '--from', 'page', '--json'], ['set', 'rent.month', '12.5', '--try', '--from', 'page', '--json'], ['set', 'rent.stays', 'on', '--was', 'off', '--from', 'page', '--json']].map((words) => ['--quiet', ...words]));
});
test('simulated engine-room: every answer that 0.18.0 wrote about its settings can be read', async () => {
  for (const name of ['1', 'All settings, for a reader who may not steer', 'One that may not be changed', 'A computer without a queue']) {
    const came = readList(await answer(name));
    assert.ok(came?.kind === 'listed', name);
    assert.equal(came.list.settings.length, (JSON.parse(await answer(name)) as { settings: unknown[] }).settings.length, name);
    assert.equal(came.list.unseen, (JSON.parse(await answer(name)) as { hidden: number }).hidden, name);
  }
  for (const name of ['card-says-no', 'changed-meanwhile', 'connection-ended', 'may-not-steer', 'may-still-hold', 'no-effect-now', 'not-kept', 'out-of-bounds', 'too-old', 'unknown-setting']) assert.deepEqual([readSet(await answer(`Refused, ${name}`))?.kind, (readSet(await answer(`Refused, ${name}`)) as { code: string }).code], ['refused', name], name);
  for (const name of ['Set, rent.day', 'Set until an hour, rent.most', 'Set to what holds without a word, rent.most']) assert.equal(readSet(await answer(name))?.kind, 'set', name);
  for (const name of ['Tried, one that has nothing to do with money', 'Tried, rent.month', 'Tried, rent.month, more than its days can cost', 'Tried, rent.month, until an hour', 'Tried, rent.month, with the moment when the money ends']) assert.equal(readSet(await answer(name))?.kind, 'tried', name);
});
test('simulated engine-room: the status of 0.18.0 says what would mend why nothing comes, and a label is one short line of text', async () => {
  const standing = standingIn(await saying({ text: await saved('Status, with full mends') }));
  assert.deepEqual(standing.rented?.mends, [{ id: 'rent.most', why: 'most-at-once', atLeast: 2 }, { id: 'rent.month', why: 'money-of-the-month', atLeast: 1.5 }]);
  assert.equal(standingIn(await saying({ text: await saved('Status, with empty mends') })).rented?.mends?.length, 0);
  assert.equal(standingIn(await saying({ text: await saved(BEFORE) })).rented?.mends ?? null, null);
  const [first] = await listOf();
  const came = readList(JSON.stringify({ form: 1, settings: [{ ...first, label: `a\n<b>${'x'.repeat(200)}` }, { ...first, id: '-x' }], hidden: 1 }));
  assert.ok(came?.kind === 'listed');
  assert.deepEqual([came.list.settings.length, came.list.unseen, came.list.settings[0]!.label.length, came.list.settings[0]!.label.startsWith('a <b>x')], [1, 2, 60, true]);
});
test('simulated engine-room: direction marks go out of the words of Engine Room, and a unit is cut as a label is', async () => {
  const [first] = await listOf();
  const came = readList(JSON.stringify({ form: 1, hidden: 0, settings: [{ ...first, label: 'a\u202Eb\u2066c', unit: 'u'.repeat(200) }] }));
  assert.ok(came?.kind === 'listed');
  assert.deepEqual([came.list.settings[0]!.label, came.list.settings[0]!.unit!.length], ['abc', 60]);
});

/** The same for what 0.20.0 newly takes and says. */
const DAY_HELD = { ...DAY, until: '2027-04-16T22:00:00.000Z' } as const;
const MONTH_HELD = { id: 'rent.month', kind: 'rented', name: null, value: 100, was: 60, until: null } as const;
const ONE_ORDER = 'set rent.day 8 rent.month 100 --was 6 --was-until 2027-04-16T22:00:00.000Z --was 60 --was-until never --try --from page --json';
for (const [side, make] of [
  ['simulated', async (): Promise<EngineRoom> => {
    const room = makeRoom(await written());
    room.settings = (await listOf()).map((one) => one.id === 'rent.day' ? { ...one, until: DAY_HELD.until } : one);
    room.tried = { costs_at_most: 20, ends_at: null };
    return invented(room);
  }],
  ['real', async (): Promise<EngineRoom> => engineRoomBy(ENGINE, LIMITS, playing({ [`--quiet ${ONE_ORDER}`]: { text: await answer('Tried, several at once') }, '--quiet settings --json': { text: await answer('All settings, of 0.20.0') } }))],
] as const) {
  test(`${side} engine-room: several changes are tried as one, each with what was seen and its end, and the list counts the hidden for each kind`, async () => {
    const room = await make();
    const list = await room.settings();
    assert.ok(list !== 'could not ask' && list.kind === 'listed' && list.list.unseenBy !== undefined);
    const came = await room.tryAll([DAY_HELD, MONTH_HELD]);
    assert.ok(came !== 'could not ask' && came.kind === 'tried', JSON.stringify(came));
    assert.equal(came.tried.costs_at_most, 20);
  });
}
test('simulated engine-room: the end that was seen is not typed to a change that brings none, nor beside nothing that was seen', async () => {
  const heard: string[] = [];
  const room = engineRoomBy(ENGINE, LIMITS, async (_, given) => { heard.push(given.join(' ')); throw new Error('silent'); });
  await room.set(DAY_HELD, false);
  await room.set({ ...DAY_HELD, was: null }, false);
  await room.set({ ...MONTH_HELD }, false);
  assert.deepEqual(heard, ['set rent.day 8 --was 6 --was-until 2027-04-16T22:00:00.000Z --from page --json', 'set rent.day 8 --from page --json', 'set rent.month 100 --was 60 --was-until never --from page --json'].map((words) => `--quiet ${words}`));
});
test('simulated engine-room: a job that is set aside and a fault of Engine Room in itself are read', async () => {
  const standing = standingIn(await saying({ text: await saved('A job set aside and a fault in itself') }));
  assert.deepEqual(standing.waiting.map(({ aside }) => aside === true), [true, false]);
  assert.deepEqual(standing.inItself, { nothingBegins: '2027-04-14T09:40:00.000Z', listIncomplete: null });
});
