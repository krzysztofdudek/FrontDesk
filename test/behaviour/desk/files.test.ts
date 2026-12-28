import assert from 'node:assert/strict';
import test from 'node:test';
import { answers, answerTo, byFinger, hand, meIn, moment } from '../../../sim/past-the-page.ts';
import { ROW } from '../../../sim/worlds/hanna-asks.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import { deskText } from '../../../src/shared/both/signed.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';

const [SECOND, HOUR, DAY, SENT] = [1000, 3_600_000, 86_400_000, 14_000];
type House = Awaited<ReturnType<typeof house>>;
const files = (at: House) => [...at.disk.files.keys()].filter((path) => path.startsWith('files/')).toSorted();
/** Nothing that was taken names it yet, so it lies apart, under a word for whoever brought it. */
const apart = /(\.0)\.[\da-f]{16}$/;
const filesOf = async (at: House, project: string, item: string) => { const came = await at.projects[project]!.computer.call('show', { item: Number(item) }); return (came!['question'] as { shown: { files: { sha256: string }[] } }).shown.files.map(({ sha256 }) => `files/${sha256}.0`); };
/** So many days go by while the desk is off, and then it is up for a while. */
async function daysLater(at: House, days: number) {
  at.clock.set(new Date(Date.parse(at.clock.now()) + days * DAY).toISOString());
  await at.own.start();
  await at.pass(HOUR + SECOND);
}
async function brings(at: House, page: Awaited<ReturnType<House['browser']>>, text: string) {
  await page.asks('bring', new TextEncoder().encode(`${JSON.stringify({ sha256: sumOf(text), part: 0 })}\n${text}`));
  return { name: 'a.txt', type: 'text/plain', bytes: text.length, sha256: sumOf(text), says: null } as never;
}

test('the files of a question and of its answer stay 90 days after the last thing that came of it, and then they are gone for good and the page is told', async () => {
  const at = await house(['label', 'mail']);
  const page = await at.browser('Hanna Wilk');
  const [label, mail] = [await filesOf(at, 'returns', ROW.label), await filesOf(at, 'rates', ROW.mail)];
  await page.go(ROW.label);
  await page.files(page.state.open.id, { name: 'mine.txt', type: 'text/plain', text: 'mine' });
  await page.answer('B');
  await page.press('send');
  await at.pass(SENT);
  await page.sight(false);
  const [own, all] = [`files/${sumOf('mine')}.0`, files(at)];
  assert.ok(label.length === 4 && all.includes(own) && [...label, ...mail].every((one) => all.includes(one)));
  const gone = async () => { await page.sight(true); await page.sight(false); return page.state.given.log.find(({ item }: { item: string }) => item === ROW.label).question.now.gone ?? []; };
  await daysLater(at, 89);
  assert.deepEqual([files(at), await gone()], [all, []]);
  await daysLater(at, 1);
  assert.deepEqual(files(at), [...new Set(mail)].toSorted(), 'a question that waits keeps its files, however old it is');
  assert.deepEqual((await gone()).map((sha256: string) => `files/${sha256}.0`), label);
  const { shown } = (await at.projects['returns']!.computer.call('show', { item: Number(ROW.label) }))!['question'] as { shown: object };
  await at.projects['returns']!.ask({ shown, asks: null, for: null } as never);
  assert.deepEqual(await gone(), [], 'whoever brings them anew brings them back for the old one too');
  assert.deepEqual(at.own.failed, []);
});

test('a file that a younger question shows too stays, and one that was asked with anew comes back', async () => {
  const at = await house(['label']);
  const asked = await at.projects['returns']!.computer.call('show', { item: Number(ROW.label) });
  await at.projects['returns']!.ends(ROW.label);
  const [first, second, third, fourth] = await filesOf(at, 'returns', ROW.label);
  await daysLater(at, 60);
  const { shown } = asked!['question'] as { shown: { files: unknown[] } };
  await at.projects['returns']!.ask({ shown: { ...shown, files: shown.files.slice(0, 1) }, asks: null, for: null } as never);
  await daysLater(at, 31);
  assert.deepEqual(files(at), [first]);
  assert.ok(second && third && fourth);
  const again = await at.projects['returns']!.ask({ shown: { ...shown, files: shown.files.slice(0, 2) }, asks: null, for: null } as never);
  assert.deepEqual([files(at), await filesOf(at, 'returns', again)], [[first, second].toSorted(), [first, second]]);
  await daysLater(at, 1);
  assert.deepEqual(files(at), [first, second].toSorted());
});

test('a consent keeps its files until somebody has acted by it', async () => {
  const at = await house(['mail']);
  const page = await at.browser('Hanna Wilk');
  const mail = await filesOf(at, 'rates', ROW.mail);
  await page.go(ROW.mail);
  page.scrollToEnd();
  await page.press('sign');
  await at.pass(SENT);
  assert.equal(at.projects['rates']!.answers.length, 1);
  await page.sight(false);
  await daysLater(at, 200);
  assert.deepEqual(files(at), mail.toSorted());
});

test('an answer that was not taken keeps its files until its person has seen why', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk');
  await page.sight(false);
  const file = await brings(at, page, 'mine');
  const text = answerTo(at, page, ROW.returns, { words: 'see the file', files: [file] });
  await at.projects['returns']!.changes(ROW.returns, (shown) => { shown.text = 'Another question?'; });
  assert.deepEqual(await answers(at, page, 'one', text), { done: null });
  await at.projects['returns']!.ends(ROW.returns);
  await daysLater(at, 200);
  assert.deepEqual(files(at), [`files/${sumOf('mine')}.0`]);
  assert.deepEqual(await hand(page, { do: 'opened', id: 'one' }), { done: null });
  await daysLater(at, 1);
  assert.deepEqual(files(at), []);
});

test('what lies beside the talk stays as long as the talk, and a file that came for nothing goes with the next clearing, but not while somebody may still be sending it', async () => {
  const at = await house(['returns']);
  const page = await at.browser('Hanna Wilk');
  const [said, lost] = [await brings(at, page, 'said'), await brings(at, page, 'lost')] as unknown as { sha256: string }[];
  const text = deskText({ what: 'say', words: 'look', files: [said as never], ...meIn(page), at: moment(at) });
  assert.deepEqual(await hand(page, { do: 'say', id: 'one', proof: { text, signed: await byFinger(at, page, text) } }), { done: null });
  await page.sight(false);
  await at.pass(HOUR + SECOND);
  assert.deepEqual(files(at).map((path) => path.replace(apart, '$1')), [said, lost].map((one) => `files/${one!.sha256}.0`).toSorted());
  at.disk.files.set('files/backup.0', 'of somebody else');
  await daysLater(at, 400);
  assert.deepEqual(files(at), [`files/${said!.sha256}.0`, 'files/backup.0'].toSorted());
});
