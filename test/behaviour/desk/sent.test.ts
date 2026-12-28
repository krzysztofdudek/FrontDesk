import assert from 'node:assert/strict';
import test from 'node:test';
import { ROW } from '../../../sim/worlds/hanna-asks.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import { canonical } from '../../../src/shared/both/text.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';

const TEN_SECONDS = 10_000;
const SOON = 4_000;
const DAY = 86_400_000;
const HOUR = 3_600_001;

test('a consent stands under Sent once an agent has begun on it, and as sent only once the agent said so', async () => {
  const at = await house(['returns', 'mail']);
  const page = await at.browser('Hanna Wilk');
  await page.go(ROW.mail);
  await page.press('agree');
  await at.pass(TEN_SECONDS + SOON);
  const { computer, answers } = at.projects['rates']!;
  const [{ mark, proof }] = answers as [any];
  const opens = async () => { await page.press('More'); await page.press('Sent'); await at.pass(SOON); };
  await opens();
  assert.ok(page.says('Nothing yet.'), JSON.stringify(page.lines()));
  await computer.call('use', { mark, agreed: proof.text.agreed, answer: sumOf(canonical(proof.text)), what: 'The mail to three carriers.' });
  await at.pass(SOON);
  assert.ok(page.says('Begun at 10:42. No word since.') && !page.says('Went out'), JSON.stringify(page.lines()));
  await computer.call('done', { mark, known: true });
  await at.pass(SOON);
  assert.ok(page.says('Went out 10:42'));
  const [one] = page.state.sent;
  assert.deepEqual([one.to, one.item, one.files.map((file: { name: string; gone: boolean }) => [file.name, file.gone])], ['Alder Parcel, Brook Express, Tern Post', '122', [['Volumes 2026.xlsx', false], ['Depots.pdf', false]]]);
  /** A call from another address hears nothing, and a look that does not ask for it brings none. */
  assert.equal(await page.asks('look', { sent: true }, { of: 'https://elsewhere.example' }), null);
  assert.equal((await page.asks('look', {}))!.said.look.sent, undefined);
  /** A computer asks as itself and hears of no such thing. */
  assert.ok(!JSON.stringify(await computer.call('look', { sent: true } as never).catch(String)).includes('Volumes 2026.xlsx'));
  /** Long after the end of the question only the names of its files are left. */
  at.clock.set(new Date(Date.parse(at.clock.now()) + 91 * DAY).toISOString());
  await at.own.start();
  await at.pass(HOUR);
  await at.pass(SOON);
  await opens();
  assert.deepEqual(page.state.sent[0].files.map(({ name, gone }: { name: string; gone: boolean }) => [name, gone]), [['Volumes 2026.xlsx', true], ['Depots.pdf', true]]);
});
