import assert from 'node:assert/strict';
import test from 'node:test';
import type { Browser, OpenHouse } from '../../../sim/house.ts';
import type { Device } from '../../../sim/page.ts';
import { ASKS, ROW } from '../../../sim/worlds/hanna-asks.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import { decision } from '../../../sim/worlds/agents-ask.ts';
import { LEAD, twoAreas } from '../../../sim/worlds/two-areas.ts';

const EACH: Device[] = ['phone', 'computer'];
const [SECOND, HOUR] = [1000, 3_600_000];
const TITLE = ASKS.returns().shown.text;
const WITHDRAWN = /^The project withdrew this question \(.+\): Nobody needs it any more\.$/;

const projectOf = (at: OpenHouse) => Object.values(at.projects).find((one) => one.name === ASKS.returns().project)!;
/** The end of it stands above its title, and nothing in it can be answered. */
function standsOver(page: Browser, says: RegExp, why: string) {
  const lines = page.lines();
  const [told, title] = [lines.findIndex((one) => says.test(one)), lines.indexOf(TITLE)];
  assert.ok(told >= 0 && title > told, `${why}: ${lines.join(' | ')}`);
  assert.ok(page.has('Close') && !page.has('30 days'), why);
}

test('a question that ended days ago opens from its notification with its text, and above it that it was withdrawn, when and why', async () => {
  for (const device of EACH) {
    const at = await house(['returns', 'mail']);
    const page = await at.browser('Hanna Wilk', device);
    page.close();
    await projectOf(at).ends(ROW.returns);
    await at.pass(25 * HOUR);
    await page.touchCall(ROW.returns, false);
    assert.equal(page.state.open?.id, ROW.returns, device);
    standsOver(page, WITHDRAWN, device);
    assert.deepEqual([page.notices.number, page.notices.stands], [1, [ROW.mail]], device);
    await at.pass(5 * SECOND);
    standsOver(page, WITHDRAWN, `${device}, after the next looks`);
    await page.press('Close');
    await at.pass(5 * SECOND);
    assert.notEqual(page.state.open?.id, ROW.returns, device);
  }
});
test('an open page opens it on a touch too, and one that slept on the question for days still has the reason', async () => {
  const at = await house(['returns', 'mail']);
  const [touched, slept] = [await at.browser('Hanna Wilk'), await at.browser('Hanna Wilk')];
  await touched.sight(false);
  await slept.go(ROW.returns);
  await slept.sight(false);
  await projectOf(at).ends(ROW.returns);
  await at.pass(25 * HOUR);
  await touched.touchCall(ROW.returns);
  standsOver(touched, WITHDRAWN, 'touched');
  touched.close();
  await slept.sight(true);
  await at.pass(5 * SECOND);
  assert.ok(slept.says('Nobody needs it any more.'));
});
test('it says when it was settled in a chat, and who answered it on another device', async () => {
  for (const [ends, says] of [
    [async (at: OpenHouse) => projectOf(at).ends(ROW.returns, 'Make it 45 days.'), /^You settled this in a chat \(.+\): “Make it 45 days\.”$/],
    [async (at: OpenHouse) => { const other = await at.browser('Hanna Wilk'); await other.go(ROW.returns); await other.press('30 days'); await at.pass(60 * SECOND); other.close(); }, /^Hanna Wilk answered at .+: 30 days\.$/],
  ] as const) {
    const at = await house(['returns', 'mail']);
    const page = await at.browser('Hanna Wilk');
    page.close();
    await ends(at);
    await at.pass(25 * HOUR);
    await page.touchCall(ROW.returns, false);
    standsOver(page, says, String(says));
  }
});
test('a question of an area that the person is not in opens nothing by its name, and the desk tells nothing of it', async () => {
  const { at, mill } = await twoAreas(undefined, undefined, ['Home']);
  const came = (await mill.ask(decision({ short: 'Which gate?' }), { thread: LEAD }))!;
  const item = `${came.item}`;
  await mill.call('withdraw', { item: Number(item), thread: LEAD, why: 'The gate is chosen.', quotes: null, crossing: null });
  const page = await at.browser('Hanna Wilk');
  page.close();
  await at.pass(25 * HOUR);
  await page.touchCall(item, false);
  assert.equal(page.state.open, null);
  const { said } = (await page.asks('look', { about: item }))!;
  assert.ok(!/Which gate|The gate is chosen/.test(JSON.stringify(said)));
});
