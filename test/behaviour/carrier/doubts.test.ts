import assert from 'node:assert/strict';
import test from 'node:test';
import { answers, GONE_OUT, studioIn } from '../../../sim/studio.ts';
import { decision } from '../../../sim/worlds/agents-ask.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';

const MINUTE = 60_000;
const BROUGHT = '~/.config/front-desk/brought.jsonl';

/** An agent has asked this. */
async function asked(question = decision(), more: Parameters<typeof studioIn>[1] = {}) {
  const at = await house([]);
  const its = await studioIn(at, more);
  const page = await at.browser('Hanna Wilk');
  const item = await its.asks(question);
  return { ...its, page, item };
}
type Its = Awaited<ReturnType<typeof asked>>;

test('a computer on which letters stay lying never says that all is well: status names what stands in the way, before a letter waits and while one does, until it is mended', async () => {
  const cases: readonly (readonly [string, (disk: Its['studio']['disk']) => void, (disk: Its['studio']['disk']) => void, RegExp])[] = [
    ['a line of brought.jsonl that nobody can read', (disk) => { disk.files.set(BROUGHT, 'x\n'); }, (disk) => { disk.files.delete(BROUGHT); }, /o answer comes into a thread.*: ~\/\.config\/front-desk\/brought\.jsonl cannot be read.* take the damaged line out/],
    ['a brought.jsonl that is closed', (disk) => { disk.blind.add(BROUGHT); }, (disk) => { disk.blind.delete(BROUGHT); }, /o answer comes into a thread.*: ~\/\.config\/front-desk\/brought\.jsonl cannot be read/],
    ['a disk that is full', (disk) => { disk.full = true; }, (disk) => { disk.full = false; }, /o answer comes into a thread.*: the disk has no room.* Make room/],
    ['a disk that is as good as full', (disk) => { disk.free = 4096; }, (disk) => { disk.free = 1e9; }, /o answer comes into a thread.*: the disk has no room/],
  ];
  for (const [name, breaks, mends, reads] of cases) {
    const { at, studio, page, item, thread, types } = await asked();
    breaks(studio.disk);
    assert.equal((await types('status')).code, 5, `${name}, before any letter`);
    await answers(at, page, item, '30 days');
    await at.pass(GONE_OUT);
    const status = await types('status');
    assert.deepEqual([status.code, reads.test(status.says)], [5, true], `${name}\n${status.says}`);
    if (studio.disk.free < 1e6) continue;
    assert.equal(thread.got.length, 0, name);
    mends(studio.disk);
    await at.pass(10 * MINUTE);
    assert.deepEqual([thread.got.length, (await types('status')).code], [1, 0], name);
  }
});

test('when every file can be read and the service still could not write a letter down, status says that, with the hour of the service', async () => {
  const { studio, types } = await asked();
  studio.disk.files.set('~/.config/front-desk/letters.json', '{"form":1,"trouble":"no-memory","since":"2026-12-22T17:38:00Z"}');
  const { code, says } = await types('status');
  const reads = /ince 2026-12-22 17:38 UTC,? no answer comes into a thread of this computer: one of asked\.jsonl and brought\.jsonl .* could not be written at the last try of the service, which tries again every half minute\. If it was mended just now, ask again then\./;
  assert.deepEqual([code, reads.test(says)], [5, true], says);
});

test('once the service has ended nobody brings letters, and status says that and not what it said last, until it runs again', async () => {
  const { at, studio, page, item, thread, types } = await asked();
  studio.disk.files.set(BROUGHT, 'x\n');
  await answers(at, page, item, '30 days');
  await at.pass(GONE_OUT);
  assert.match((await types('status')).says, /brought\.jsonl cannot be read/);
  studio.disk.files.delete(BROUGHT);
  studio.disk.cutAt(1);
  await at.pass(MINUTE);
  studio.disk.mend();
  studio.disk.held.delete('~/.config/front-desk/letters.lock');
  const { code, says } = await types('status');
  const reads = /o answer comes into a thread of this computer: the service of Front Desk that brings them does not run\. Whoever set this computer up has to start it/;
  assert.deepEqual([code, reads.test(says), /could not be written|cannot be read/.test(says)], [5, true, false], says);
  await studio.carries();
  await at.pass(10 * MINUTE);
  assert.deepEqual([thread.got.length, (await types('status')).code], [1, 0]);
});

test('a computer on which no service ever ran says nothing of one', async () => {
  const { studio, types } = await asked();
  studio.disk.held.delete('~/.config/front-desk/letters.lock');
  studio.disk.files.delete('~/.config/front-desk/letters.json');
  assert.equal((await types('status')).code, 0);
});

