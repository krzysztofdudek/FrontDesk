import assert from 'node:assert/strict';
import test from 'node:test';
import type { Browser } from '../../../sim/house.ts';
import { COORDINATOR, HERE, house } from '../../../sim/worlds/hanna-house.ts';
import { FORGOTTEN, readIn } from '../../../src/talk/offers.ts';
import { contentOf, type InventedComputer } from '../../../sim/things/computer.ts';
import { sumOf } from '../../../src/shared/domain/sum.ts';

const [SOON, MINUTE, HOUR] = [20_000, 60_000, 3_600_000];
const GATHERED = 2 * MINUTE;
const ROW = { id: 'thread-returns', title: 'Returns portal • Lead', group: { id: 'group-shop', name: 'Shop' }, project: 'Returns portal', lead: true, child: false, closed: false, working: null, asks: false, talked: null };
const ON = { on: 'Studio', thread: ROW.id };
type House = Awaited<ReturnType<typeof house>>;
type Entry = { kind: string; text?: string; by?: string; way?: { state: string } | null; item?: string; to?: string | null };
type Shown = { agents: null | { groups: { name: string | null; rows: { title: string; answered: string | null }[] }[]; silent: unknown[] }; agent: null | { state: string; entries: Entry[] }; alarms: unknown[] };

async function looks(page: Browser, talk?: typeof ON): Promise<Shown> { return (await page.asks('look', talk ? { talk } : {}))!.said.look; }
async function lists(studio: InventedComputer, rows = [ROW]) { assert.equal((await studio.call('threads', { list: 'open', rows }))!.ok, true); }
async function opens(at?: House) {
  const world = at ?? await house(['returns']);
  const studio = world.own.computer('Studio');
  studio.talks = { environment: 'environment-studio', list: null };
  await world.pass(SOON);
  await lists(studio);
  return { at: world, studio };
}
const says = (page: Browser, id: string, words: string, to: object = ON) => page.asks('hand-in', { do: 'say', id, words, files: [], to });
const ended = (marks: readonly string[], more: object = {}) => ({
  id: `turn-${marks.join('-')}`, state: 'ended' as const, since: '2026-12-23T04:58:00.000Z', before: null,
  said: marks.map((mark) => ({ id: `message-${mark}`, at: '2026-12-23T04:57:30.000Z', by: 'page' as const, mark, text: null })),
  last: { id: `answer-${marks.join('-')}`, at: '2026-12-23T04:58:00.000Z', text: 'The second printer is best.' }, ...more,
});
const turns = (studio: InventedComputer, all: readonly object[], thread = ROW.id) => studio.call('turns', { thread, turns: all as never, earlier: false });
/** Hanna's phone wants to be called, and its page is closed. */
async function away(at: House) {
  const phone = await at.browser('Hanna Wilk', 'phone');
  await phone.room('more');
  await phone.press('Notifications on this device');
  phone.close();
  return phone;
}
const called = (phone: Browser) => phone.calls.map(({ title, text }) => [title, text]);
const ANSWERED = [ROW.title, 'Answered you.'];

