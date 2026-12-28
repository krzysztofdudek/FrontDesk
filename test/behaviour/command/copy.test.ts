import assert from 'node:assert/strict';
import test from 'node:test';
import { agentsComputer, SET_UP } from '../../../sim/command.ts';
import { besideOf, readBeside, writeBeside } from '../../../src/people/forms/beside.ts';
import { DAY, HOUR, later, MINUTE } from '../../../src/shared/domain/moment.ts';
import beside from '../../saved/people/beside/1.json' with { type: 'json' };
import settings from '../../saved/people/desk/1-copies.json' with { type: 'json' };
import copied from '../../saved/people/copied/1.json' with { type: 'json' };

const BESIDE = '~/.config/front-desk/beside.json';
const FOLDER = beside.desk;
const COPIED = `${FOLDER}/copied.json`;
const TOLD = JSON.stringify({ ...beside, added: null });
/** The computer on which the desk stands, whose one key already counts, and what lies there as its copy. */
function deskComputer({ told = TOLD as string | null, said = undefined as unknown, settings = SET_UP as unknown } = {}) {
  const computer = agentsComputer({ settings });
  if (told !== null) computer.disk.files.set(BESIDE, told);
  if (said !== undefined) computer.disk.files.set(COPIED, typeof said === 'string' ? said : JSON.stringify(said));
  return computer;
}
/** The copy of a day, begun so long before now and checked four minutes later. */
const begun = (now: string, before: number, more: object = {}) => ({ ...copied, copied: later(now, -before), tried: later(now, 4 * MINUTE - before), ...more });
const hour = (at: string) => `${at.slice(0, 16).replace('T', ' ')} UTC`;

test('on the computer of the desk, status says once that nobody told it of a copy, and that is no fault; on any other it says nothing of one', async () => {
  const [other, desk] = [await deskComputer({ told: null }).types('status'), await deskComputer().types('status')];
  assert.deepEqual([other.code, desk.code], [0, 0]);
  assert.doesNotMatch(other.says, /copy/);
  assert.equal(desk.says, `${other.says}\nNobody has told this desk of a copy, so everything it keeps lies in one folder, ${FOLDER}, and goes with it. How another computer keeps one: docs/a-desk-of-your-own.md, "Copy your desk".`);
});

test('a copy that held counts for 50 hours from the moment it was begun, and then status ends with 5 and says since when and where it should lie', async () => {
  const computer = deskComputer();
  const now = computer.clock.now();
  const stands = async (before: number) => { computer.disk.files.set(COPIED, JSON.stringify(begun(now, before))); return computer.types('status'); };
  const [young, old] = [await stands(50 * HOUR), await stands(50 * HOUR + 1)];
  assert.deepEqual([young.code, old.code], [0, 5]);
  assert.ok(young.says.endsWith(`\nThe desk has a copy: the last one that held was begun ${hour(later(now, -50 * HOUR))} and lies at "${copied.where}".`), young.says);
  assert.ok(old.says.endsWith(`\nThe copy of this desk is too old. The last one that held was begun ${hour(later(now, -50 * HOUR - 1))}, more than two days ago, and should lie at "${copied.where}". Whoever makes it has to look. Questions go out all the same.`), old.says);
});

/** Programs of other projects look for these beginnings and act by them, so a better sentence here would leave them without a word of the copy. */
test('each way in which the copy can stand has one line, and it begins as other programs know it', async () => {
  const now = deskComputer().clock.now();
  const KNOWN = ['The desk has a copy: ', 'Nobody has told this desk of a copy', 'The copy of this desk ', 'Nobody knows whether the copy of this desk holds'];
  const begins = async (told: Parameters<typeof deskComputer>[0]) => (await deskComputer(told).types('status')).says.split('\n').flatMap((line) => KNOWN.filter((one) => line.startsWith(one)));
  const [holds, none, bad, unknown] = KNOWN;
  assert.deepEqual(await begins({ said: begun(now, HOUR) }), [holds]);
  assert.deepEqual(await begins({}), [none]);
  assert.deepEqual([await begins({ said: begun(now, 3 * DAY) }), await begins({ said: begun(now, HOUR, { held: false }) }), await begins({ said: begun(now, HOUR, { held: false, copied: null }) })], [[bad], [bad], [bad]]);
  assert.deepEqual([await begins({ said: '{' }), await begins({ told: '{' }), await begins({ said: begun(now, -HOUR) })], [[unknown], [unknown], [unknown]]);
});

