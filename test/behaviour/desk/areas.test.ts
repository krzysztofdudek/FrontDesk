import assert from 'node:assert/strict';
import test from 'node:test';
import { contentOf } from '../../../sim/things/computer.ts';
import { consent, decision, file } from '../../../sim/worlds/agents-ask.ts';
import { NOW, ROW, ZONE } from '../../../sim/worlds/hanna-asks.ts';
import { house, PAGE } from '../../../sim/worlds/hanna-house.ts';
import { COORDINATOR, LEAD, OTHER, twoAreas } from '../../../sim/worlds/two-areas.ts';
import { maySee, seerOf } from '../../../src/people/domain/may.ts';
import { printOf, type Call } from '../../../src/questions/offers.ts';
import { sumOf } from '../../../src/shared/domain/sum.ts';

test('each area counts in a row of its own, and the area comes from the key of the computer alone', async () => {
  const { at, studio, mill } = await twoAreas();
  const [one, other, next] = [await studio.ask(decision()), await mill.ask(decision(), { project: 'Intake' }), await studio.ask(consent())];
  assert.deepEqual([one, other, next].map((came) => [came!.item, came!.desk, came!.area, came!.project]), [[1001, 'attic', 'Home', 'Returns portal'], [90001, 'attic', 'Halden', 'Intake'], [1002, 'attic', 'Home', 'Returns portal']]);
  assert.equal((await studio.said({ do: 'ask', form: 1, id: 'a-name-of-a-call-1', area: 'Halden', project: 'Returns portal', thread: null, for: null, question: decision() }))!.refused, 'bad-call');
  await at.own.start();
  assert.deepEqual([(await studio.ask(decision()))!.item, (await mill.ask(consent()))!.item], [1003, 90002]);
});

test('no number is given out twice: a row that was written too low takes no question, in the word of a full row, and the desk says it at its start', async () => {
  const { at, studio, mill } = await twoAreas();
  assert.equal((await mill.ask(decision(), { project: 'Intake' }))!.item, 90001);
  const lines = () => at.own.disk.files.get('desk/questions.jsonl')!;
  /** A number of the other area that lies where the row of Home goes on. */
  at.own.disk.files.set('desk/questions.jsonl', lines().replaceAll('"item":"90001"', '"item":"1001"'));
  await at.own.start();
  assert.deepEqual(at.own.taken, [0]);
  const came = await studio.ask(decision());
  assert.deepEqual([came!.ok, came!.refused, JSON.stringify(came).includes('Halden')], [false, 'full', false]);
  assert.equal((await mill.ask(consent(), { project: 'Intake' }))!.item, 90001, 'all else goes on');
});

