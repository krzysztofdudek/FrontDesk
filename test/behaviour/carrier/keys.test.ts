import assert from 'node:assert/strict';
import test from 'node:test';
import { SOON, studioIn } from '../../../sim/studio.ts';
import { signer } from '../../../sim/things/signer.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import { writeKey } from '../../../src/asking/offers.ts';

const KEYS = '~/.config/front-desk/keys.jsonl';
const [NINE, TEN, ELEVEN] = ['2031-03-10T09:00:00.000Z', '2031-03-10T10:00:00.000Z', '2031-03-10T11:00:00.000Z'];
type Entry = Awaited<ReturnType<typeof signer>>['entry'];

/** Studio, where somebody has typed the digits of Hanna's phone, and a desk that tells of these keys. What the list there says of each key in the end. */
async function told(tells: (one: { phone: Hand; laptop: Hand; tablet: Hand }) => Promise<readonly Entry[]>) {
  const at = await house([]);
  const { studio, lies } = await studioIn(at, { trusts: false });
  const hand = (name: string) => signer('Hanna Wilk', { site: 'hanna.example', page: at.own.page }, name);
  const all = { phone: await hand('phone'), laptop: await hand('laptop'), tablet: await hand('tablet') };
  studio.disk.files.set(KEYS, `${writeKey({ kind: 'compared', at: NINE, person: 'Hanna Wilk', entry: all.phone.entry })}\n`);
  const keys = (await tells(all)).map((entry) => ({ person: 'Hanna Wilk', entry }));
  let counts: { key: string; why: string | null }[] = [];
  const behind = studio.desk.takes;
  studio.desk.takes = (heard) => { const call = JSON.parse(new TextDecoder().decode(heard.body)); if (call.do === 'round') ({ counts } = call); return behind(heard); };
  lies((what, said) => { if (what === 'round') said.keys = keys; });
  await at.pass(2 * SOON);
  const lines = studio.disk.files.get(KEYS)!.split('\n').length;
  await at.pass(2 * SOON);
  assert.equal(studio.disk.files.get(KEYS)!.split('\n').length, lines, 'nothing is written down twice');
  return Object.fromEntries(Object.entries(all).map(([name, { entry }]) => [name, counts.find(({ key }) => key === entry.id)?.why])) as Record<keyof typeof all, string | null | undefined>;
}
type Hand = Awaited<ReturnType<typeof signer>>;

test('a key that one vouches for which counts here counts too, and any other waits for its digits', async () => {
  assert.deepEqual(await told(async ({ phone, laptop, tablet }) => [await phone.vouches(laptop.entry, TEN), tablet.entry]), { phone: null, laptop: null, tablet: 'unknown-key' });
});

test('whoever slept through a change of phones takes the new key in, and then the end of the old one that it signed, in whatever order the desk tells them', async () => {
  const both = async ({ phone, laptop }: Record<'phone' | 'laptop', Hand>) => [await laptop.ends(phone.entry, ELEVEN), await phone.vouches(laptop.entry, TEN)];
  assert.deepEqual(await told(both), { phone: 'ended', laptop: null, tablet: undefined });
  assert.deepEqual(await told(async (all) => (await both(all)).toReversed()), { phone: 'ended', laptop: null, tablet: undefined });
});

test('a key lets nobody in and ends nobody after its own end', async () => {
  const all = await told(async ({ phone, laptop, tablet }) => [
    await laptop.ends(phone.entry, ELEVEN), await phone.vouches(laptop.entry, TEN), await phone.vouches(tablet.entry, '2031-03-10T11:30:00.000Z'),
  ]);
  assert.deepEqual(all, { phone: 'ended', laptop: null, tablet: 'unknown-key' });
  const later = await told(async ({ phone, laptop, tablet }) => [
    await laptop.ends(phone.entry, ELEVEN), await phone.vouches(laptop.entry, TEN), await phone.ends(await phone.vouches(tablet.entry, TEN), '2031-03-10T11:30:00.000Z'),
  ]);
  assert.deepEqual(later, { phone: 'ended', laptop: null, tablet: null });
});

test('an end that no key signed which counts here is none, and the last key does not end this way', async () => {
  assert.deepEqual(await told(async ({ phone, laptop, tablet }) => [await tablet.ends(phone.entry, ELEVEN), await phone.vouches(laptop.entry, TEN)]), { phone: null, laptop: null, tablet: undefined });
  assert.deepEqual(await told(async ({ phone, laptop }) => [{ ...phone.entry, until: ELEVEN as never }, await phone.vouches(laptop.entry, TEN)]), { phone: null, laptop: null, tablet: undefined });
  assert.deepEqual(await told(async ({ phone }) => [await phone.ends(phone.entry, ELEVEN)]), { phone: null, laptop: undefined, tablet: undefined });
});

test('whoever types the digits before the key has come here is told to type them again, and once they count that they do', async () => {
  const { at, studio, types, digits } = await studioIn(await house([]), { trusts: false });
  studio.disk.files.delete(KEYS);
  const trusts = () => types('trust', digits, '--person', 'Hanna Wilk');
  const early = await trusts();
  assert.deepEqual([early.code, /wait a minute and type the same again\./.test(early.says)], [1, true], early.says);
  await at.pass(60_000);
  assert.deepEqual(await trusts(), { code: 0, says: 'This key of Hanna Wilk counts on this computer from now on.' });
  assert.deepEqual(await trusts(), { code: 0, says: 'This key of Hanna Wilk counts on this computer already.' });
  assert.equal((await types('trust', digits, '--person', 'Omar Lind')).code, 1);
  assert.equal((await types('distrust', digits, '--quotes', 'I lost it.')).code, 0);
  const late = await trusts();
  assert.deepEqual([late.code, late.says.startsWith('This key of Hanna Wilk has ended on this computer')], [1, true], late.says);
});