test('a copy that failed is told at once, however young the one before it is, and also when none has held yet', async () => {
  const now = deskComputer().clock.now();
  const failed = begun(now, DAY, { held: false, tried: later(now, -HOUR) });
  const [after, first] = [await deskComputer({ said: failed }).types('status'), await deskComputer({ said: { ...failed, copied: null } }).types('status')];
  assert.deepEqual([after.code, first.code], [5, 5]);
  const begins = `\nThe copy of this desk failed ${hour(later(now, -HOUR))}. `;
  assert.ok(after.says.includes(`${begins}The last one that held was begun ${hour(later(now, -DAY))}, and should lie at "${copied.where}". Whoever`), after.says);
  assert.ok(first.says.includes(`${begins}None has held yet. It should lie at "${copied.where}". Whoever`), first.says);
});

test('what no copy can have said counts as nobody knowing whether it holds, with 5, and no word of it is repeated', async () => {
  const now = deskComputer().clock.now();
  const good = begun(now, HOUR);
  const foreign: readonly unknown[] = [
    '', '{', 'null', '[]', { ...good, form: 2 }, { ...good, more: 'Foreign words' }, ...Object.keys(good).map((one) => ({ ...good, [one]: undefined })),
    { ...good, held: 'true' }, { ...good, copied: null }, { ...good, copied: later(good.tried, 1) }, { ...good, tried: 'Foreign words' }, { ...good, copied: 'Foreign words' }, { ...good, tried: good.tried.replace('.000Z', 'Z') },
    ...['Foreign words', '', 'Studio', '/copies\nForeign words', '/copies"Foreign words"', '/copies/\u001b[2J', 'Foreign words:/copies', `/${'a'.repeat(201)}`, 7, null].map((where) => ({ ...good, where })),
    `${JSON.stringify(good)}${' '.repeat(4096)}`,
  ];
  for (const said of foreign) {
    const { code, says } = await deskComputer({ said }).types('status');
    assert.deepEqual([code, says.split('\n').at(-1)], [5, `Nobody knows whether the copy of this desk holds: ${COPIED} holds something that this version cannot read. Whoever makes the copy has to look. Questions go out all the same.`], JSON.stringify(said));
  }
  for (const where of ['/srv/copies/front-desk', '~/Copies/Front Desk', 'Studio:/srv/Copies 2', 'D:\\Copies\\Front Desk', '/srv/Zo\u00eb']) assert.equal((await deskComputer({ said: { ...good, where } }).types('status')).code, 0, where);
});

test('when the settings of the desk name a computer for the copies, a copy that never came is a fault, and status says on which computer to look', async () => {
  const now = deskComputer().clock.now();
  const status = async (said: unknown, written: unknown = settings) => { const computer = deskComputer({ said }); computer.disk.files.set(`${FOLDER}/desk.json`, typeof written === 'string' ? written : JSON.stringify(written)); return computer.types('status'); };
  const [never, holds, failed, unknown] = [await status(undefined), await status(begun(now, HOUR)), await status(begun(now, HOUR, { held: false })), await status('{')];
  assert.deepEqual([never.code, holds.code, failed.code, unknown.code], [5, 0, 5, 5]);
  assert.equal(never.says.split('\n').at(-1), `Nobody has told this desk of a copy, though ${FOLDER}/desk.json names "Studio" for it. front-desk status on Studio says why. Questions go out all the same.`);
  for (const { says } of [failed, unknown]) assert.ok(says.endsWith(' front-desk status on Studio says why. Questions go out all the same.'), says);
  assert.doesNotMatch(holds.says, /says why/);
  const { copies: _, ...without } = settings;
  for (const other of [without, '{']) { const { code, says } = await status(undefined, other); assert.deepEqual([code, /^Nobody has told this desk of a copy, so /m.test(says)], [0, true], says); }
});

test('a copy from a time that has not come says nothing, and a clock that goes a few minutes ahead does no harm', async () => {
  const now = deskComputer().clock.now();
  const at = (ahead: number, held = true) => deskComputer({ said: { ...copied, held, copied: now, tried: later(now, ahead) } }).types('status');
  const [near, far, failed] = [await at(5 * MINUTE), await at(5 * MINUTE + 1), await at(DAY, false)];
  assert.deepEqual([near.code, far.code, failed.code], [0, 5, 5]);
  for (const { says } of [far, failed]) assert.ok(says.endsWith(`\nNobody knows whether the copy of this desk holds: ${COPIED} names a moment that has not come yet. Whoever makes the copy has to look. Questions go out all the same.`), says);
});

