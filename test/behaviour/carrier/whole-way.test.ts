import assert from 'node:assert/strict';
import test from 'node:test';
import { SOON, studioIn } from '../../../sim/studio.ts';
import type { InventedThreads } from '../../../sim/things/threads.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';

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
