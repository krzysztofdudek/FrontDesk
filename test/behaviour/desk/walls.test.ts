import assert from 'node:assert/strict';
import test from 'node:test';
import type { Browser } from '../../../sim/house.ts';
import { answerTo, byFinger, hand, meIn, moment, waiting } from '../../../sim/past-the-page.ts';
import { contentOf } from '../../../sim/things/computer.ts';
import { consent, decision, file } from '../../../sim/worlds/agents-ask.ts';
import { NOW } from '../../../sim/worlds/hanna-asks.ts';
import { LEAD, twoAreas } from '../../../sim/worlds/two-areas.ts';
import { deskText } from '../../../src/shared/both/signed.js';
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
  return hand(page, { do: 'answer', id, about: null, instead: null, question: waiting(page, item), proof: { text, signed: await byFinger(at, page, text) } });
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
  assert.deepEqual(await hand(hanna, { do: 'say', id: 'words', proof: { text, signed: await byFinger(at, hanna, text) } }), { done: null });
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

test('a person cannot tell a file that is not theirs to see from one that never was, at whichever door they name the sum', async () => {
  const { at, hanna, items } = await filled();
  const [omar, lena] = [await at.browser('Omar Lind'), await at.browser('Lena Falk')];
  let tried = 0;
  const hears = async (page: Browser, name: string, area: 'Home' | 'Halden') => {
    const { sha256 } = named(name);
    const asks = async () => [await answered(at, page, `${items[area].item}`, area, name, `try ${tried += 1}`), (await page.asks('piece', { sha256, from: 0, bytes: 10 })), await page.asks('ticket', { sha256 })];
    const [before, came] = [await asks(), await page.asks('bring', pieceOf(name, 'x'.repeat(named(name).bytes)))];
    return without([before, came, await asks()], name);
  };
  for (const free of [at.own.disk.free, SHORT]) {
    at.own.disk.free = free;
    await at.pass(20 * SECOND);
    for (const [page, own, others] of [[omar, 'Home', [...OF.Halden, 'Answered in Home.txt', 'Said in Home.txt']], [lena, 'Halden', [...OF.Home, 'Answered in Halden.txt']]] as const) {
      const tries = (name: string) => onDisk(at, name, () => hears(page, name, own));
      const [never, did] = await tries(NEVER);
      assert.deepEqual([never[0][0], never[0][2].said, never[1].said], [{ refused: 'no-file' }, { refused: 'gone' }, free === SHORT ? { refused: 'no-room' } : { done: null }]);
      for (const name of others) assert.deepEqual(await tries(name), [never, did], name);
    }
  }
  /** What a person has sent once is theirs, also while the disk takes no more. */
  assert.deepEqual((await hanna.asks('bring', pieceOf('Said in Home.txt', textOf('Said in Home.txt'))))!.said, { done: null });
  at.own.disk.free = 100_000_000_000;
  await at.pass(20 * SECOND);
  await brings(omar, 'Asked in Halden.txt');
  assert.deepEqual(await answered(at, omar, `${items.Home.item}`, 'Home', 'Asked in Halden.txt', 'the last one'), { done: null });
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

/** The names that a computer hears when it comes for its letters. */
const hearsOf = async (computer: Computer, counts: readonly { key: string; why: string | null }[] = []) => ((await computer.call('round', { counts, doubt: null, working: null }))!['keys'] as { person: string }[]).map(({ person }) => person).toSorted();

test('a computer hears the names and the keys of the people of its own area alone, and of another one only where the settings let it carry out what they agree to', async () => {
  const { at, studio, attic, mill } = await twoAreas();
  for (const name of ['Hanna Wilk', 'Omar Lind', 'Lena Falk', 'Nils Berg']) await at.browser(name);
  assert.deepEqual([await hearsOf(studio), await hearsOf(attic), await hearsOf(mill)], [['Hanna Wilk', 'Omar Lind'], ['Hanna Wilk', 'Omar Lind'], ['Hanna Wilk', 'Lena Falk']]);
  const across = await twoAreas(undefined, NOW, ['Home', 'Halden'], [{ computer: 'Mill', area: 'Home' }]);
  assert.deepEqual([await hearsOf(across.studio), await hearsOf(across.mill)], [['Hanna Wilk', 'Omar Lind'], ['Hanna Wilk', 'Lena Falk', 'Omar Lind']]);
});

test('a computer where a key of somebody counts who has left its area goes on hearing of their keys, or it would never hear that one of them ended', async () => {
  const { at, mill } = await twoAreas();
  const { key } = meIn(await at.browser('Omar Lind'));
  assert.deepEqual(await hearsOf(mill, [{ key, why: null }]), ['Hanna Wilk', 'Lena Falk', 'Omar Lind']);
  assert.deepEqual(await hearsOf(mill, [{ key, why: 'unknown-key' }]), ['Hanna Wilk', 'Lena Falk']);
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

test('whoever runs the page and has one area alone is not named in the other, and hears nothing of its computers', async () => {
  const { at, studio, mill } = await twoAreas(undefined, NOW, ['Home']);
  const hanna = await at.browser('Hanna Wilk');
  assert.deepEqual(await hearsOf(mill), ['Lena Falk']);
  const came = await mill.ask(consent());
  assert.deepEqual([came!.refused, came!.at], ['bad-call', 'for']);
  assert.ok((await studio.ask(consent()))!.ok);
  mill.counts.clear();
  await at.pass(90 * SECOND);
  await hanna.sight(false);
  await hanna.sight(true);
  assert.equal(hanna.state.given.unknownKey, null);
  assert.ok(!JSON.stringify(hanna.state.given).includes('Mill'));
});