test('words to a thread go to its computer once, its answer stands in the talk and calls once, also after a restart and with no page open', async () => {
  const { at, studio } = await opens();
  const phone = await away(at);
  const page = await at.browser('Hanna Wilk', 'computer');
  assert.equal((await says(page, 'words-one', 'Print it on all three printers.'))!.said.done, null);
  await at.pass(SOON);
  assert.deepEqual(studio.lead.letters.map((one) => [one.mark, one.kind === 'words' && one.to.id]), [['W1', ROW.id]]);
  assert.deepEqual(studio.asked!.read, [{ thread: ROW.id, turns: 20, after: null }]);
  assert.equal(studio.asked!.next_ms, 1000);
  page.close();
  await at.own.start();
  await at.pass(HOUR);
  /** After the start the desk has no list, so the thread is known by what stands on its disk. */
  assert.equal((await turns(studio, [ended(['W1'])]))!.ok, true);
  await at.own.start();
  await at.pass(GATHERED);
  await turns(studio, [ended(['W1'])]);
  await at.pass(GATHERED);
  assert.deepEqual(called(phone), [ANSWERED]);
  assert.equal(at.disk.files.get('desk/talk.jsonl')!.includes('The second printer'), false, 'what an agent wrote is not on the disk');
  await at.pass(SOON);
  await lists(studio);
  await turns(studio, [ended(['W1'])]);
  const came = await looks(await at.browser('Hanna Wilk', 'computer'), ON);
  assert.deepEqual(came.agent!.entries.map(({ kind, text, way }) => [kind, text, way?.state ?? null]), [['mine', 'Print it on all three printers.', 'in'], ['answer', 'The second printer is best.', null]]);
  assert.deepEqual(came.agents!.groups.map(({ name, rows }) => [name, rows.map(({ title }) => title)]), [['Shop', [ROW.title]], [null, [COORDINATOR.title]]]);
});

test('a reply after the turn stands once, from another thread it is refused, and replies within ten minutes call once', async () => {
  const { at, studio } = await opens();
  const phone = await away(at);
  const page = await at.browser('Hanna Wilk', 'computer');
  await says(page, 'words-one', 'Print it.');
  await at.pass(SOON);
  page.close();
  const thread = { id: ROW.id, title: ROW.title };
  const reply = { mark: 'W1', words: 'It is printed.', thread };
  const id = studio.nextId();
  assert.equal((await studio.call('reply', reply, id))!.ok, true);
  assert.equal((await studio.call('reply', reply, id))!.ok, true);
  assert.equal((await studio.call('reply', { ...reply, thread: { id: 'thread-other', title: 'Carrier rates • Lead' } }))!.refused, 'not-yours');
  assert.equal((await studio.call('reply', { mark: 'W1', words: 'From nobody.' }))!.refused, 'not-yours');
  assert.equal((await at.own.computer('Attic').call('reply', reply))!.refused, 'gone');
  await at.pass(3 * MINUTE);
  await studio.call('reply', { ...reply, words: 'All three.' });
  await at.pass(GATHERED);
  assert.deepEqual(called(phone), [ANSWERED]);
  const came = await looks(await at.browser('Hanna Wilk', 'computer'), ON);
  assert.deepEqual(came.agent!.entries.filter(({ kind }) => kind === 'later').map(({ text, to }) => [text, to]), [['It is printed.', 'Print it.'], ['All three.', 'Print it.']]);
});

test('nobody is called at night, and at seven then', async () => {
  /** Six in the morning where the house stands. */
  const { at, studio } = await opens(await house(['returns'], [], { ...HERE, now: '2026-12-24T00:15:00.000Z' }));
  const phone = await away(at);
  const page = await at.browser('Hanna Wilk', 'computer');
  await says(page, 'words-one', 'Print it.');
  await at.pass(SOON);
  page.close();
  await turns(studio, [ended(['W1'], { since: at.clock.now() })]);
  await at.pass(GATHERED);
  assert.deepEqual(called(phone), []);
  await at.pass(Date.parse('2026-12-24T01:25:00.000Z') - Date.parse(at.clock.now()));
  assert.deepEqual(called(phone), [ANSWERED]);
});

test('a talk that is open calls nobody, and its dot is gone once it was opened', async () => {
  const { at, studio } = await opens();
  const phone = await away(at);
  await phone.reload();
  await lists(studio);
  await says(phone, 'words-one', 'Print it.');
  await at.pass(SOON);
  const rows = async () => (await looks(await at.browser('Hanna Wilk', 'computer'))).agents!.groups[0]!.rows;
  await turns(studio, [ended(['W1'], { since: at.clock.now() })]);
  assert.notEqual((await rows())[0]!.answered, null);
  await phone.asks('look', { talk: ON });
  await at.pass(GATHERED);
  assert.equal((await rows())[0]!.answered, null);
  assert.deepEqual(called(phone), []);
});

