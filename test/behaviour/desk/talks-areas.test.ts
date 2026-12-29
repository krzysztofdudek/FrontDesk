import assert from 'node:assert/strict';
import test from 'node:test';
import type { Browser } from '../../../sim/house.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import type { InventedComputer } from '../../../sim/things/computer.ts';
import { sumOf } from '../../../src/shared/domain/sum.ts';
import * as last from '../../saved/programs/0.1.18.mjs';

const [SOON, MINUTE, HOUR] = [20_000, 60_000, 3_600_000];
const HOME = { id: 'thread-returns', title: 'Returns portal • Lead', group: { id: 'group-shop', name: 'Shop' }, project: 'Returns portal', lead: true, child: false, closed: false, working: null, asks: false, talked: null };
const HALDEN = { ...HOME, id: 'thread-orchard', title: 'Orchard • Lead', group: { id: 'group-orchard', name: 'Orchard' }, project: 'Orchard' };
const [ON_HOME, ON_HALDEN] = [{ on: 'Studio', thread: HOME.id }, { on: 'Mill', thread: HALDEN.id }];
const PHRASE = { home: 'Print the returns label.', halden: 'Count the apple trees.', answer: 'There are forty apple trees.', };

type Row = { title: string; area?: string };
type Shown = { agents: null | { groups: { rows: Row[] }[] }; agent: null | { area?: string; entries: { kind: string; text?: string }[] } };
const looks = async (page: Browser, what: object = {}): Promise<Shown> => (await page.asks('look', what))!.said.look;
const says = (page: Browser, id: string, words: string, to: object) => page.asks('hand-in', { do: 'say', id, words, files: [], to });
const rowsOf = (came: Shown) => came.agents!.groups.flatMap(({ rows }) => rows.map(({ title, area }) => [area ?? null, title]));

async function both() {
  const at = await house(['returns']);
  const [studio, mill] = [at.own.computer('Studio'), at.own.computer('Mill')];
  studio.talks = { environment: 'environment-studio', list: null };
  mill.talks = { environment: 'environment-mill', list: null };
  await at.pass(SOON);
  for (const [computer, row] of [[studio, HOME], [mill, HALDEN]] as const) assert.equal((await computer.call('threads', { list: 'open', rows: [row] }))!.ok, true);
  return { at, studio, mill };
}
/** Every reply that the computer got, as one text. */
function hears(computer: InventedComputer) {
  const all: string[] = [];
  const call = computer.call.bind(computer);
  computer.call = (async (...asks: Parameters<typeof call>) => { const came = await call(...asks); all.push(JSON.stringify(came)); return came; }) as typeof call;
  return () => all.join('\n');
}
const ended = (mark: string, text: string) => ({
  id: `turn-${mark}`, state: 'ended' as const, since: '2026-12-23T04:58:00.000Z', before: null,
  said: [{ id: `message-${mark}`, at: '2026-12-23T04:57:30.000Z', by: 'page' as const, mark, text: null }], last: { id: `answer-${mark}`, at: '2026-12-23T04:58:00.000Z', text },
});

test('a thread of another area stands on the page under its area, and only once its computer lets the page talk', async () => {
  const at = await house(['returns']);
  const studio = at.own.computer('Studio');
  studio.talks = { environment: 'environment-studio', list: null };
  await at.pass(SOON);
  await studio.call('threads', { list: 'open', rows: [HOME] });
  const page = await at.browser('Hanna Wilk', 'computer');
  assert.deepEqual(rowsOf(await looks(page)).filter(([area]) => area !== null), []);
  const its = await both();
  assert.deepEqual(rowsOf(await looks(await its.at.browser('Hanna Wilk', 'computer'))).filter(([area]) => area !== null), [['Halden', HALDEN.title]]);
});

