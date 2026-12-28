import assert from 'node:assert/strict';
import test from 'node:test';
import type { Browser, OpenHouse } from '../../../sim/house.ts';
import { ROW } from '../../../sim/worlds/hanna-asks.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';

const [SOON, MINUTE] = [2_000, 60_000];
const calls = (at: OpenHouse, door: string) => at.heard.filter((one) => one.door === door).map(({ asked }) => JSON.parse(new TextDecoder().decode(asked)));
/** The answer that a page of 0.1.8 had not sent yet when it was closed, as it lies in the memory of the browser. */
function left(page: Browser, more: object = {}) {
  const { open, at } = page.state;
  return { kind: 'answer', id: 'left here', row: open.id, project: open.item.project, item: open.item.item, print: open.item.print, question: open.item, pick: 1, words: null, files: [], about: null, at: new Date(at).toISOString(), signed: true, instead: null, before: null, state: 'here', noRoom: false, ...more };
}

test('an answer that waited on the device from the version before goes out once, under its name and without what a key signed, and the rest of the memory stays', async () => {
  for (const proof of [undefined, { text: { print: 'of then' }, signed: {} }]) {
    const at = await house(['returns', 'mail']);
    const page = await at.browser('Hanna Wilk');
    await page.go(ROW.returns);
    const entry = left(page, proof ? { proof } : {});
    page.memory.set('kept', { sending: [entry], drafts: { [ROW.mail]: 'Words from before.' }, proofs: { 'left here': proof ?? null } });
    await page.reload(); await at.pass(MINUTE);
    await page.reload(); await at.pass(MINUTE);
    const answers = calls(at, 'hand-in').filter((one) => one.do === 'answer');
    assert.deepEqual(answers.map(({ id, pick }) => [id, pick]), [['left here', 1]]);
    assert.deepEqual(Object.keys(answers[0]).sort(), ['about', 'do', 'files', 'id', 'instead', 'pick', 'question', 'words']);
    assert.equal(at.projects['returns']!.answers.length, 1);
    const kept = page.memory.get('kept') as { drafts: Record<string, string>; proofs: object; sending: unknown[] };
    assert.deepEqual([kept.drafts[ROW.mail], Object.keys(kept.proofs), kept.sending], ['Words from before.', ['left here'], []]);
  }
});

test('the page names the place where it is called when it looks, and when it switches calling off', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk');
  await page.room('more');
  await page.press('Notifications on this device'); await at.pass(SOON);
  const place = calls(at, 'look').findLast((one) => one.place !== undefined)?.place;
  assert.match(place, /^[\da-f]{64}$/);
  await page.press('Notifications on this device'); await at.pass(SOON);
  assert.deepEqual(calls(at, 'hand-in').filter((one) => one.do === 'do-not-call'), [{ do: 'do-not-call', place }]);
});
