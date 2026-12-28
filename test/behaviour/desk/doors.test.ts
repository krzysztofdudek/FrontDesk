import assert from 'node:assert/strict';
import test from 'node:test';
import { DOORS, keyFrom, pairFor, request, type Browser } from '../../../sim/house.ts';
import { ASKS, ROW } from '../../../sim/worlds/hanna-asks.ts';
import { house, PAGE } from '../../../sim/worlds/hanna-house.ts';
import { agreesTo, answerText, canonical, deskText, openingText } from '../../../src/shared/both/signed.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';

const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
/** Everything that anybody could hand in at a door, in its right form. */
const CALLS: Record<string, unknown> = {
  look: { sum: null }, 'hand-in': { do: 'put-off', item: ROW.returns, until: 'computer' }, bring: `${JSON.stringify({ sha256: '0'.repeat(64), part: 0 })}\nhello`,
  piece: { sha256: '0'.repeat(64), from: 0, bytes: 10 }, ticket: { sha256: '0'.repeat(64) }, enter: { key: 'nobody' }, 'ask-to-join': {},
};
const pageOf = (page: Browser) => page.memory.get('me') as { person: string; key: string };

test('a stranger gets the same bytes at every door, whatever they bring, and as if nothing were there', async () => {
  const at = await house();
  const hanna = await at.browser('Hanna Wilk');
  const pair = await pairFor('a stranger');
  const own = hanna.memory.get('device') as CryptoKeyPair;
  const now = at.clock.now();
  /** These bytes really lie beside a question that waits. */
  const { sha256 } = hanna.state.given.waits.find((one: { item: string }) => one.item === ROW.mail).shown.files[0];
  const calls: Record<string, unknown> = { ...CALLS, piece: { sha256, from: 0, bytes: 10 }, ticket: { sha256 } };
  const replies = [await at.ask(`${PAGE}/nothing-of-the-kind`, { method: 'GET', headers: {}, body: new Uint8Array() })];
  for (const { name, path, how, who } of DOORS) {
    if (who === 'anybody' && !(name in CALLS)) continue;
    const what = calls[name] ?? '';
    for (const heard of [
      { ...await request(name, what, now), method: how },
      { ...await request(name, what, now, pair), method: how },
      /** The key of Hanna's device, a moment too old, for another door, and under another body. */
      { ...await request(name, what, '2026-12-23T04:40:00.000Z', own), method: how },
      { ...await request(name === 'look' ? 'piece' : 'look', what, now, own), method: how },
      { ...await request(name, what, now, own), method: how, body: new TextEncoder().encode('{"do":"no-second-key"}') },
      { ...await request(name, what, now, own), method: how === 'POST' ? 'GET' : 'POST' },
    ]) {
      if (name === 'enter' && heard.method === 'POST') continue;
      replies.push(await at.ask(`${PAGE}${path}`, heard));
    }
  }
  assert.ok(replies.length > 30);
  for (const reply of replies) assert.deepEqual([reply?.status, text(reply!.bytes), reply!.headers], [404, 'nothing here', replies[0]!.headers]);
  assert.ok(!at.disk.files.has('desk/answers.jsonl'));
});

