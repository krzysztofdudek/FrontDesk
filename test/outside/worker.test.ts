import assert from 'node:assert/strict';
import test from 'node:test';
import { numbersIn, runningWorker } from '../driver/alone.ts';

const CALL = { title: 'Returns portal', text: 'Which way back?', item: 'returns/7', waits: 2 };
const said = (call: object) => JSON.stringify(call);

test('a call is shown with its number, and a later one about the same question takes its place', async () => {
  const device = await runningWorker();
  await device.called(said(CALL));
  await device.called(said({ ...CALL, text: 'It changed', waits: 1 }));
  assert.deepEqual([device.shown.map(({ title, body }) => [title, body]), device.number], [[['Returns portal', 'It changed']], 1]);
});
test('whatever came, something is shown, or an iPhone takes the right to call away', async () => {
  for (const call of [null, 'no JSON', 'null', '7', said({ form: 9 }), said({ title: 7 })]) {
    const device = await runningWorker();
    await device.called(call);
    assert.deepEqual(device.shown.map(({ title, body }) => [title, body]), [['Front Desk', 'Something waits. Open the page.']], String(call));
  }
});
test('what was answered on another device goes from this one too, and the rest stays', async () => {
  const device = await runningWorker();
  for (const item of ['a', 'b', 'c']) await device.called(said({ ...CALL, item }));
  await device.called(said({ ...CALL, item: 'd', over: ['a', 'c'], waits: 0 }));
  assert.deepEqual([device.shown.map(({ data }) => data.item), device.number], [['b', 'd'], 0]);
});
test('a device that shows no number shows the call all the same', async () => {
  const device = await runningWorker({ counts: false });
  await device.called(said(CALL));
  assert.deepEqual([device.shown.length, device.number], [1, null]);
});
test('the open page sets the number that a call has left, and takes away what is over; a browser without a number, or without a worker, loses nothing', async () => {
  const [device, bare] = [await runningWorker(), await runningWorker({ counts: false })];
  for (const one of [device, bare]) for (const item of ['a', 'b', null]) await one.called(said({ ...CALL, item, waits: 3 }));
  const stands = () => device.shown.map(({ data }) => data.item);
  await numbersIn(device.navigator, { waits: 1, stands: ['b'] });
  assert.deepEqual([device.number, stands()], [1, ['b', null]]);
  await numbersIn(device.navigator, { waits: 0, stands: ['an alarm'] });
  assert.deepEqual([device.number, stands()], [0, [null]], 'it may speak of what is broken');
  await numbersIn(device.navigator, { waits: 0, stands: [] });
  assert.deepEqual([device.number, stands()], [0, []]);
  await numbersIn(bare.navigator, { waits: 1, stands: ['b'] });
  assert.deepEqual([bare.number, bare.shown.length], [null, 2]);
  await numbersIn({}, { waits: 2, stands: [] });
});
test('a touch opens the question, in the page that is open or in a new one, and takes the call away', async () => {
  const [closed, open] = [await runningWorker(), await runningWorker({ open: true })];
  for (const device of [closed, open]) { await device.called(said(CALL)); await device.touched(device.shown[0]); }
  assert.deepEqual([closed.opened, closed.shown], [['/#question/returns%2F7'], []]);
  assert.deepEqual([open.opened, open.front, open.told], [[], 1, [said({ item: CALL.item })]]);
});
test('a touch on a call that could not be read opens the page as it is', async () => {
  const device = await runningWorker();
  await device.called(null);
  await device.touched(device.shown[0]);
  assert.deepEqual(device.opened, ['/']);
});
test('a new worker takes over at once', async () => {
  const device = await runningWorker();
  await device.installed();
  assert.equal(device.took, true);
});