test('a file about the copy that is closed, or one about the desk that nobody can read, is never taken for a missing one', async () => {
  const shut = deskComputer({ said: copied });
  shut.disk.blind.add(COPIED);
  const closed = await shut.types('status');
  assert.deepEqual([closed.code, closed.says.includes(`holds: ${COPIED} cannot be read. `)], [5, true], closed.says);
  const hidden = deskComputer();
  hidden.disk.blind.add(BESIDE);
  for (const [computer, why] of [[hidden, 'cannot be read'], [deskComputer({ told: '{' }), 'holds something that this version cannot read'], [deskComputer({ told: '{"form":2}' }), 'holds something that this version cannot read']] as const) {
    const { code, says } = await computer.types('status');
    assert.deepEqual([code, says.includes(`holds: ~/.config/front-desk/beside.json, which says where the desk is, ${why}. The service of the desk writes it anew when it starts again.`)], [5, true], says);
  }
});

test('the copy is told beside any other trouble, and never hides that no question can leave', async () => {
  const { code, says } = await deskComputer({ said: '{', settings: null }).types('status');
  assert.deepEqual([code, /Questions stay in the chat\./.test(says), says.includes(`${COPIED} holds something`)], [3, true, true], says);
});

test('a key that the desk passed over stands in status, with its line, and is no fault', async () => {
  const [none, some] = [await deskComputer().types('status'), await deskComputer({ told: JSON.stringify(beside) }).types('status')];
  assert.deepEqual([none.code, some.code], [0, 0]);
  assert.doesNotMatch(none.says, /desk\.json/);
  assert.ok(some.says.includes(`\n${FOLDER}/desk.json, line 31: the key "tablet" of Hanna Wilk was not there at the first start of this desk, and none comes in later, so it opens nothing. Take it out again, and add the device on the page: More, Your keys, Add a device. This stands here until the service of the desk starts again.\n`), some.says);
});

test('the service writes down where its desk is, and of what does not fit only the key that it passes over', () => {
  const settings = JSON.stringify({ people: [{ name: 'Hanna Wilk', keys: [{ id: 'one' }, { id: 'two' }] }] }, null, 2);
  const wrong = { person: 'Hanna Wilk', key: 'tablet', before: '', path: ['people', 0, 'keys', 1] } as const;
  const added = besideOf(FOLDER, settings, { ...wrong, why: 'new-key' });
  assert.deepEqual(added, { desk: FOLDER, added: { person: 'Hanna Wilk', key: 'tablet', line: 9 } });
  assert.deepEqual(readBeside(writeBeside(added)), { form: 1, ...added });
  for (const one of [null, { ...wrong, why: 'no-key-yet' }] as const) assert.deepEqual(besideOf(FOLDER, settings, one), { desk: FOLDER, added: null });
});

/** A desk that somebody tries out begins while the first one is down, so nothing holds the file at that moment. */
test('only a desk to which this computer brings its questions writes down where it is, and of two such the first', async () => {
  const [ours, tried] = ['attic.example:8460', 'attic.example:9999'];
  const other = { desk: '/srv/tried', added: null };
  const begins = async (address: string, asks: readonly string[] | null, computer = deskComputer()) => [await computer.begins(other, { address, asks }), readBeside(computer.disk.files.get(BESIDE)!)?.desk];
  assert.deepEqual(await begins(tried, [ours]), ['left alone', FOLDER]);
  assert.deepEqual(await begins(ours, [ours]), ['told', other.desk]);
  assert.deepEqual(await begins(tried, [ours, tried]), ['told', other.desk], 'a page of this computer is its desk too');
  assert.deepEqual(await begins(tried, null), ['told', other.desk], 'nobody knows where the questions go');
  const both = deskComputer({ told: null });
  assert.equal(await both.begins({ desk: FOLDER, added: null }, { address: ours, asks: [ours] }), 'told');
  assert.deepEqual(await begins(ours, [ours], both), ['left alone', FOLDER]);
});

test('a service without a desk takes the file away, unless a desk of this computer still runs', async () => {
  const computer = deskComputer({ told: null });
  const nowhere = { address: null, asks: null };
  await computer.begins({ desk: FOLDER, added: null }, nowhere);
  assert.equal(await computer.begins(null, nowhere), 'left alone');
  assert.ok(computer.disk.files.has(BESIDE));
  computer.disk.held.clear();
  assert.equal(await computer.begins(null, nowhere), 'told');
  assert.ok(!computer.disk.files.has(BESIDE));
});

test('a mark that would steer the terminal makes the file about the desk unreadable, wherever it stands', () => {
  assert.notEqual(readBeside(JSON.stringify(beside)), null);
  for (const mark of ['\u001b[2J', '\u0007', '\n', '\u202e', '\u0085']) {
    for (const bad of [{ ...beside, desk: `${FOLDER}${mark}` }, { ...beside, added: { ...beside.added, person: `Hanna${mark}` } }, { ...beside, added: { ...beside.added, key: `tablet${mark}` } }]) {
      assert.equal(readBeside(JSON.stringify(bad)), null, JSON.stringify(bad));
    }
  }
});