test('words go to the computer of their area alone, each area counts its own marks, and no call of the other finds them', async () => {
  const { at, studio, mill } = await both();
  const [atStudio, atMill] = [hears(studio), hears(mill)];
  const page = await at.browser('Hanna Wilk', 'computer');
  assert.equal((await says(page, 'one', PHRASE.halden, ON_HALDEN))!.said.done, null);
  await says(page, 'two', PHRASE.home, ON_HOME);
  await says(page, 'three', 'And the pear trees too.', ON_HALDEN);
  await at.pass(SOON);
  assert.deepEqual(mill.lead.letters.map(({ mark }) => mark), ['W1', 'W2']);
  assert.deepEqual(studio.lead.letters.map(({ mark }) => mark), ['W1']);
  /** Halden has a second mark and Home has none, which Home cannot tell from a mark that was never given. */
  const asksFor = async (mark: string) => [
    await studio.call('words', { mark }),
    await studio.call('release', { mark }),
    await studio.call('letter', { mark, became: 'begun', by: 'carrier', thread: null, doubt: null }),
    await studio.call('reply', { mark, words: 'Mine.', thread: { id: HOME.id, title: HOME.title } }),
  ].map((came) => came!.refused);
  const never = await asksFor('W9');
  assert.equal(never.every(Boolean), true);
  assert.deepEqual(await asksFor('W2'), never);
  assert.equal((await studio.call('turns', { thread: HALDEN.id, turns: [], earlier: false }))!.refused, 'gone');
  await mill.call('turns', { thread: HALDEN.id, turns: [ended('W1', PHRASE.answer)], earlier: false });
  assert.equal((await mill.call('reply', { mark: 'W1', words: 'Later: forty-one.', thread: { id: HALDEN.id, title: HALDEN.title } }))!.ok, true);
  await studio.round(at.clock.now());
  await studio.call('answers', { since: '2026-01-01T00:00:00.000Z', after: null });
  const came = await looks(page, { talk: ON_HALDEN });
  assert.equal(came.agent!.area, 'Halden');
  assert.deepEqual(came.agent!.entries.map(({ kind }) => kind).filter((kind) => kind !== 'mine').sort(), ['answer', 'later']);
  assert.deepEqual((await looks(page, { talk: ON_HOME })).agent!.entries.map(({ text }) => text), [PHRASE.home]);
  for (const word of ['Orchard', 'orchard', 'apple', 'pear trees', 'forty', 'Halden', 'environment-mill']) assert.equal(atStudio().includes(word), false, word);
  for (const word of ['Returns portal', 'returns label', 'Shop', 'environment-studio', HOME.id]) assert.equal(atMill().includes(word), false, word);
});

test('the call for an answer of another area says its area alone', async () => {
  const { at, mill } = await both();
  const phone = await at.browser('Hanna Wilk', 'phone');
  await phone.room('more');
  await phone.press('Notifications on this device');
  phone.close();
  const page = await at.browser('Hanna Wilk', 'computer');
  await says(page, 'one', PHRASE.halden, ON_HALDEN);
  await at.pass(SOON);
  page.close();
  await mill.call('turns', { thread: HALDEN.id, turns: [ended('W1', PHRASE.answer)], earlier: false });
  await at.pass(2 * MINUTE);
  assert.deepEqual(phone.calls.map(({ title, text }) => [title, text]), [['Halden', 'An agent answered you.']]);
  for (const isOpen of [false, true]) {
    const its = await at.browser('Hanna Wilk', 'phone');
    if (!isOpen) its.close();
    await its.touchCall(phone.calls[0]!.item!, isOpen);
    await at.pass(SOON);
    assert.equal(its.state.agent && `${its.state.agent.on} ${its.state.agent.thread}`, `Mill ${HALDEN.id}`, its.lines().join('\n'));
    assert.ok(its.says(PHRASE.answer), its.lines().join('\n'));
    its.close();
  }
});

test('the desk of 0.1.18 reads what this one wrote of another area, and numbers its own words as before', async () => {
  const { at, studio, mill } = await both();
  const page = await at.browser('Hanna Wilk', 'computer');
  const sent = 'May, sorted by depot';
  await page.asks('bring', new TextEncoder().encode(`${JSON.stringify({ sha256: sumOf(sent), part: 0 })}\n${sent}`));
  await page.asks('hand-in', { do: 'say', id: 'one', words: PHRASE.halden, files: [{ name: 'may.txt', type: 'text/plain', bytes: sent.length, sha256: sumOf(sent), says: null }], to: ON_HALDEN });
  const kept = () => at.disk.files.has(`files/${sumOf(sent)}.0`);
  assert.equal(kept(), true);
  await says(page, 'two', PHRASE.home, ON_HOME);
  await at.pass(SOON);
  await mill.call('turns', { thread: HALDEN.id, turns: [ended('W1', PHRASE.answer)], earlier: false });
  await mill.call('reply', { mark: 'W1', words: 'Later: forty-one.', thread: { id: HALDEN.id, title: HALDEN.title } });
  at.own.runs(last.desk as never, false);
  await at.own.start();
  await at.pass(HOUR);
  assert.deepEqual([at.own.failed, at.noTalk], [[], []]);
  assert.equal((await studio.call('words', { mark: 'W1' }))!.proof.text.words, PHRASE.home);
  /** It reads nothing of those words, so nothing names their file for it. */
  assert.equal(kept(), false);
  at.own.runs();
  await at.own.start();
  await at.pass(SOON);
  assert.equal((await studio.call('words', { mark: 'W1' }))!.proof.text.words, PHRASE.home);
  assert.equal((await mill.call('words', { mark: 'W1' }))!.proof.text.words, PHRASE.halden);
});