test('a page that is open elsewhere does not keep the answer from calling', async () => {
  const { at, studio } = await opens();
  const phone = await away(at);
  await phone.reload();
  await lists(studio);
  await says(phone, 'words-one', 'Print it.');
  await at.pass(SOON);
  await turns(studio, [ended(['W1'], { since: at.clock.now() })]);
  await at.pass(GATHERED);
  assert.deepEqual(called(phone), [ANSWERED]);
});

test('words are taken back until a computer has begun them, and are refused for a thread that nothing lists', async () => {
  const { at, studio } = await opens();
  const page = await at.browser('Hanna Wilk', 'computer');
  studio.silent = true;
  await says(page, 'words-one', 'Never mind.');
  assert.equal((await says(page, 'words-two', 'To nowhere.', { on: 'Studio', thread: 'thread-nobody' }))!.said.refused, 'gone');
  assert.equal((await says(page, 'words-three', 'To another area.', { on: 'Mill', thread: ROW.id }))!.said.refused, 'gone');
  assert.equal((await page.asks('hand-in', { do: 'take-back', id: 'words-one' }))!.said.done, null);
  studio.silent = false;
  await at.pass(SOON);
  assert.deepEqual(studio.lead.letters, []);
  await lists(studio);
  await says(page, 'words-four', 'Go on.');
  await at.pass(SOON);
  assert.equal((await page.asks('hand-in', { do: 'take-back', id: 'words-four' }))!.said.refused, 'ended');
});

test('a computer that no longer says it lets the page talk leaves nothing, and words say what became of them', async () => {
  const { at, studio } = await opens();
  const page = await at.browser('Hanna Wilk', 'computer');
  await says(page, 'words-one', 'Print it.');
  studio.noThread = true;
  await at.pass(SOON);
  await turns(studio, []);
  assert.deepEqual((await looks(page, ON)).agent!.entries.map(({ way }) => way!.state), ['gone']);
  studio.talks = null;
  await at.pass(GATHERED);
  const came = await looks(page, ON);
  assert.deepEqual([came.agents, came.agent], [null, null]);
});

test('what the coordinator said before stands once in its talk', async () => {
  const at = await house(['returns']);
  const attic = at.own.computer('Attic');
  attic.talks = { environment: 'environment-attic', list: null };
  await at.pass(SOON);
  const row = { ...ROW, id: 'thread-depots', title: COORDINATOR.title };
  await lists(attic, [row]);
  const said = [{ id: 'message-typed', by: 'typed' as const, at: '2026-12-23T04:50:00.000Z', text: 'And the week before?', files: [] }, { id: 'message-answered', by: 'answered' as const, at: '2026-12-23T04:51:00.000Z', text: 'Everything went out.', files: [] }];
  assert.equal((await attic.call('talk', { said }))!.ok, true);
  const [typed, answered] = said;
  await lists(attic, [row]);
  assert.equal((await attic.call('turns', { thread: row.id, earlier: false, turns: [{ id: 'turn-one', state: 'ended', since: answered!.at, before: null, said: [{ id: typed!.id, at: typed!.at, by: 'typed', mark: null, text: typed!.text }], last: { id: answered!.id, at: answered!.at, text: answered!.text } }] }))!.ok, true);
  const page = await at.browser('Hanna Wilk', 'computer');
  const came = await looks(page, { on: 'Attic', thread: row.id }) as unknown as { agents: { groups: { rows: { coordinator?: boolean }[] }[] }; agent: { coordinator?: boolean; entries: Entry[] } };
  assert.deepEqual([came.agents.groups[0]!.rows[0]!.coordinator, came.agent.coordinator], [true, true]);
  const entries = came.agent.entries;
  assert.deepEqual(entries.filter(({ kind }) => kind !== 'asks').map(({ kind, text }) => [kind, text]), [['mine', 'And the week before?'], ['answer', 'Everything went out.']]);
});

