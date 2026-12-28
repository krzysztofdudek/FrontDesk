import assert from 'node:assert/strict';
import test from 'node:test';
import { consent, decision } from '../../../sim/worlds/agents-ask.ts';
import { copiedHouse } from '../../../sim/worlds/gone-back.ts';

const SEND = 'Sign with your face and send';
const AGAIN = 'If you have answered this already, please answer again.';

test('the page says that it went back until somebody opens that, asks for the same answer once more, and takes no yes under an old number', async () => {
  const one = await copiedHouse();
  const { studio, at, page } = one;
  const item = { waits: await studio.asks(decision()), closed: await studio.asks(consent({ text: 'Closed by it?' })), yes: await studio.asks(consent({ text: 'Never used?' })), no: await studio.asks(consent({ text: 'Declined before it?' })) };
  await one.answers(item.yes, SEND);
  await one.answers(item.no, 'Do not send it');
  await one.copies();
  assert.ok(!page.says('This page went back'));
  /** She has this open while the desk goes back. */
  await page.go(item.closed);
  const attic = one.dies();
  assert.equal((await attic.goesBack('--keys', studio.digits.slice(0, 4))).code, 0);
  await attic.starts();
  await at.pass(60_000);
  assert.ok(page.says('Front Desk went back to a copy, and nobody knows whether this was already done. Have it asked anew.'), page.lines().join('\n'));
  await page.reload();
  await one.soon();
  const news = 'This page went back to';
  assert.ok(page.says(news) && page.says('What you answered, changed, wrote or removed after that is not here. See whether your last answers stand as you gave them.'), page.lines().join('\n'));
  await page.press(page.buttons().find((its) => its.act === 'news')!);
  await at.pass(5000);
  assert.ok(!page.says(news), page.lines().join('\n'));
  await page.reload();
  assert.ok(!page.says(news));
  await page.go(item.waits);
  assert.ok(page.says(AGAIN), page.lines().join('\n'));
  await one.answers(item.waits, '30 days');
  const entry = (its: string) => (page.state.given.log as { item?: string; state?: string; code?: string }[]).filter((log) => log.item === its).at(-1);
  assert.equal(entry(item.waits)?.state, 'arrived');
  assert.ok(page.says('Nobody knows whether it went out.'), page.lines().join('\n'));
  /** She changes her mind about one that she had declined. */
  await page.press(page.buttons().find((its) => its.act === 'change' && String(its.value).startsWith(item.no))!);
  page.scrollToEnd();
  await page.press(SEND);
  await one.soon();
  assert.deepEqual([entry(item.no)?.state, entry(item.no)?.code], ['refused', 'went-back']);
  assert.ok(page.says('Front Desk went back to a copy, and nobody knows whether this was already done. Nothing was done with your answer. Have it asked anew.'), page.lines().join('\n'));
  studio.studio.disk.files.set('~/work/mail.txt', consent().agree!.text);
  const { code, says } = await studio.types('use', item.no, '--for', 'the mail', '--text', 'mail.txt');
  assert.equal(code, 1, says);
  const asked = await studio.asks(decision({ text: 'Asked since?' }));
  await one.soon();
  await page.go(asked);
  assert.ok(!page.says(AGAIN), 'that one was never in the copy');
});
