import assert from 'node:assert/strict';
import test from 'node:test';
import { answers, SOON, studioIn } from '../../../sim/studio.ts';
import type { InventedThreads } from '../../../sim/things/threads.ts';
import { ASKS } from '../../../sim/worlds/hanna-asks.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import { sumOf } from '../../../src/shared/domain/sum.ts';

const [SECOND, MINUTE] = [1000, 60_000];
const TITLE = 'Returns portal • Lead';
type Shown = { agent: null | { entries: { kind: string; text?: string; way?: { state: string } | null }[] } };

test('words on the page stand once in the thread, the answer comes back to the page, and one device is called once', async () => {
  const at = await house(['returns']);
  const { studio } = await studioIn(at, { wants: { talks: true }, title: TITLE });
  const program = studio.threads as InventedThreads;
  const lead = program.all[0]!;
  const phone = await at.browser('Hanna Wilk', 'phone');
  await phone.room('more');
  await phone.press('Notifications on this device');
  phone.close();
  const page = await at.browser('Hanna Wilk', 'computer');
  const talk = { on: 'Studio', thread: lead.id };
  const looks = async () => (await page.asks('look', { talk }))!.said.look as Shown;
  await looks();
  await at.pass(SOON);
  assert.equal((await page.asks('hand-in', { do: 'say', id: 'words-one', words: 'Print it on all three printers.', files: [], to: talk }))!.said.done, null);
  await at.pass(SOON);
  assert.equal(lead.got.length, 1);
  assert.match(lead.got[0]!, /^\[front-desk W1\] [\s\S]*Print it on all three printers\./);
  page.close();

  const run = lead.runs.at(-1)!;
  Object.assign(run, { status: 'completed', completed: at.clock.now() });
  program.writes(lead, 'wrote', run.id, at.clock.now(), 'The second printer is best.', 'program');
  await at.pass(3 * MINUTE);
  const entries = (await (await at.browser('Hanna Wilk', 'computer')).asks('look', { talk }))!.said.look as Shown;
  await at.pass(30 * SECOND);
  assert.deepEqual(entries.agent!.entries.map(({ kind, text, way }) => [kind, text, way?.state ?? null]), [['mine', 'Print it on all three printers.', 'in'], ['answer', 'The second printer is best.', null]]);
  assert.deepEqual(phone.calls.map(({ title, text }) => [title, text]), [[TITLE, 'Answered you.']]);
  assert.equal(lead.got.length, 1);
});

/** Words from the page with a file have arrived in the thread, and Hanna looks at that talk. */
async function withFile() {
  const at = await house(['returns']);
  const its = await studioIn(at, { wants: { talks: true }, title: TITLE });
  const lead = (its.studio.threads as InventedThreads).all[0]!;
  const page = await at.browser('Hanna Wilk', 'computer');
  const key = JSON.stringify(['Studio', lead.id]);
  await page.event({ what: 'press', act: 'agent', value: key });
  await at.pass(SOON);
  await page.sight(true);
  await page.files(`to ${key}`, { name: 'Old label.txt', type: 'text/plain', text: 'one, two' });
  await page.press('Send');
  await at.pass(3 * SOON);
  return { at, its, lead, page };
}

test('a file added to words on the page goes the whole way to the thread, which brings it with "files"', async () => {
  const { its, lead } = await withFile();
  assert.equal(lead.got.length, 1);
  assert.match(lead.got[0]!, /Files from them: 1\. front-desk files W1 <folder> brings them\./);
  assert.deepEqual(await its.typesIn(lead.id, 'files', 'W1', 'theirs'), { code: 0, says: 'theirs/Old label.txt' });
  assert.equal(String(its.studio.disk.files.get('~/work/theirs/Old label.txt')), 'one, two');
});

test('a file that an agent sends with a reply goes the whole way to the page, once, and opens there', async () => {
  const { at, its, lead, page } = await withFile();
  its.studio.lays('new-label.txt', 'three, four');
  const sends = () => its.typesIn(lead.id, 'reply', 'W1', 'Here is the new one, new-label.txt.', '--file', 'new-label.txt', '--file', 'new-label.txt');
  assert.equal((await sends()).code, 0);
  await at.pass(3 * MINUTE);
  await page.sight(true);
  await at.pass(SOON);
  const looks = page.buttons().filter((one) => one.act === 'open-file');
  assert.equal(looks.length, 1, page.lines().join('\n'));
  await page.press(looks[0]!);
  await at.pass(SOON);
  assert.deepEqual(await Promise.all(page.opened.map(async ({ name, blob }) => [name, await blob.text()])), [['new-label.txt', 'three, four']]);
});

