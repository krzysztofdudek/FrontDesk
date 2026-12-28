import assert from 'node:assert/strict';
import test from 'node:test';
import { agentsComputer, SET_UP } from '../../../sim/command.ts';
import { WHYS } from '../../../src/copies/forms/copies.ts';
import { DAY, HOUR, later } from '../../../src/shared/domain/moment.ts';
import beside from '../../saved/people/beside/1.json' with { type: 'json' };

const ROOT = '/srv/copies/front-desk';
const NOTES = '~/.config/front-desk/copies.json';
const nameOf = (at: string) => at.replaceAll(':', '-');
const hour = (at: string) => `${at.slice(0, 16).replace('T', ' ')} UTC`;
/** Studio, where `count` copies lie, the last one begun so long ago. `notes`: what its service wrote down of the last try. */
function studio({ count = 2, ago = HOUR, notes = {} as object | string | null, more = {}, folders = [ROOT] } = {}) {
  const computer = agentsComputer({ settings: { ...SET_UP, copies: ROOT, ...more }, folders });
  const held = later(computer.clock.now(), -ago);
  for (let day = 0; day < count; day += 1) computer.disk.files.set(`${ROOT}/${nameOf(later(held, -day * DAY))}/copy.json`, '{}');
  if (notes !== null) computer.disk.files.set(NOTES, typeof notes === 'string' ? notes : JSON.stringify({ form: 1, tried: held, why: null, held, told: true, ...notes }));
  return { computer, held };
}
const last = async (one: ReturnType<typeof studio>) => { const { code, says } = await one.computer.types('status'); const lines = says.split('\n'); return { code, says: lines.slice(lines.findIndex((line) => /^(This computer keeps|No copy of) /.test(line))) }; };

test('on the computer that keeps the copies status says how many lie where, and that the last one was read back whole', async () => {
  const many = studio({ count: 14 });
  const ACCOUNTS = 'On a disk that knows no accounts, such as most sticks, everybody on this computer can read them.';
  assert.deepEqual(await last(many), { code: 0, says: [`This computer keeps 14 copies of the desk "attic" in ${ROOT}. The last one is of ${hour(many.held)} and was read back whole.`, ACCOUNTS] });
  const { desk: _, ...unnamed } = SET_UP;
  const one = agentsComputer({ settings: { ...unnamed, copies: ROOT }, folders: [ROOT] });
  one.disk.files.set(`${ROOT}/${nameOf(many.held)}/copy.json`, '{}');
  one.disk.files.set(NOTES, many.computer.disk.files.get(NOTES)!);
  assert.match((await one.types('status')).says, /\nThis computer keeps 1 copy of the desk in /);
});

test('without "copies" in computer.json status says nothing of them, whatever lies there', async () => {
  const { code, says } = await studio({ more: { copies: undefined }, notes: { why: 'changes' } }).computer.types('status');
  assert.deepEqual([code, /cop(y|ies)/.test(says)], [0, false], says);
});

test('each reason for which there is no copy has one line, with the hour of the last good one, and ends with 5', async () => {
  for (const why of WHYS) for (const held of [undefined, null]) {
    const one = studio({ notes: { why, ...held === null ? { held } : {}, about: { of: why === 'wrong-sum' ? 'file' : 'answers', line: 7, sha256: 'a'.repeat(64), name: 'plan.png', item: 141 } } });
    const { code, says: [line, ...rest] } = await last(one);
    assert.deepEqual([code, rest], [5, []], why);
    assert.ok(line!.startsWith(`No copy of the desk "attic" ${held === null ? 'yet' : `since ${hour(one.held)}`}: `), line);
    assert.doesNotMatch(line!, /undefined|null|: [a-z]+-[a-z]+\.$/);
  }
  const said = async (notes: object) => (await last(studio({ notes }))).says.join('\n');
  assert.match(await said({ why: 'damaged', about: { of: 'questions', line: 12, sha256: null, name: null, item: null } }), /: line 12 of questions\.jsonl on the computer of the desk cannot be read\./);
  assert.match(await said({ why: 'wrong-sum', about: { of: 'file', line: null, sha256: 'b'.repeat(64), name: 'note.txt', item: null } }), new RegExp(`: the file "note\\.txt" of the talk is damaged on the disk of the desk, .* begins with ${'b'.repeat(64)} in the folder "files"`));
  assert.match(await said({ why: 'wrong-sum', about: { of: 'talk', line: null, sha256: null, name: null, item: null } }), /: talk\.jsonl did not come back from \/srv\/copies\/front-desk as it was written\./);
  assert.match(await said({ why: 'not-yours' }), /"copies" has to be "Studio"/);
});

test('status looks for the copy itself: its disk may be gone, it may lie there no more, and the service may have stopped', async () => {
  const begins = async (one: ReturnType<typeof studio>) => { const { code, says } = await last(one); assert.equal(says.length, 1); return [code, says[0]!.split(': ').slice(1).join(': ')]; };
  const out = studio();
  out.computer.disk.out.add('/srv');
  assert.deepEqual(await begins(out), [5, `${ROOT} is not there. Is its disk plugged in?`]);
  const closed = studio();
  closed.computer.disk.shut.add(ROOT);
  assert.deepEqual(await begins(closed), [5, `nobody can read or write in ${ROOT}. It has to belong to the account of Front Desk.`]);
  assert.deepEqual(await begins(studio({ count: 0 })), [5, `it does not lie in ${ROOT} any more. This computer fetches a new one within ten minutes.`]);
  const old = studio({ ago: 50 * HOUR + 1 });
  assert.deepEqual([(await last(studio({ ago: 50 * HOUR }))).code, await begins(old)], [0, [5, `the service on this computer tried last ${hour(old.held)}. Is it running?`]]);
  assert.deepEqual(await begins(studio({ count: 0, notes: null })), [5, 'the service on this computer has not tried yet. It does so within ten minutes after it starts.']);
  for (const notes of ['{', '{"form":2}']) assert.deepEqual(await begins(studio({ notes })), [5, `${NOTES}, which says what came of the last try, cannot be read.`]);
});

test('a computer that runs the desk itself is no place for its copies, and status says so', async () => {
  const one = studio();
  one.computer.disk.files.set('~/.config/front-desk/beside.json', JSON.stringify({ ...beside, added: null }));
  const { code, says } = await one.computer.types('status');
  assert.deepEqual([code, says.includes(': the desk runs on this computer itself, and a copy beside it would be lost with it. ')], [5, true], says);
});
