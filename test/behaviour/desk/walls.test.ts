import assert from 'node:assert/strict';
import test from 'node:test';
import type { Browser } from '../../../sim/house.ts';
import { answerTo, unsigned, hand, meIn, moment, waiting } from '../../../sim/past-the-page.ts';
import { contentOf } from '../../../sim/things/computer.ts';
import { consent, decision, file } from '../../../sim/worlds/agents-ask.ts';
import { NOW } from '../../../sim/worlds/hanna-asks.ts';
import { LEAD, twoAreas } from '../../../sim/worlds/two-areas.ts';
import { deskText } from '../../../sim/things/old-texts.ts';
import { sumOf } from '../../../src/shared/domain/sum.ts';

type Areas = Awaited<ReturnType<typeof twoAreas>>;
type Computer = Areas['studio'];
const [SECOND, HOUR, DAY, SHORT] = [1000, 3_600_000, 86_400_000, 1_000_000_000];
const NEVER = 'Never seen.txt';
const named = (name: string) => ({ sha256: sumOf(contentOf(name)), bytes: contentOf(name).length });
const beside = (name: string) => ({ name: 'a.txt', type: 'text/plain', says: null, ...named(name) }) as never;
const textOf = (name: string) => new TextDecoder().decode(contentOf(name));
/** A piece under the sum of this file, whatever is in it. */
const pieceOf = (name: string, content: string, form: object = {}) => new TextEncoder().encode(`${JSON.stringify({ ...form, sha256: named(name).sha256, part: 0 })}\n${content}`);
/** What was said, without the sum that whoever asked has named. */
const without = (said: unknown, name: string) => JSON.parse(JSON.stringify(said).replaceAll(named(name).sha256, 'the sum'));
const brings = async (page: Browser, name: string) => { await page.asks('bring', pieceOf(name, textOf(name))); };
const answered = async (at: Areas['at'], page: Browser, item: string, area: string, name: string, id: string) => {
  const text = answerTo(at, page, item, { area, files: [beside(name)] });
  return hand(page, { do: 'answer', id, about: null, instead: null, question: waiting(page, item), proof: { text, signed: unsigned() } });
};

/** Each area has a file beside a question, one beside an answer and one that a computer has brought and nobody has named yet, and one lies beside the talk of Home. */
async function filled() {
  const { at, studio, attic, mill } = await twoAreas();
  const hanna = await at.browser('Hanna Wilk');
  const items: Record<string, { item: number; print: string }> = {};
  for (const [computer, area] of [[studio, 'Home'], [mill, 'Halden']] as const) {
    const first = (await computer.ask(decision({ short: `The first one of ${area}`, files: [file(`Asked in ${area}.txt`)] }), { thread: LEAD }))!;
    items[area] = (await computer.ask(decision({ short: `The second one of ${area}` }), { thread: LEAD }))! as never;
    await computer.bring(`Brought in ${area}.txt`);
    await hanna.sight(false);
    await hanna.sight(true);
    await brings(hanna, `Answered in ${area}.txt`);
    assert.deepEqual(await answered(at, hanna, `${first.item}`, area, `Answered in ${area}.txt`, area), { done: null });
  }
  await brings(hanna, 'Said in Home.txt');
  const text = deskText({ what: 'say', words: 'look', files: [beside('Said in Home.txt')], ...meIn(hanna), at: moment(at) });
  assert.deepEqual(await hand(hanna, { do: 'say', id: 'words', proof: { text, signed: unsigned() } }), { done: null });
  await hanna.sight(false);
  await at.pass(20 * SECOND);
  return { at, studio, attic, mill, hanna, items: items as { Home: { item: number; print: string }; Halden: { item: number; print: string } } };
}
/** Everything that the disk does for this work with a file of this name, for the time that takes tells as much as a word. */
async function onDisk<Came>(at: Areas['at'], name: string, work: () => Promise<Came>): Promise<[Came, string[]]> {
  const [{ files }, did] = [at.own.disk, [] as string[]];
  const { get, set, delete: drop } = files;
  const notes = (what: string, path: string) => { if (path.includes(named(name).sha256)) did.push(`${what} ${path.replaceAll(named(name).sha256, 'the sum')}`); };
  files.get = (path) => { notes('read', path); return get.call(files, path); };
  files.set = (path, text) => { notes('write', path); return set.call(files, path, text); };
  files.delete = (path) => { notes('drop', path); return drop.call(files, path); };
  try { return [await work(), did]; } finally { Object.assign(files, { get, set, delete: drop }); }
}
const OF = { Home: ['Asked in Home.txt', 'Answered in Home.txt', 'Brought in Home.txt', 'Said in Home.txt'], Halden: ['Asked in Halden.txt', 'Answered in Halden.txt', 'Brought in Halden.txt'] };

