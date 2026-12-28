import assert from 'node:assert/strict';
import test from 'node:test';
import { checkMade, type MadeKey } from '../../../src/people/domain/new-passkey.ts';
import saved from '../../saved/people/signed/2.json' with { type: 'json' };

const PAGE = 'https://desk.example.com:8443';
const ASKED = { challenge: Uint8Array.from({ length: 32 }, (_, at) => at), site: 'example.com', pages: ['https://desk.example.com', PAGE] };
const publicOf = (length: number) => saved.people.people.flatMap(({ keys }) => keys).filter((key) => key.public.length === length).map((key) => key.public);
/** Two keys of the kind that a phone makes, and one of the kind that a computer with Windows can make. */
const [[phone = '', stranger = ''], [windows = '']] = [publicOf(122), publicOf(392)];
const raw = (text: string) => Buffer.from(text, 'base64url');

/** What a device writes about its key. The numbers in front of it are those of WebAuthn, level 3, part 6.5.1. */
const written = { [phone]: ['a5010203262001215820', raw(phone).subarray(27, 59), '225820', raw(phone).subarray(59)], [windows]: ['a401030339010020590100', raw(windows).subarray(33, 289), '2143', Buffer.of(1, 0, 1)] };
type Device = { site: string; marks: number; id: string; said: object; public: string; holds: string };
async function made(more: Partial<Device> = {}): Promise<MadeKey> {
  const { site, marks, id, said, public: given, holds } = { site: ASKED.site, marks: 0x45, id: 'aW52ZW50ZWQgaWQ', said: {}, public: phone, holds: phone, ...more };
  const name = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(site)));
  const own = 'aW52ZW50ZWQgaWQ';
  const key = (written[holds] ?? []).map((part) => (typeof part === 'string' ? Buffer.from(part, 'hex') : part));
  return {
    id, public: given,
    authenticatorData: Buffer.concat([name, Buffer.of(marks), Buffer.alloc(4 + 16), Buffer.of(0, raw(own).length), raw(own), ...key]).toString('base64url'),
    clientDataJSON: Buffer.from(JSON.stringify({ type: 'webauthn.create', challenge: Buffer.from(ASKED.challenge).toString('base64url'), origin: PAGE, crossOrigin: false, ...said })).toString('base64url'),
  };
}
const wordOf = async (more: Partial<Device>) => { const came = checkMade(await made(more), ASKED); return came.ok ? 'good' : came.refused; };

test('a key that a phone or a computer made on this page is taken with its id', async () => {
  for (const one of [phone, windows]) assert.deepEqual(checkMade(await made({ public: one, holds: one }), ASKED), { ok: true, value: { id: 'aW52ZW50ZWQgaWQ', public: one } });
  assert.equal(await wordOf({ said: { crossOrigin: undefined } }), 'good', 'older browsers do not say it');
});
test('another page under the same name, another port and a frame of another page make no key here', async () => {
  for (const said of [{ origin: 'https://desk.example.com:9443' }, { origin: 'https://agent.example.com' }, { origin: undefined }, { crossOrigin: true }]) assert.equal(await wordOf({ said }), 'wrong-page');
  assert.equal(await wordOf({ site: 'desk.example.com' }), 'wrong-site');
});
test('an answer to something else is no key', async () => {
  assert.equal(await wordOf({ said: { type: 'webauthn.get' } }), 'wrong-kind');
  assert.equal(await wordOf({ said: { challenge: 'AAAA' } }), 'other-text');
});
test('without a finger or a face there is no key', async () => {
  for (const marks of [0x41, 0x44, 0x40]) assert.equal(await wordOf({ marks }), 'not-verified');
});
test('the id and the public half have to be those that the device wrote down', async () => {
  assert.equal(await wordOf({ public: stranger }), 'mismatch');
  assert.equal(await wordOf({ id: 'b3RoZXI' }), 'mismatch');
  assert.equal(await wordOf({ id: '' }), 'mismatch');
});
test('whatever cannot be read is refused by a word', async () => {
  const good = await made();
  const words = [{ clientDataJSON: '' }, { clientDataJSON: 'bnVsbA' }, { public: 'AAAA' }, { authenticatorData: '' }, { authenticatorData: raw(good.authenticatorData).subarray(0, 54).toString('base64url') }, { authenticatorData: raw(good.authenticatorData).subarray(0, 80).toString('base64url') }]
    .map((more) => { const came = checkMade({ ...good, ...more }, ASKED); return came.ok ? 'good' : came.refused; });
  assert.deepEqual(words, ['unreadable', 'unreadable', 'refused-algorithm', 'wrong-site', 'unreadable', 'mismatch']);
  assert.equal(await wordOf({ marks: 0x05 }), 'unreadable');
  /** The same numbers as a key for another way of signing, RSA-PSS, which has no form that a browser hands out. */
  assert.equal(await wordOf({ public: Buffer.concat([Buffer.from('30820120300b06092a864886f70d01010a', 'hex'), raw(windows).subarray(19)]).toString('base64url') }), 'refused-algorithm');
});
