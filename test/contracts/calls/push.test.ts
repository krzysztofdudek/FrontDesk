import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { invented, makeServices } from '../../../sim/ports/calls/push.ts';
import { invented as inventedChance } from '../../../sim/ports/shared/chance.ts';
import { invented as inventedClock } from '../../../sim/ports/shared/clock.ts';
import { seal } from '../../../src/calls/adapters/push/seal.ts';
import { newCallKey, pushServices } from '../../../src/calls/adapters/push/services.ts';
import type { Device } from '../../../src/calls/domain/device.ts';
import type { Call, Push } from '../../../src/calls/ports/push.ts';
import { savedText } from '../../driver/folder.ts';
import { newDevice, pushServiceFor } from '../../driver/push-service.ts';

type Service = 'takes it' | 'knows no such device' | 'refuses' | 'is silent';
type Place = { port: Push; device: Device; came(): readonly { text: string; lives: number; urgent: boolean }[] };
const CALL: Call = { text: 'Returns portal has a question \u2026', lives: 3600, urgent: true, replaces: 'question 7' };

function contract(side: string, make: (t: TestContext, service: Service) => Promise<Place>) {
  test(`${side} push: the device gets the text as it was, and the service how long and how urgent`, async (t) => {
    const { port, device, came } = await make(t, 'takes it');
    assert.equal(await port.send(device, CALL), 'sent');
    assert.equal(await port.send(device, { text: '', lives: 0, urgent: false }), 'sent');
    assert.deepEqual(came().map(({ text, lives, urgent }) => ({ text, lives, urgent })), [{ text: CALL.text, lives: 3600, urgent: true }, { text: '', lives: 0, urgent: false }]);
  });
  test(`${side} push: a device that is gone, a call that is refused and a service that is silent are three things`, async (t) => {
    for (const [service, said] of [['knows no such device', 'gone'], ['refuses', 'refused'], ['is silent', 'could not ask']] as const) {
      const { port, device } = await make(t, service);
      assert.equal(await port.send(device, CALL), said, service);
    }
  });
  test(`${side} push: the longest text goes, and one byte more is refused`, async (t) => {
    const { port, device, came } = await make(t, 'takes it');
    assert.deepEqual([await port.send(device, { ...CALL, text: 'a'.repeat(3993) }), await port.send(device, { ...CALL, text: `${'a'.repeat(3992)}\u00e9` })], ['sent', 'refused']);
    assert.equal(came().length, 1);
  });
}

const PAGE = 'https://attic.hanna.example';
const NOW = '2031-03-10T09:00:00.000Z';
const realTo = (key = newCallKey(), page = PAGE) => pushServices({ key, page, clock: inventedClock(NOW), chance: inventedChance(), limits: { limitMs: 10_000, largest: 1000 } });

contract('simulated', async (_, service) => {
  const services = makeServices();
  const device = { endpoint: 'https://device.example/1', keys: newDevice().keys };
  if (service === 'knows no such device') services.gone.add(device.endpoint);
  if (service === 'refuses') services.refused.add(device.endpoint);
  services.silent = service === 'is silent';
  return { port: invented(services), device, came: () => services.came.get(device.endpoint) ?? [] };
});
contract('real', async (t, service) => {
  const made = newDevice();
  const { endpoint, heard, close } = await pushServiceFor(t, made, { 'takes it': 201, 'knows no such device': 410, 'refuses': 403, 'is silent': 201 }[service]);
  if (service === 'is silent') await close();
  return { port: realTo(), device: { endpoint, keys: made.keys }, came: () => heard };
});

test('real push: what a service answers says whether another try is worth it', async (t) => {
  for (const [status, said] of [[200, 'sent'], [404, 'gone'], [400, 'refused'], [413, 'refused'], [302, 'could not ask'], [429, 'could not ask'], [500, 'could not ask'], [503, 'could not ask']] as const) {
    const made = newDevice();
    const { endpoint } = await pushServiceFor(t, made, status);
    assert.equal(await realTo().send({ endpoint, keys: made.keys }, CALL), said, `${status}`);
  }
});

test('real push: it says who calls, to this service alone and for half a day', async (t) => {
  const [made, key] = [newDevice(), newCallKey()];
  const { endpoint, origin, heard } = await pushServiceFor(t, made);
  await realTo(key).send({ endpoint, keys: made.keys }, CALL);
  assert.deepEqual([heard[0]?.key, heard[0]?.from], [key.public, { aud: origin, exp: Date.parse('2031-03-10T21:00:00.000Z') / 1000, sub: PAGE }]);
});

test('real push: a page of one computer alone is no address by which a service finds anybody, so the call names none', async (t) => {
  const made = newDevice();
  const { endpoint, origin, heard } = await pushServiceFor(t, made);
  assert.equal(await realTo(newCallKey(), 'http://localhost:4610').send({ endpoint, keys: made.keys }, CALL), 'sent');
  assert.deepEqual(heard[0]?.from, { aud: origin, exp: Date.parse('2031-03-10T21:00:00.000Z') / 1000 });
});

test('real push: calls that replace each other have one topic, others have another, and every service takes it', async (t) => {
  const made = newDevice();
  const { endpoint, heard } = await pushServiceFor(t, made);
  for (const replaces of ['question 7', 'question 7', 'a']) await realTo().send({ endpoint, keys: made.keys }, { ...CALL, replaces });
  await realTo().send({ endpoint, keys: made.keys }, { text: 'a', lives: 1, urgent: false });
  const [first, again, other, none] = heard.map(({ topic }) => topic);
  assert.ok(first && first === again && other && other !== first && none === null);
});

test('real push: encrypts byte for byte as the example of RFC 8291', async () => {
  const saved = JSON.parse(await savedText('calls/push/1.json')) as { text: string; keys: Device['keys']; salt: string; private: string; body: string };
  const bytes = [saved.salt, saved.private].map((one) => Buffer.from(one, 'base64url'));
  assert.equal(Buffer.from(seal(saved.text, saved, () => bytes.shift() ?? Buffer.alloc(0))).toString('base64url'), saved.body);
});