test('a computer gets the file of words for a thread on it, and no other computer of any area does', async () => {
  const { at } = await withFile();
  const sum = sumOf('one, two');
  assert.deepEqual([await at.own.computer('Studio').piece(sum), await at.own.computer('Attic').piece(sum)], ['one, two', null]);
});

test('writing to a thread that was closed opens it, and it gets the words', async () => {
  const at = await house(['returns']);
  const its = await studioIn(at, { wants: { talks: true }, title: TITLE });
  const lead = (its.studio.threads as InventedThreads).all[0]!;
  const page = await at.browser('Hanna Wilk', 'computer');
  const key = JSON.stringify(['Studio', lead.id]);
  await page.event({ what: 'press', act: 'agent', value: key });
  await at.pass(SOON);
  lead.isOpen = false;
  await page.sight(true);
  await at.pass(3 * SOON);
  assert.ok(page.says('This thread is closed. When you write, it opens again.'), page.lines().join('\n'));
  await page.write(`to ${key}`, 'One more thing.');
  await page.press('Send');
  await at.pass(3 * SOON);
  assert.equal(lead.got.length, 1);
});

test('a desk of a version before takes no file with a reply, and the agent hears that the two do not understand each other', async () => {
  const at = await house(['returns']);
  const its = await studioIn(at, { wants: { talks: true }, title: TITLE });
  const lead = (its.studio.threads as InventedThreads).all[0]!;
  const behind = its.studio.desk.takes;
  its.studio.desk.takes = async (heard) => new TextDecoder().decode(heard.body).includes('"do":"reply"') ? { status: 200, bytes: new TextEncoder().encode('{"ok":false,"refused":"bad-call","at":"files"}') } : behind(heard);
  its.studio.lays('label.txt', 'one');
  const { code, says } = await its.typesIn(lead.id, 'reply', 'W1', 'Here.', '--file', 'label.txt');
  assert.notEqual(code, 0);
  assert.match(says, /do not understand each other: one of them is of another version/);
});

/** Hanna wrote to a thread, something happened to it, and she looks at that talk. */
async function thenLooks(happens: (program: InventedThreads) => void) {
  const { at, its, page } = await withFile();
  happens(its.studio.threads as InventedThreads);
  await page.sight(true);
  await at.pass(3 * SOON);
  return { page, hasField: page.all().some((one) => one.field?.startsWith('to ')) };
}

test('the old talk of a replaced thread has no field, says that another took its place and opens that one', async () => {
  const { page, hasField } = await thenLooks((program) => {
    program.all[0]!.isOpen = false;
    program.opens({ id: 'thread-newer', title: TITLE, since: '2031-04-01T08:00:00.000Z', isOpen: false });
  });
  assert.ok(page.says('Another thread of the same name took the place of this one.'), page.lines().join('\n'));
  assert.deepEqual([hasField, page.says('it opens again')], [false, false]);
  await page.press('Open that talk');
  assert.equal(page.state.agent.thread, 'thread-newer');
});

test('an archived thread has no field and no promise', async () => {
  const { page, hasField } = await thenLooks((program) => { Object.assign(program.all[0]!, { isOpen: false, kept: { isArchived: true } }); });
  assert.ok(page.says('This thread is archived in T3.'), page.lines().join('\n'));
  assert.deepEqual([hasField, page.says('it opens again')], [false, false]);
});

test('an answer that arrived before the page was opened anew stands under Your answers with what was said to it, and a touch on the call opens it', async () => {
  const at = await house(['returns']);
  const { asks, types } = await studioIn(at, { wants: { talks: true }, title: TITLE });
  const item = await asks(ASKS.returns().shown as Parameters<typeof asks>[0]);
  const phone = await at.browser('Hanna Wilk', 'phone');
  await answers(at, phone, item, '30 days');
  await at.pass(3 * MINUTE);
  await phone.reload();
  await at.pass(SOON);
  assert.equal(phone.says('Change'), false, phone.lines().join('\n'));
  assert.equal((await types('reply', item, 'Noted, thank you.', '--waits')).code, 0);
  await at.pass(SOON);
  await phone.sight(true);
  await at.pass(SOON);
  await phone.event({ what: 'called', item });
  assert.equal(phone.state.open.id, item);
  assert.ok(phone.says('Noted, thank you.'), phone.lines().join('\n'));
  await phone.press('Talk');
  await phone.press('More');
  await phone.press('Your answers');
  assert.ok(phone.says('Noted, thank you.') && phone.buttons().some((one) => one.act === 'open'), phone.lines().join('\n'));
});