test('a person hears nothing of a project that is not theirs, whatever they ask for by its name', async () => {
  const at = await house();
  const [hanna, omar] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind')];
  const mail = hanna.state.given.waits.find((one: { item: string }) => one.item === ROW.mail);
  const [file] = mail.shown.files;
  assert.ok((await hanna.asks('piece', { sha256: file.sha256, from: 0, bytes: 100 }))!.said.includes('Volumes'));
  const hidden = await omar.asks('piece', { sha256: file.sha256, from: 0, bytes: 100 });
  assert.deepEqual(hidden, await omar.asks('piece', { sha256: '0'.repeat(64), from: 0, bytes: 100 }));
  assert.deepEqual((await omar.asks('ticket', { sha256: file.sha256 }))!.said, { refused: 'gone' });
  for (const [does, unknown] of [[{ do: 'put-off', item: ROW.mail, until: 'computer' }, { do: 'put-off', item: '9999', until: 'computer' }]]) assert.deepEqual(await omar.asks('hand-in', does), await omar.asks('hand-in', unknown));
  /** No byte that ever went to Omar names what is not his. */
  const his = at.own.heard.filter(({ to }) => to === omar.device).map(({ reply }) => text(reply.bytes));
  assert.ok(his.length > 3);
  for (const word of ['Carrier rates', 'Rezepte', 'Halden', 'Can this mail go', 'Studio', 'Attic', 'Bohnen']) assert.ok(!his.some((one) => one.includes(word)), word);
  /** An answer to it, signed in the right way. */
  const { person, key } = pageOf(omar);
  const said = answerText({ desk: 'attic', area: 'Home', item: ROW.mail, kind: 'consent', print: mail.print, pick: 1, agreed: sumOf(agreesTo(mail, 1)!), words: null, files: [], person, key, at: '2026-12-23T04:57:05Z' });
  const { signed } = await omar.window.signWithFinger(canonical(said), { site: at.site, keys: [key] });
  const { now: _, ...question } = mail;
  await omar.asks('hand-in', { do: 'answer', id: 'mine', about: null, instead: null, question, proof: { text: said, signed: { ...signed, session: null } } });
  await at.pass(12_000);
  assert.deepEqual(at.projects['rates']!.answers, []);
  assert.equal(omar.state.given.log.find(({ id }: { id: string }) => id === 'mine').code, 'gone');
});

test('an answer needs a signature of whoever hands it in, over the print of what stands there, and a finger where it cannot be undone', async () => {
  const at = await house();
  const [hanna, omar] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind')];
  const { now: _, ...question } = hanna.state.given.waits.find((one: { item: string }) => one.item === ROW.money);
  const base = { desk: 'attic', area: 'Home', item: ROW.money, kind: 'decision', print: question.print, pick: 1, agreed: null, words: null, files: [], at: '2026-12-23T04:57:05Z' };
  const signedBy = async (page: Browser, said: object) => ({ text: said, signed: { ...(await page.window.signWithFinger(canonical(said), { site: at.site, keys: [] })).signed, session: null } });
  const hand = async (page: Browser, proof: object, asked = question) => (await page.asks('hand-in', { do: 'answer', id: `try ${Math.floor(at.own.heard.length)}`, about: null, instead: null, question: asked, proof }))!.said.refused;
  const good = answerText({ ...base, ...pageOf(hanna) });
  assert.equal(await hand(omar, await signedBy(hanna, good)), 'bad-signature');
  assert.equal(await hand(hanna, { ...await signedBy(hanna, good), text: { ...good, pick: 2 } }), 'bad-signature');
  assert.equal(await hand(hanna, await signedBy(hanna, { ...good, at: '2026-12-23T05:57:05Z' })), 'wrong-hour');
  assert.equal(await hand(hanna, await signedBy(hanna, good), { ...question, shown: { ...question.shown, text: 'Another text' } }), 'bad-call');
  assert.equal(await hand(hanna, await signedBy(hanna, { ...good, pick: 9 })), 'bad-call');
  const file = { sha256: '0'.repeat(64), bytes: 3, type: 'text/plain', name: 'a.txt', says: null };
  assert.equal(await hand(hanna, await signedBy(hanna, { ...good, files: [file] })), 'no-file');
  /** An open session signs words here, and no answer that decides something. */
  const pair = await pairFor('a stranger');
  const opened = { public: (await keyFrom(pair)).public, from: '2026-12-23T04:57:00Z', until: '2026-12-23T06:57:00Z' };
  const { signed: under } = await hanna.window.signWithFinger(canonical(openingText({ ...pageOf(hanna), session: opened.public, ...opened })), { site: at.site, keys: [] });
  const signature = await (await keyFrom(pair)).signatureOf(canonical(good));
  assert.equal(await hand(hanna, { text: good, signed: { ...under, session: { ...opened, signature } } }), 'bad-signature');
  assert.equal(await hand(hanna, await signedBy(hanna, good)), undefined);
  await at.pass(12_000);
  assert.equal(at.projects['returns']!.answers.length, 1);
});