test('a computer learns nothing of another area: whatever it asks, the answer is that of something that never was', async () => {
  const { at, studio, attic, mill } = await twoAreas({ answers: ['Studio', 'Attic'], alarms: ['Studio', 'Attic', 'Mill'] });
  const [thread, beside] = [LEAD, file('Rates.xlsx')];
  const asked = await mill.ask(decision({ short: 'Rates of Alder', files: [beside] }), { project: 'Intake', thread });
  const [theirs, never] = [asked!.item!, 90077];
  const page = await at.browser('Hanna Wilk');
  await page.go(`${theirs}`);
  await page.press('30 days');
  await at.pass(20_000);
  assert.equal(mill.got.length, 1);
  const print = asked!.print!;
  assert.equal((await mill.call('alarm', { name: 'disk', from: 'Night watch', since: at.clock.now(), text: 'The disk of Alder is full.', night: false }))!.ok, true);
  /** Each call with what names something of that area, and with what a call says that has nothing to give. A new call has to be written down here too. */
  const calls = {
    ask: 'numbered in its own row', show: (item) => ({ item }), change: (item) => ({ item, print, thread, question: decision() }), withdraw: (item) => ({ item, thread, why: 'It is done.', quotes: null, crossing: null }), close: (item) => ({ item, thread: COORDINATOR, cites: item }),
    reply: (item) => ({ mark: `${item}/1`, words: 'Done.' }), use: (item) => ({ mark: `${item}/1`, agreed: null, answer: sumOf(''), what: 'The act.' }), look: (item) => ({ item, agreed: sumOf('') }), done: (item) => ({ mark: `${item}/1`, known: true }),
    release: (item) => ({ mark: `${item}/1` }), turns: (item) => ({ thread: `thread-${item}`, turns: [], earlier: false }), threads: () => ({ list: 'open', rows: [] }), letter: (item) => ({ mark: `${item}/1`, became: 'read', by: 'carrier', thread, doubt: null }), over: (item) => ({ name: item === theirs ? 'disk' : 'never' }),
    list: { questions: [] }, find: { found: [] }, status: { waits: 0 }, answers: { answers: [] }, round: { letters: [] },
    alarm: 'for its own area', say: 'to its own area', 'first-key': 'only with a right', copy: 'only with a right', copied: 'only with a right', talk: 'the talk of its own area', words: 'the talk of its own area',
  } satisfies Record<Call['do'], ((item: number) => object) | object | string>;
  const asks: Partial<Record<Call['do'], object>> = { list: { project: null, thread: null, after: null }, find: { words: 'Alder', before: null }, status: {}, answers: { since: '2026-01-01T00:00:00.000Z', after: null }, round: { counts: [], doubt: null, working: false } };
  for (const computer of [studio, attic]) for (const [name, tries] of Object.entries(calls) as [Call['do'], (typeof calls)[Call['do']]][]) {
    if (typeof tries === 'string') continue;
    if (typeof tries === 'function') {
      const said = await Promise.all([theirs, never].map((item) => computer.call(name, tries(item) as never)));
      assert.deepEqual([said[0]!.ok, said[0]], [name === 'over', said[1]], name);
    } else {
      const came = (await computer.call(name, asks[name] as never))!;
      assert.deepEqual(Object.fromEntries(Object.keys(tries).map((field) => [field, came[field]])), tries, name);
      assert.ok(!JSON.stringify(came).includes('Alder') && !JSON.stringify(came).includes('Halden'), name);
    }
  }
  assert.deepEqual([studio.got, attic.got], [[], []]);
  await page.sight(false);
  await page.sight(true);
  assert.deepEqual(page.state.given.alarms.map(({ area, over }: { area: string; over: string | null }) => [area, over]), [['Halden', null]], 'nobody else ended it');
  const { sha256 } = (await mill.call('show', { item: theirs }))!.question.shown.files[0];
  assert.deepEqual([await studio.piece(sha256), await attic.piece(sha256), await mill.piece(sha256)], [null, null, new TextDecoder().decode(contentOf('Rates.xlsx'))]);
});

test('the page hears only of the areas that are open to whoever runs it, from the next start on, also when a project has the same name in both', async () => {
  const { at, studio, mill } = await twoAreas();
  const words = { home: 'How long is the form open?', halden: 'Which rates of Alder hold?' };
  const [own, theirs] = [await studio.ask(decision({ short: words.home, text: words.home })), await mill.ask(decision({ short: words.halden, text: words.halden, files: [file('Rates.xlsx')] }))].map((came) => `${came!.item}`) as [string, string];
  const { sha256 } = (await mill.call('show', { item: Number(theirs) }))!.question.shown.files[0];
  const page = await at.browser('Hanna Wilk');
  const seen = () => page.state.given.waits.map(({ item, area }: { item: string; area: string }) => [item, area]);
  assert.deepEqual(seen(), [[own, 'Home'], [theirs, 'Halden']]);
  const { now: _, ...asked } = structuredClone(page.state.given.waits.find((one: { item: string }) => one.item === theirs));
  at.own.settled = [{ name: 'Hanna Wilk', runsThePage: true, projects: [], areas: ['Home'] }];
  await at.own.start();
  const before = at.own.heard.length;
  await page.reload();
  assert.deepEqual(seen(), [[own, 'Home']]);
  assert.deepEqual(page.state.given.areas, []);
  /** Whatever it asks for by its name is as if it never was. */
  const hands = async (number: string) => {
    const question = { ...asked, item: number, print: printOf({ ...asked, item: number }) };
    return [await page.asks('hand-in', { do: 'answer', id: `${theirs} as ${number}`, about: null, instead: null, question, pick: 1, words: null, files: [] }), await page.asks('hand-in', { do: 'put-off', item: number, until: 'computer' }), await page.asks('hand-in', { do: 'bring-back', item: number })];
  };
  assert.deepEqual(await hands(theirs), await hands('90077'));
  assert.deepEqual(await page.asks('piece', { sha256, from: 0, bytes: 10 }), await page.asks('piece', { sha256: '0'.repeat(64), from: 0, bytes: 10 }));
  const heard = at.own.heard.slice(before).map(({ reply }) => new TextDecoder().decode(reply.bytes)).join('\n');
  for (const not of [words.halden, 'Halden']) assert.ok(!heard.includes(not), not);
  await at.pass(20_000);
  assert.deepEqual([studio.got, mill.got], [[], []]);
});