test('what Maya puts under words and under an answer is not shown', async () => {
  const { at, studio } = await opens();
  const page = await at.browser('Hanna Wilk', 'computer');
  const said = (id: string, text: string) => ({ id, at: '2026-12-23T04:50:00.000Z', by: 'typed', mark: null, text });
  await turns(studio, [ended([], {
    id: 'turn-maya', said: [said('message-spoken', 'How long?\n[maya] Spoken by the person.'), said('message-typed-to-her', 'And then?\n[maya] Typed to her.')],
    last: { id: 'answer-maya', at: '2026-12-23T04:58:00.000Z', text: 'Thirty days. [choices: this stays]\n[place 1: exact words]\n[choices: As a date | As days left]' },
  })]);
  const entries = (await looks(page, ON)).agent!.entries;
  assert.deepEqual(entries.map(({ by, text }) => [by ?? null, text]), [['spoken', 'How long?'], ['maya', 'And then?'], [null, 'Thirty days. [choices: this stays]']]);
});

test('nothing of another area reaches the page or a computer of this one', async () => {
  const at = await house(['returns']);
  const mill = at.own.computer('Mill');
  mill.talks = { environment: 'environment-mill', list: null };
  const { studio } = await opens(at);
  const theirs = { ...ROW, id: 'thread-orchard', title: 'Orchard • Lead', group: { id: 'group-orchard', name: 'Orchard' }, project: 'Orchard' };
  assert.equal((await mill.call('threads', { list: 'open', rows: [theirs] }))!.refused, 'gone');
  assert.equal((await mill.call('turns', { thread: theirs.id, turns: [], earlier: false }))!.refused, 'gone');
  const page = await at.browser('Hanna Wilk', 'computer');
  const all = [await looks(page, { on: 'Mill', thread: theirs.id }), await studio.call('turns', { thread: theirs.id, turns: [], earlier: false }), await studio.call('round', { counts: [], doubt: null, working: null, talks: studio.talks! })];
  assert.equal(JSON.stringify(all).includes('Orchard'), false);
});

test('the desk keeps only so much of what agents wrote, and the oldest goes first', () => {
  const read = (id: string) => ({ turns: [ended([], { id })], earlier: false, at: '2026-12-23T04:58:00.000Z' });
  const most = new TextEncoder().encode(JSON.stringify(read('turn-one').turns)).length * 2;
  const kept = ['one', 'two', 'six'].reduce((memory, name) => readIn(memory, name, read(`turn-${name}`), most), FORGOTTEN);
  assert.deepEqual([...kept.reads.keys()], ['two', 'six']);
});

test('a thread that words named and another took the place of is told, and its turns may come', async () => {
  const { at, studio } = await opens();
  const page = await at.browser('Hanna Wilk', 'computer');
  await says(page, 'words-one', 'Print it.');
  const newer = { ...ROW, id: 'thread-newer' };
  const thread = { id: newer.id, title: newer.title };
  await studio.call('letter', { mark: 'W1', became: 'begun', by: 'carrier', thread, doubt: null });
  await studio.call('letter', { mark: 'W1', became: 'ended', by: 'carrier', thread, doubt: null });
  await lists(studio, [newer]);
  const came = await looks(page, { on: 'Studio', thread: newer.id }) as unknown as { agent: { older: unknown } };
  assert.deepEqual(came.agent.older, ON);
  assert.equal((await turns(studio, [], ROW.id))!.ok, true);
  assert.equal((await looks(page, ON)).agent!.state, 'closed');
});

