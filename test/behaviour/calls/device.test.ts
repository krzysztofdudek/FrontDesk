import assert from 'node:assert/strict';
import test from 'node:test';
import { isDevice } from '../../../src/calls/domain/device.ts';
import saved from '../../saved/calls/push/1.json' with { type: 'json' };

const at = (endpoint: unknown) => ({ endpoint, keys: saved.keys });

const [APPLE, GOOGLE, MOZILLA] = ['push.apple.com', 'fcm.googleapis.com', 'updates.push.services.mozilla.com'];
/** Apple gives a device a name of its own below this one. */
const PHONE = ['web', APPLE].join('.');
const PHONES = `https://${PHONE}/a`;

test('a device is called only at one of the services that wake phones', () => {
  for (const host of [PHONE, GOOGLE, MOZILLA]) assert.equal(isDevice(at(`https://${host}/a`)), true, host);
  for (const host of [`${PHONE}:8443`, `a@${PHONE}`, `${PHONE}.example`, `web${APPLE}`, `a.${GOOGLE}`, '127.0.0.1', 'example.com']) assert.equal(isDevice(at(`https://${host}/a`)), false, host);
  for (const endpoint of [`http://${PHONE}/a`, `//${PHONE}/a`, '', undefined, PHONES + 'a'.repeat(1000)]) assert.equal(isDevice(at(endpoint)), false, String(endpoint));
});
test('without a key that can be encrypted for it is no device', () => {
  const { endpoint, keys } = at(PHONES);
  const offTheCurve = Buffer.from(keys.p256dh, 'base64url').fill(1, 1).toString('base64url');
  const compressed = Buffer.from(keys.p256dh, 'base64url').fill(2, 0, 1).toString('base64url');
  for (const wrong of [undefined, {}, { ...keys, p256dh: offTheCurve }, { ...keys, p256dh: compressed }, { ...keys, p256dh: 'BCVx' }, { ...keys, auth: 'BTBZ' }, { p256dh: keys.p256dh }]) assert.equal(isDevice({ endpoint, keys: wrong }), false);
  for (const wrong of [null, undefined, 'a', 1]) assert.equal(isDevice(wrong), false);
});