test('a computer cannot tell a file of the other area from one that never was, at whichever door it names the sum, and gets it only when it has it itself', async () => {
  const { at, studio, attic, mill, items } = await filled();
  /** Everything that a computer hears of a file of which it knows the sum and the size, and nothing else. */
  const hears = async (computer: Computer, name: string, { item, print }: { item: number; print: string }) => {
    const asked = decision({ short: 'Is it here?', files: [{ ...file('a.txt'), ...named(name) }] });
    const asks = async () => [await computer.said({ do: 'ask', form: 1, id: computer.nextId(), project: 'Returns portal', thread: LEAD, for: null, question: asked, put_off: null }), await computer.call('change', { item, print, thread: LEAD, question: asked }), await computer.piece(named(name).sha256)];
    const [before, came] = [await asks(), await computer.said(pieceOf(name, 'x'.repeat(named(name).bytes), { form: 1 }), 'computer/bring')];
    return without([before, came, await asks()], name);
  };
  for (const free of [at.own.disk.free, SHORT]) {
    at.own.disk.free = free;
    await at.pass(20 * SECOND);
    for (const [computer, own, other] of [[studio, 'Home', 'Halden'], [mill, 'Halden', 'Home']] as const) {
      const tries = (name: string) => onDisk(at, name, () => hears(computer, name, items[own]));
      const [never, did] = await tries(NEVER);
      assert.equal(did.some((one) => one.startsWith('write')), free !== SHORT);
      assert.deepEqual([never[0][0].refused, never[0][0].files, never[0][1].refused, never[0][2], never[1].refused ?? null], ['no-file', ['the sum'], 'no-file', null, free === SHORT ? 'no-room' : null]);
      for (const name of OF[other]) assert.deepEqual(await tries(name), [never, did], `${computer.name}, ${name}`);
    }
  }
  at.own.disk.free = 100_000_000_000;
  await at.pass(20 * SECOND);
  /** What the others tried has spoilt nothing. */
  for (const [computer, name] of [[studio, 'Asked in Home.txt'], [attic, 'Answered in Home.txt'], [attic, 'Said in Home.txt'], [mill, 'Asked in Halden.txt'], [mill, 'Answered in Halden.txt']] as const) assert.equal(await computer.piece(named(name).sha256), textOf(name), name);
  /** Whoever has the file brings it as if it were new, and then it lies beside both. */
  for (const [computer, names] of [[studio, OF.Halden], [mill, OF.Home]] as const) for (const name of names) {
    const asks = (one: string) => onDisk(at, one, () => computer.ask(decision({ short: `With ${one}`, files: [file(one)] }), { thread: LEAD }));
    const [[came, did], [, never]] = [await asks(name), await asks(`Not ${name}`)];
    assert.ok(came!.ok, name);
    assert.ok(did.length > 0);
    assert.deepEqual(did, never);
    assert.equal(await computer.piece(named(name).sha256), textOf(name));
  }
});

test('a file whose time is over does not come back when somebody of the other area names its sum, and nothing false lies in its place', async () => {
  const { at, studio, mill, hanna } = await filled();
  const [name, { sha256, bytes }] = ['Asked in Home.txt', named('Asked in Home.txt')];
  at.clock.set(new Date(Date.parse(at.clock.now()) + 91 * DAY).toISOString());
  await at.own.start();
  await at.pass(HOUR + SECOND);
  const gone = async () => { await hanna.sight(true); await hanna.sight(false); return hanna.state.given.log.flatMap(({ question }: { question?: { now?: { gone?: string[] } } }) => question?.now?.gone ?? []).includes(sha256); };
  assert.deepEqual([await gone(), await studio.piece(sha256)], [true, null]);
  const names = () => mill.said({ do: 'ask', form: 1, id: mill.nextId(), project: 'Returns portal', thread: LEAD, for: null, question: decision({ files: [{ ...file('a.txt'), sha256, bytes }] }), put_off: null });
  assert.equal((await names())!.refused, 'no-file');
  await mill.said(pieceOf(name, 'x'.repeat(bytes), { form: 1 }), 'computer/bring');
  assert.equal((await names())!.refused, 'no-file');
  assert.equal(await gone(), true);
  await mill.bring(name);
  assert.ok((await names())!.ok);
  assert.deepEqual([await gone(), await studio.piece(sha256)], [false, textOf(name)]);
});

test('whoever asks somebody of the other area by name hears what they hear of a name that nobody has', async () => {
  const { studio, mill } = await twoAreas();
  for (const [computer, own, other] of [[studio, 'Omar Lind', 'Lena Falk'], [mill, 'Lena Falk', 'Omar Lind']] as const) {
    const asks = (name: string) => computer.ask(decision(), { for: name });
    assert.deepEqual([await asks(other), await asks('Nils Berg')], [await asks('Nobody Here'), await asks('Nobody Here')]);
    assert.equal((await asks('Nobody Here'))!.refused, 'bad-call');
    assert.ok((await asks(own))!.ok);
  }
});

test('whoever runs the page and has one area alone is not named in the other, and nothing of its computers reaches the page', async () => {
  const { at, studio, mill } = await twoAreas(undefined, NOW, ['Home']);
  const hanna = await at.browser('Hanna Wilk');
  const came = await mill.ask(consent());
  assert.deepEqual([came!.refused, came!.at], ['bad-call', 'for']);
  assert.ok((await studio.ask(consent()))!.ok);
  mill.counts.clear();
  await at.pass(90 * SECOND);
  await hanna.sight(false);
  await hanna.sight(true);
  assert.ok(!JSON.stringify(hanna.state.given).includes('Mill'));
});
