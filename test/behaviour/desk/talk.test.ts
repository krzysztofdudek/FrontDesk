import assert from 'node:assert/strict';
import test from 'node:test';
import { openHouse, type Browser } from '../../../sim/house.ts';
import { ASKS, NOW, ROW, ZONE } from '../../../sim/worlds/hanna-asks.ts';
import { HERE, house } from '../../../sim/worlds/hanna-house.ts';

const SOON = 2_000;
const MINUTE = 60_000;
const inLog = (page: Browser, kind: string) => (page.state.given.log as { kind: string; id: string; state?: string; text?: string; area?: string; what?: string }[]).filter((one) => one.kind === kind);
/** Hanna sits before the talk, and no question is open over it. */
async function talking() {
  const at = await house(['returns', 'label']);
  const page = await at.browser('Hanna Wilk', 'computer');
  return { at, page, says: async (words: string) => { await page.write('say', words); await page.press(page.buttons().find((one) => one.act === 'send' && one.value === 'say')!); await at.pass(SOON); } };
}

test('#talk: words to the coordinator go there with their files, signed by the person, and what they say comes back', async () => {
  const { at, page, says } = await talking();
  await page.files('say', { name: 'Prices.txt', type: 'text/plain', text: 'one, two' });
  await says('What has changed since Monday?');
  await at.pass(SOON);
  const [got] = at.coordinator.got;
  assert.deepEqual([got!.person, got!.text, got!.files.map(({ name }) => name)], ['Hanna Wilk', 'What has changed since Monday?', ['Prices.txt']]);
  assert.equal(at.disk.files.get(`files/${got!.files[0]!.sha256}.0`), 'one, two');
  assert.deepEqual([page.state.sending.length, inLog(page, 'mine').map(({ state }) => state)], [0, ['got']]);
  at.coordinator.working = true;
  at.coordinator.tells('Two labels are new.');
  await at.pass(12_000);
  assert.ok(page.says('Two labels are new.'));
  assert.equal(inLog(page, 'working').length, 1);
  /** The last word of a computer that is silent says nothing of now. */
  at.own.computer('Attic').silent = true;
  await at.pass(MINUTE + 12_000);
  assert.ok(inLog(page, 'working').length === 0 && inLog(await at.browser('Hanna Wilk', 'phone'), 'working').length === 0);
  at.own.computer('Attic').silent = false;
  await at.pass(MINUTE);
  assert.equal(inLog(page, 'working').length, 1);
  /** Another device of hers sees the same. */
  const phone = await at.browser('Hanna Wilk', 'phone');
  assert.deepEqual(inLog(phone, 'coordinator'), inLog(page, 'coordinator'));
  assert.deepEqual(inLog(phone, 'mine'), inLog(page, 'mine'));
  await at.own.start();
  await at.pass(12_000);
  assert.equal(at.coordinator.got.length, 1);
  assert.equal(inLog(page, 'coordinator').length, 1);
});

test('words that nobody fetched say after a minute what they wait for, and go in by themselves later, once', async () => {
  const { at, page, says } = await talking();
  const mine = () => (inLog(page, 'mine') as unknown as { state: string; held?: { why: string } | null }[]).map(({ state, held }) => [state, held?.why ?? null]);
  const attic = at.own.computer('Attic');
  at.coordinator.silent = true;
  await says('Are you there?');
  assert.deepEqual(mine(), [['on-way', null]]);
  await at.pass(MINUTE);
  assert.deepEqual(mine(), [['waits', null]]);
  assert.ok(page.says('Nobody has read it yet. It goes in by itself.'));
  /** The program that carries the letters there finds no open thread of the coordinator. */
  [at.coordinator.silent, attic.noThread] = [false, true];
  await at.pass(MINUTE);
  assert.deepEqual(mine(), [['waits', 'no-thread']]);
  attic.silent = true;
  await at.pass(4 * MINUTE);
  assert.deepEqual(mine(), [['waits', 'silent']]);
  assert.match(page.lines().join('\n'), /Nobody has read it yet\. Attic has been silent since \S+\. It goes in once Attic is awake\./);
  [attic.silent, attic.noThread] = [false, false];
  await at.pass(MINUTE);
  assert.deepEqual([mine(), at.coordinator.got.map(({ mark, text }) => [mark, text])], [[['got', null]], [['W1', 'Are you there?']]]);
  await at.pass(5 * MINUTE);
  assert.equal(at.coordinator.got.length, 1);
});

test('where nobody coordinates there is no talk, and none can be written to, whatever the page sends', async () => {
  const at = await openHouse({ page: HERE.page, site: HERE.site, people: [{ name: 'Hanna Wilk', runsThePage: true, projects: [], areas: ['Home'] }], projects: [{ key: 'returns', name: ASKS.returns().project, computer: 'Attic', asks: [ASKS.returns()] }] }, { start: NOW, zone: ZONE });
  const page = await at.browser('Hanna Wilk');
  assert.ok(!page.all().some(({ field }) => field === 'say'));
  await page.go(ROW.returns);
  await page.press('30 days');
  assert.equal((await page.asks('hand-in', { do: 'say', id: 'words', words: 'Are you there?', files: [] }))!.said.refused, 'bad-call');
});