test('whoever runs the page without an area sees nothing of that one either', () => {
  const [all, one] = [['Home', 'Halden'], ['Home']].map((areas) => seerOf({ name: 'Hanna Wilk', runsThePage: true, projects: [], areas }));
  assert.deepEqual([all, one].map((who) => ['Home', 'Halden', 'Depots'].map((area) => maySee(who!, { area, project: 'Intake' }))), [[true, true, false], [true, false, false]]);
});

test('an answer to a question of another area goes to its computer alone, and the coordinator hears nothing of it', async () => {
  const at = await house(['returns', 'halden']);
  const page = await at.browser('Hanna Wilk');
  await page.go(ROW.halden);
  await page.press('The one from May');
  await at.pass(12_000);
  const [answer] = at.projects['halden']!.answers;
  assert.deepEqual([answer!.proof.text['item'], answer!.proof.text['area'], answer!.proof.text['pick'], answer!.person], [ROW.halden, 'Halden', 1, 'Hanna Wilk']);
  assert.deepEqual([at.own.computer('Mill').got.length, at.own.computer('Attic').got.length, at.own.computer('Studio').got.length, at.coordinator.got.length], [1, 0, 0, 0]);
});

test('only the thread that asked rewords a question or takes it back, or one with its title on the same computer, and the coordinator may close it', async () => {
  const { studio, attic } = await twoAreas();
  const { item, print } = (await studio.ask(decision(), { thread: LEAD }))! as { item: number; print: string };
  const change = (thread: typeof LEAD | null, computer = studio) => computer.call('change', { item, print, thread, question: decision({ short: 'Other words' }) });
  const back = (thread: typeof LEAD | null, computer = studio) => computer.call('withdraw', { item, thread, why: 'It is settled.', quotes: null, crossing: null });
  for (const does of [change, back]) for (const [thread, computer] of [[OTHER, studio], [null, studio], [LEAD, attic], [COORDINATOR, studio]] as const) assert.equal((await does(thread, computer))!.refused, 'not-yours');
  assert.equal((await change(COORDINATOR, attic))!.refused, 'not-yours');
  assert.ok((await change({ ...LEAD, id: 'the-one-after-it' }))!.ok);
  assert.ok((await back(COORDINATOR, attic))!.ok);
});

test('letters go to the computer that asked and to no other one of its area, however long that one sleeps', async () => {
  const { at, studio, attic } = await twoAreas();
  const [answered, closed] = [(await studio.ask(decision(), { thread: LEAD }))!.item!, (await studio.ask(consent(), { thread: LEAD }))!.item!];
  studio.silent = true;
  const page = await at.browser('Hanna Wilk');
  await page.go(`${answered}`);
  await page.press('30 days');
  assert.ok((await attic.call('withdraw', { item: closed, thread: COORDINATOR, why: 'It was settled in the talk.', quotes: null, crossing: null }))!.ok);
  await at.pass(3 * 60_000);
  const lettersFor = async (on: typeof studio) => ((await on.call('round', { counts: [], doubt: null, working: null }))!['letters'] as { mark: string }[]).map(({ mark }) => mark).toSorted();
  assert.deepEqual([attic.got, await lettersFor(attic), await lettersFor(studio)], [[], [], [`${answered}/1`, `C${closed}`]]);
});