test('a text for somebody else is signed by nobody else, whatever the page says of it, and one that names nobody waits for whoever runs the page', async () => {
  const at = await house([]);
  const [hanna, omar] = [await at.browser('Hanna Wilk'), await at.browser('Omar Lind')];
  const { returns } = at.projects;
  const [his, open] = [await returns!.ask({ ...ASKS.pay(), for: 'Omar Lind' }), await returns!.ask({ ...ASKS.pay(), for: null })];
  await at.pass(4_000);
  const signs = async (page: Browser, item: string) => {
    const { now: _, ...question } = page.state.given.waits.find((one: { item: string }) => one.item === item);
    const said = answerText({ desk: 'attic', area: 'Home', item, kind: 'consent', print: question.print, pick: 1, agreed: sumOf(agreesTo(question, 1)!), words: null, files: [], ...pageOf(page), at: '2026-12-23T04:57:15Z' });
    const { signed } = await page.window.signWithFinger(canonical(said), { site: at.site, keys: [] });
    return (await page.asks('hand-in', { do: 'answer', id: `of ${item}`, about: null, instead: null, question: { ...question, for: pageOf(page).person }, proof: { text: said, signed: { ...signed, session: null } } }))!.said;
  };
  assert.deepEqual([await signs(hanna, his), await signs(omar, open)], [{ refused: 'bad-call' }, { refused: 'bad-call' }]);
  assert.deepEqual([await signs(omar, his), await signs(hanna, open)], [{ done: null }, { done: null }]);
});

test('what a person signs for the desk opens one thing, once, and for five minutes', async () => {
  const at = await house();
  const page = await at.browser('Hanna Wilk');
  const say = async (moment: string, what = 'say') => { const said = deskText({ what, words: 'Hello.', ...pageOf(page), at: moment }); const { signed } = await page.window.signWithFinger(canonical(said), { site: at.site, keys: [] }); return { text: said, signed: { ...signed, session: null } }; };
  const hand = async (id: string, proof: object) => (await page.asks('hand-in', { do: 'say', id, proof }))!.said;
  const proof = await say('2026-12-23T04:57:10Z');
  assert.deepEqual(await hand('one', proof), { done: null });
  assert.deepEqual(await hand('one', proof), { done: null });
  assert.deepEqual(await hand('two', proof), { refused: 'bad-call' });
  assert.deepEqual(await hand('three', await say('2026-12-23T04:51:00Z')), { refused: 'too-late' });
  assert.deepEqual(await hand('four', await say('2026-12-23T04:57:30Z', 'enter')), { refused: 'other-text' });
  await at.pass(2_000);
  assert.deepEqual(at.coordinator.got.map(({ mark, text: words }) => [mark, words]), [['W1', 'Hello.']]);
});

test('a page to click opens by a ticket, once and within a minute, in a frame that reaches nothing', async () => {
  const at = await house();
  const page = await at.browser('Hanna Wilk');
  const file = page.state.given.waits.find(({ item }: { item: string }) => item === ROW.label).shown.files.find(({ type }: { type: string }) => type === 'text/html');
  const get = (ticket: string) => at.ask(`${PAGE}/clicked/${ticket}`, { method: 'GET', headers: {}, body: new Uint8Array() });
  const ticket = async () => (await page.asks('ticket', { sha256: file.sha256 }))!.said.done.ticket;
  const first = await ticket();
  const opened = await get(first);
  assert.equal(text(opened!.bytes), `This is ${file.name}, as an agent made it.\n`);
  const { 'content-security-policy': policy, ...others } = opened!.headers;
  assert.match(policy!, /^sandbox allow-scripts; default-src 'none';/);
  assert.doesNotMatch(policy!, /allow-(?!scripts;)|connect-src|https?:|\*/, 'it opens nothing else, and names no address');
  assert.deepEqual(others, { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store', 'content-type': 'text/html; charset=utf-8' });
  assert.equal((await get(first))!.status, 404);
  const late = await ticket();
  await page.sight(false);
  await at.pass(61_000);
  assert.equal((await get(late))!.status, 404);
});