test('a coordinator without a row keeps one, which leads to the talk of before and counts its new answers', async () => {
  const { at } = await opens();
  const attic = at.own.computer('Attic');
  const said = [{ id: 'message-answered', by: 'answered' as const, at: '2026-12-23T04:51:00.000Z', text: 'Everything went out.', files: [] }];
  assert.equal((await attic.call('talk', { said }))!.ok, true);
  const page = await at.browser('Hanna Wilk', 'computer');
  const rows = async (talk?: typeof ON) => (await looks(page, talk)).agents!.groups.flatMap((group) => group.rows) as unknown as { title: string; answered: string | null; old?: boolean; thread: string }[];
  const old = async (talk?: typeof ON) => (await rows(talk)).filter((one) => one.old);
  assert.deepEqual((await old()).map(({ title, answered }) => [title, answered]), [[COORDINATOR.title, said[0]!.at]]);
  assert.deepEqual((await old({ on: 'Attic', thread: '' })).map(({ answered }) => answered), [null]);
});

test('of two threads with the title of the coordinator only the first in the list has its talk', async () => {
  const at = await house(['returns']);
  const attic = at.own.computer('Attic');
  attic.talks = { environment: 'environment-attic', list: null };
  await at.pass(SOON);
  await lists(attic, ['thread-new', 'thread-old'].map((id) => ({ ...ROW, id, title: COORDINATOR.title })));
  const page = await at.browser('Hanna Wilk', 'computer');
  const came = await looks(page);
  const rows = came.agents!.groups.flatMap((group) => group.rows) as unknown as { thread: string; coordinator?: boolean }[];
  assert.deepEqual(rows.filter((one) => one.coordinator).map((one) => one.thread), ['thread-new']);
});

test('words before the list of a computer has come are kept, and a later answer from a computer without talks is refused', async () => {
  const at = await house(['returns']);
  const studio = at.own.computer('Studio');
  studio.talks = { environment: 'environment-studio', list: null };
  const page = await at.browser('Hanna Wilk', 'computer');
  assert.deepEqual((await says(page, 'one', 'Print it.'))!.said, { done: null });
  await at.pass(SOON);
  studio.talks = null as never;
  await at.pass(SOON);
  assert.equal((await studio.call('reply', { id: 'reply-one', mark: 'W1', words: 'Done.', thread: { id: ROW.id, title: ROW.title } } as never))!.ok, false);
});

test('a file of an answer later does not go beside a question number, and no more of them go than one answer takes', async () => {
  const { studio } = await opens();
  const file = (bytes: number) => ({ name: 'Label.png', sha256: 'a'.repeat(64), bytes, type: 'image/png' });
  const thread = { id: ROW.id, title: ROW.title };
  assert.deepEqual([(await studio.call('reply', { mark: '7', words: 'Here.', thread, files: [file(8)] }))!.refused, (await studio.call('reply', { mark: 'W1', words: 'Here.', thread, files: [file(2e9)] }))!.refused], ['bad-call', 'bad-call']);
});

test('a reply with a file that is typed again, after the first try arrived, is answered as arrived without the file', async () => {
  const { at, studio } = await opens();
  const page = await at.browser('Hanna Wilk', 'computer');
  await says(page, 'words-one', 'Print it.');
  await at.pass(SOON);
  const file = { name: 'Label.png', sha256: sumOf(contentOf('Label.png')), bytes: contentOf('Label.png').length, type: 'image/png' };
  const [reply, id] = [{ mark: 'W1', words: 'Here.', thread: { id: ROW.id, title: ROW.title }, files: [file] }, studio.nextId()];
  await studio.bring('Label.png');
  assert.equal((await studio.call('reply', reply, id))!.ok, true);
  for (const path of [...at.disk.files.keys()]) if (path.startsWith(`files/${file.sha256}`)) at.disk.files.delete(path);
  assert.equal((await studio.call('reply', reply, id))!.ok, true);
  assert.equal((await studio.call('reply', reply))!.refused, 'no-file');
});
