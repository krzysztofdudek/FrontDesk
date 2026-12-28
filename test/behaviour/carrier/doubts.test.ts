import assert from 'node:assert/strict';
import test from 'node:test';
import { writeAsked, writeKey } from '../../../src/asking/offers.ts';
import { agreesTo, answerText } from '../../../src/shared/both/signed.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';
import { byFinger, hand, meIn, moment, waiting } from '../../../sim/past-the-page.ts';
import { answers, GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { signer } from '../../../sim/things/signer.ts';
import { consent, decision } from '../../../sim/worlds/agents-ask.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import { COORDINATOR, twoAreas } from '../../../sim/worlds/two-areas.ts';

const [MINUTE, HOUR] = [60_000, 3_600_000];
const [KEYS, DOUBTS, ASKED, LIST, COMPUTER] = ['keys.jsonl', 'doubts.json', 'asked.jsonl', 'not-theirs.jsonl', 'computer.json'].map((name) => `~/.config/front-desk/${name}`) as [string, string, string, string, string];
const BROUGHT = '~/.config/front-desk/brought.jsonl';
const NOTHING = 'Studio takes every answer that came here for theirs, and the page is the one that it knows.';
const hour = (moment: string) => `${moment.slice(0, 16).replace('T', ' ')} UTC`;
/** No word of what was asked or answered. */
const WORDS = /30 days|14 days|Sundays|customer|carriers|Returns/;

/** An agent has asked this. */
async function asked(question = decision(), more: Parameters<typeof studioIn>[1] = {}) {
  const at = await house([]);
  const its = await studioIn(at, more);
  const page = await at.browser('Hanna Wilk');
  const item = await its.asks(question);
  const doubts = async (...words: string[]) => { const { code, says } = await its.types('doubts', ...words); return [code, says] as const; };
  const { made: { id, public: whole } } = at.own.keys[0]!;
  /** Hanna's key ends here, while her tablet still counts. */
  async function endsHerKey() {
    const tablet = await signer('Hanna Wilk', { site: at.own.site, page: at.own.page }, 'tablet');
    const now = at.clock.now();
    const lines = [writeKey({ kind: 'compared', at: now, person: 'Hanna Wilk', entry: tablet.entry }), writeKey({ kind: 'ended', at: now, key: id, ended: { words: 'I lost it.', at: now, on: 'Studio' } })];
    its.studio.disk.files.set(KEYS, `${its.studio.disk.files.get(KEYS)}${lines.join('\n')}\n`);
  }
  const looked = (checked: string | null, ...differed: { since: string; until: string | null; silent?: boolean }[]) => { its.studio.disk.files.set(DOUBTS, JSON.stringify({ form: 1, pages: [{ page: at.own.page, checked, differed: differed.map((times) => ({ print: `1:${'0'.repeat(64)}`, ...times })) }] })); };
  return { ...its, page, item, doubts, endsHerKey, looked, key: whole, now: at.clock.now };
}
type Its = Awaited<ReturnType<typeof asked>>;

test('a computer that takes every answer says so in one sentence and ends with 0, and asks no desk', async () => {
  const { at, studio, page, item, doubts } = await asked();
  assert.deepEqual(await doubts(), [0, NOTHING]);
  await answers(at, page, item, '30 days', 'Not on Sundays.');
  await at.pass(GONE_OUT);
  studio.desk.silent = true;
  assert.deepEqual(await doubts(), [0, NOTHING]);
  assert.equal(studio.disk.files.has(LIST), false, 'nothing is written where nothing is in doubt');
});

test('an answer under a key that has ended here is told until somebody says what it was, and counts as little after that', async () => {
  const { at, studio, page, item, thread, doubts, endsHerKey, types } = await asked();
  await endsHerKey();
  await answers(at, page, item, '30 days', 'Not on Sundays.');
  await at.pass(GONE_OUT);
  const [code, says] = await doubts();
  assert.deepEqual([code, says.split('\n').length, WORDS.test(says)], [1, 1, false], says);
  assert.match(says, new RegExp(`^On Studio, since 20\\d\\d-\\d\\d-\\d\\d \\d\\d:\\d\\d UTC, answer ${item}/1 is not taken for theirs: the key that signed it does not count on this computer: it has ended, .* Ask them whether they gave it\\. Then: front-desk doubts --settled ${item}/1 --why "\\.\\.\\."$`));
  assert.ok(!WORDS.test(studio.disk.files.get(LIST)!));
  await page.sight(false);
  await at.pass(HOUR / 2);
  await types('show', item);
  assert.deepEqual(await doubts(), [1, says], 'since when it is so does not move, and nothing stands there twice');

  for (const words of [['--settled', `${item}/1`], ['--why', 'They ended it.'], ['--settled', `${item}/1`, '--why', ' '], ['--settled', 'that one', '--why', 'They ended it.'], ['--settled', `${item}/1`, '--why', 'x'.repeat(501)]]) assert.equal((await doubts(...words))[0], 2, words.join(' '));
  assert.deepEqual(await doubts('--settled', `${item}/2`, '--why', 'They ended it.'), [1, `${item}/2 is not on the list: front-desk doubts`]);
  assert.deepEqual(await doubts(), [1, says]);
  assert.deepEqual(await doubts('--settled', `${item}/1`, '--why', 'They ended it on Monday.'), [0, `${item}/1 is off the list. It counts as little as before.`]);
  assert.deepEqual(await doubts(), [0, NOTHING]);
  await studio.carries();
  await at.pass(5 * MINUTE);
  const shown = await types('show', item);
  assert.deepEqual([shown.code, /This is NOT to be taken for the word of a person/.test(shown.says), await doubts(), thread.got.length], [1, true, [0, NOTHING], 1]);
});

test('a page that this computer could not check is told with the answer that waits for it, and both go by themselves once it has', async () => {
  const { at, studio, page, item, doubts, looked, now, thread } = await asked(consent());
  looked(null);
  await answers(at, page, item, 'Sign with your face and send');
  await at.pass(GONE_OUT);
  const [code, says] = await doubts();
  const [ofPage = '', ofAnswer = '', ...more] = says.split('\n');
  assert.deepEqual([code, more, WORDS.test(says)], [1, [], false], says);
  assert.match(ofPage, new RegExp(`^On Studio, nobody knows since when, no answer is taken for theirs that is signed on ${at.own.page}: this computer could not check the page\\. See that its service runs`));
  assert.match(ofAnswer, new RegExp(`answer ${item}/1 is not taken for theirs: this computer could not check the page on which it was signed\\. front-desk show ${item}/1 looks again`));
  looked(now());
  await at.pass(MINUTE);
  assert.deepEqual([await doubts(), thread.got.length], [[0, NOTHING], 2]);
  const since = now();
  looked(since);
  await page.sight(false);
  await at.pass(HOUR + MINUTE);
  studio.disk.files.set(DOUBTS, JSON.stringify({ form: 1, pages: [{ page: at.own.page, checked: since, differed: [] }] }));
  assert.match((await doubts())[1], new RegExp(`^On Studio, since ${hour(since)}, no answer is taken`), 'a service that stopped is told within the hour');
});

test('a page that differs is told as long as it does, and for the two hours after', async () => {
  const { at, doubts, looked, now } = await asked();
  const [since, until] = [130, 60].map((ago) => new Date(Date.parse(now()) - ago * MINUTE).toISOString()) as [string, string];
  looked(now(), { since, until: null });
  let [code, says] = await doubts();
  assert.deepEqual([code, says.startsWith(`On Studio, since ${hour(since)}, no answer is taken for theirs that is signed on `), /the page is not the one that this computer knows\. Tell the owner of the page at once/.test(says)], [1, true, true], says);
  assert.doesNotMatch(says, /forget what it keeps/, 'before it is right nobody signs there anyway');
  looked(now(), { since, until });
  [code, says] = await doubts();
  assert.deepEqual([code, says.includes(`was not the one that this computer knows until ${hour(until)}, and for two hours after`)], [1, true], says);
  /** The same words as in the letter of an answer that fell into it. */
  assert.ok(says.endsWith(` Find out who changed it. First tell them in the chat, not on the page: close Front Desk on every device and have the browser forget what it keeps of ${at.own.page}. Their passkey stays. Once after ${hour(until)} is enough, also when another agent told them. Then ask.`), says);
  looked(now(), { since, until, silent: true });
  [code, says] = await doubts();
  assert.deepEqual([code, says.endsWith(`: a file of the page stayed away until ${hour(until)}, so this computer could not check all of it, and for two hours after that nothing signed there counts. All that came was right.`)], [1, true], says);
  looked(now(), { since, until: null, silent: true });
  [code, says] = await doubts();
  assert.deepEqual([code, says.endsWith(': a file of the page stays away, so this computer cannot check all of it. All that comes is right. Most often the network is poor: see that the page opens as a whole.')], [1, true], says);
  /** One that was changed is told as that, though a file stayed away as well. */
  looked(now(), { since, until: null, silent: true }, { since, until: null });
  assert.match((await doubts())[1], /the page is not the one that this computer knows\. Tell the owner/);
  looked(now(), { since: '2026-01-01T08:00:00.000Z', until: '2026-01-01T09:00:00.000Z' });
  assert.deepEqual(await doubts(), [0, NOTHING]);
});

test('what was settled comes back for another reason, and not for the same', async () => {
  for (const settles of [true, false]) {
    const { at, page, item, doubts, looked, now } = await asked(consent());
    looked(null);
    await answers(at, page, item, 'Sign with your face and send');
    await at.pass(GONE_OUT);
    const first = now();
    if (settles) await doubts('--settled', `${item}/1`, '--why', 'The service was off.');
    const of = async () => (await doubts())[1].split('\n').filter((line) => line.includes(' answer 1'));
    await at.pass(MINUTE);
    assert.equal((await of()).length, settles ? 0 : 1);
    const [since, until] = [130, 115].map((ago) => new Date(Date.parse(now()) - ago * MINUTE).toISOString()) as [string, string];
    looked(now(), { since, until });
    await at.pass(6 * MINUTE);
    const [again = '', ...more] = await of();
    assert.deepEqual([more, again.includes('it may have been signed while the page was not the one that this computer knows, or a file of it stayed away'), again.startsWith(`On Studio, since ${hour(first)}`)], [[], true, !settles], 'one that was never settled is as old as its first reason');
  }
});

test('an answer that this computer finds overtaken goes off the list when the desk calls it replaced, and is told when it does not', async () => {
  const { at, page, item, types, doubts, looked, now, lies } = await asked();
  looked(null);
  await answers(at, page, item, '30 days');
  await at.pass(GONE_OUT);
  await page.sight(true);
  await page.press('change');
  await page.press('14 days');
  await at.pass(GONE_OUT);
  looked(now());
  await at.pass(MINUTE);
  assert.match((await doubts())[1], new RegExp(`^On Studio, since [^\\n]*, answer ${item}/1 is not taken[^\\n]*$`));
  assert.equal((await types('show', item)).code, 0);
  assert.deepEqual(await doubts(), [0, NOTHING]);
  lies((what, said) => { if (what === 'show') said.answers[0].ended = null; });
  await types('show', item);
  assert.match((await doubts())[1], new RegExp(`answer ${item}/1 is not taken for theirs: this computer has seen a later answer to the same question\\. Ask them`));
});

test('an answer to words that this computer asked before it changed them is no doubt, whether it was read here before the change or after it, and one to words that it never asked is', async () => {
  for (const isRead of [true, false]) {
    const { at, studio, carrier, page, item, thread, types, doubts } = await asked();
    const forgets = (goes: (line: string, all: readonly string[]) => boolean) => { const all = studio.disk.files.get(ASKED)!.split('\n'); studio.disk.files.set(ASKED, all.filter((line) => !goes(line, all)).join('\n')); };
    const reads = async () => { assert.deepEqual([(await types('show', item)).code, await doubts()], [0, [0, NOTHING]], `read before the change: ${isRead}`); };
    await answers(at, page, item, 'Send', 'Which form is it?');
    await at.pass(GONE_OUT);
    assert.equal(thread.got.length, 1);
    /** The desk takes no change before the letter is there, so what was found of it is taken away: then this computer judges the first answer only after the change. */
    if (isRead) await reads(); else forgets((line) => line.includes('"kind":"good"'));
    const { files: _, agree: __, steps: ___, ...shown } = decision({ text: 'How long can a customer send things back by the form?' });
    studio.lays('new.json', shown);
    const { code, says } = await types('change', item, 'new.json');
    assert.equal(code, 0, says);
    await at.pass(MINUTE);
    assert.deepEqual(await doubts(), [0, NOTHING], `changed, and read before: ${isRead}`);
    await answers(at, page, item, '30 days');
    await at.pass(GONE_OUT);
    await reads();
    assert.match((await types('show', item)).says, /30 days/);
    assert.equal(carrier.status().trouble, null);
    /** A change that is not written down here is as one that somebody else made. */
    const isAsked = (line: string) => line.includes('"kind":"asked"');
    forgets((line, all) => isAsked(line) && line !== all.findLast(isAsked));
    await types('show', item);
    assert.match((await doubts())[1], new RegExp(`answer ${item}/1 is not taken for theirs: the question under it is not the one that this computer asked`));
  }
});

test('an answer to a question that this computer does not remember is told once, whatever its signature is worth', async () => {
  const { at, studio, page, item, thread, types, doubts } = await asked();
  const kept = studio.disk.files.get(ASKED)!;
  studio.disk.files.delete(ASKED);
  await answers(at, page, item, '30 days');
  await at.pass(GONE_OUT + MINUTE);
  await types('show', item);
  const [code, says] = await doubts();
  assert.deepEqual([code, says.split('\n').length, thread.got.length, WORDS.test(says)], [1, 1, 0, false], says);
  assert.match(says, new RegExp(`answer ${item}/1 is not taken for theirs: this computer remembers no such question, so it went into no thread\\.`));
  assert.equal(studio.disk.files.get(LIST)!.trim().split('\n').length, 1);
  studio.disk.files.set(ASKED, kept);
  await at.pass(MINUTE);
  assert.deepEqual([await doubts(), thread.got.length], [[0, NOTHING], 1]);
});

test('words to the coordinator that are not signed for this computer are told by their mark', async () => {
  const its = await asked(decision(), { called: 'Attic', wants: { coordinator: 'Depots • Lead' } });
  const { at, studio, page, types, doubts, endsHerKey } = its;
  studio.threads.opens({ id: 'thread-home', title: 'Depots • Lead', project: 'depots' });
  await endsHerKey();
  await page.sight(true);
  await page.write('say', 'What went out on Sundays?');
  await page.press(page.buttons().find((one) => one.act === 'send' && one.value === 'say')!);
  await at.pass(SOON);
  const [code, says] = await doubts();
  const mark = /the words (W\d+) are not taken for theirs/.exec(says)?.[1] ?? '';
  assert.deepEqual([code, mark !== '', WORDS.test(says)], [1, true, false], says);
  await types('show', mark);
  assert.deepEqual(await doubts(), [1, says]);
  studio.disk.files.delete(LIST);
  assert.equal((await doubts())[0], 0);
  await types('show', mark);
  assert.equal((await doubts())[1], says, 'whoever looks writes it down too');
  assert.equal((await doubts('--settled', mark, '--why', 'An old phone.'))[0], 0);
  assert.equal((await doubts())[0], 0);
});

test('the answer because of which the coordinator closed a question is told as well', async () => {
  const { at, attic } = await twoAreas();
  const its = await studioIn(at, { trusts: false });
  const page = await at.browser('Hanna Wilk');
  const before = (await attic.ask(decision(), { thread: COORDINATOR }))!.item!;
  await answers(at, page, `${before}`, '30 days');
  await at.pass(GONE_OUT);
  const item = Number(await its.asks(decision({ short: 'Sale items' })));
  await attic.call('close', { item, thread: COORDINATOR, cites: before });
  await at.pass(SOON);
  await its.trust();
  const { code, says } = await its.types('doubts');
  assert.deepEqual([code, its.thread.got.length, says.includes(`answer ${before}/1 is not taken for theirs: no key of a person counts on this computer yet`)], [1, 1, true], says);
});

test('whatever keeps this computer from taking any answer is told, with the hour when its carrier met it', async () => {
  const cases: readonly (readonly [string, (its: Awaited<ReturnType<typeof asked>>) => void, RegExp])[] = [
    ['a list of keys that nobody can read', ({ studio }) => { studio.disk.files.set(KEYS, '{"form":2}\n'); }, /^On Studio, since 20.* UTC, no answer is taken for theirs: the list of keys .* holds a line that nobody can read/],
    ['a closed list', ({ studio }) => { studio.disk.blind.add(KEYS); }, /^On Studio, since 20.* UTC, no answer is taken for theirs: the list of keys .* cannot be read/],
    ['no key', ({ studio }) => { studio.disk.files.delete(KEYS); }, /^On Studio, nobody knows since when, no answer is taken for theirs: no key of a person counts/],
    ['a memory that is damaged', ({ studio }) => { studio.disk.files.set(ASKED, 'x\n'); }, /^On Studio, nobody knows since when, no answer is taken for theirs: what this computer remembers/],
    ['a list of doubts that nobody can read', ({ studio }) => { studio.disk.files.set(LIST, 'x\n'); }, /^On Studio, nobody knows since when, no answer is taken for theirs: ~\/\.config\/front-desk\/not-theirs\.jsonl cannot be read, so nobody can tell/],
    ['no name of the desk', ({ studio }) => { const { desk: _, ...rest } = JSON.parse(studio.disk.files.get(COMPUTER)!); studio.writes(rest); }, /no answer is taken for theirs: ~\/\.config\/front-desk\/computer\.json names no "desk"/],
    ['no area', ({ studio }) => { const { area: _, ...rest } = JSON.parse(studio.disk.files.get(COMPUTER)!); studio.writes(rest); }, /no answer is taken for theirs: ~\/\.config\/front-desk\/computer\.json names no "area"/],
    ['no pages', ({ studio }) => { const { pages: _, ...rest } = JSON.parse(studio.disk.files.get(COMPUTER)!); studio.writes(rest); }, /no answer is taken for theirs: ~\/\.config\/front-desk\/computer\.json names no "pages"/],
  ];
  for (const [name, breaks, reads] of cases) {
    const its = await asked();
    breaks(its);
    await its.at.pass(MINUTE);
    const [code, says] = await its.doubts();
    assert.equal(code, 1, name);
    assert.match(says.split('\n')[0]!, reads, name);
  }
  const { studio, doubts } = await asked();
  studio.disk.files.delete(COMPUTER);
  assert.equal((await doubts())[0], 3);
  studio.disk.files.set(COMPUTER, '{');
  assert.equal((await doubts())[0], 5);
  assert.equal((await doubts('--settled', '141/1', '--why', 'It was a trial.'))[0], 5);
});

test('an answer that is not taken waits when nobody can write that down, and what is settled stays when that cannot be written', async () => {
  const { at, studio, page, item, thread, carrier, doubts, endsHerKey } = await asked();
  await endsHerKey();
  studio.disk.blind.add(LIST);
  await answers(at, page, item, '30 days');
  await at.pass(GONE_OUT);
  assert.deepEqual([thread.got.length, carrier.status().trouble, (await doubts())[0]], [0, 'no-memory', 1]);
  const [code, says] = await doubts('--settled', `${item}/1`, '--why', 'They ended it.');
  assert.deepEqual([code, says.startsWith('It could not be written down in ~/.config/front-desk/not-theirs.jsonl')], [5, true], says);
  studio.disk.blind.delete(LIST);
  await at.pass(MINUTE);
  assert.deepEqual([thread.got.length, carrier.status().trouble, (await doubts())[0]], [1, null, 1]);
});

test('a computer on which letters stay lying never says that all is well: status and doubts name what stands in the way, before a letter waits and while one does, until it is mended', async () => {
  const cases: readonly (readonly [string, (disk: Its['studio']['disk']) => void, (disk: Its['studio']['disk']) => void, RegExp])[] = [
    ['a line of brought.jsonl that nobody can read', (disk) => { disk.files.set(BROUGHT, 'x\n'); }, (disk) => { disk.files.delete(BROUGHT); }, /o answer comes into a thread.*: ~\/\.config\/front-desk\/brought\.jsonl cannot be read.* take the damaged line out/],
    ['a brought.jsonl that is closed', (disk) => { disk.blind.add(BROUGHT); }, (disk) => { disk.blind.delete(BROUGHT); }, /o answer comes into a thread.*: ~\/\.config\/front-desk\/brought\.jsonl cannot be read/],
    ['a disk that is full', (disk) => { disk.full = true; }, (disk) => { disk.full = false; }, /o answer comes into a thread.*: the disk has no room.* Make room/],
    ['a disk that is as good as full', (disk) => { disk.free = 4096; }, (disk) => { disk.free = 1e9; }, /o answer comes into a thread.*: the disk has no room/],
  ];
  for (const [name, breaks, mends, reads] of cases) {
    const { at, studio, page, item, thread, types, doubts } = await asked();
    breaks(studio.disk);
    assert.deepEqual([(await types('status')).code, (await doubts())[0]], [5, 1], `${name}, before any letter`);
    await answers(at, page, item, '30 days');
    await at.pass(GONE_OUT);
    const [status, [code, says]] = [await types('status'), await doubts()];
    assert.deepEqual([status.code, code, reads.test(status.says), reads.test(says)], [5, 1, true, true], `${name}\n${status.says}\n${says}`);
    if (studio.disk.free < 1e6) continue;
    assert.equal(thread.got.length, 0, name);
    mends(studio.disk);
    await at.pass(10 * MINUTE);
    assert.deepEqual([thread.got.length, (await types('status')).code, await doubts()], [1, 0, [0, NOTHING]], name);
  }
});

test('a list of doubts that is damaged stops letters too, and status says so', async () => {
  const { studio, types } = await asked();
  for (const [file, reads] of [[LIST, /not-theirs\.jsonl cannot be read/], [ASKED, /asked\.jsonl cannot be read/]] as const) {
    const before = studio.disk.files.get(file);
    studio.disk.files.set(file, 'x\n');
    const { code, says } = await types('status');
    assert.deepEqual([code, reads.test(says)], [5, true], says);
    if (before === undefined) studio.disk.files.delete(file); else studio.disk.files.set(file, before);
  }
});

test('when every file can be read and the service still could not write a letter down, both say that, with the hour of the service', async () => {
  const { studio, types, doubts } = await asked();
  studio.disk.files.set('~/.config/front-desk/letters.json', '{"form":1,"trouble":"no-memory","since":"2026-12-22T17:38:00Z"}');
  const [{ code, says }, [ends, told]] = [await types('status'), await doubts()];
  const reads = /ince 2026-12-22 17:38 UTC,? no answer comes into a thread of this computer: one of asked\.jsonl, brought\.jsonl and not-theirs\.jsonl .* could not be written at the last try of the service, which tries again every half minute\. If it was mended just now, ask again then\./;
  assert.deepEqual([code, reads.test(says), ends, reads.test(told)], [5, true, 1, true], `${says}\n${told}`);
});

test('once the service has ended nobody brings letters, and status and doubts say that and not what it said last, until it runs again', async () => {
  const { at, studio, page, item, thread, types, doubts } = await asked();
  studio.disk.files.set(BROUGHT, 'x\n');
  await answers(at, page, item, '30 days');
  await at.pass(GONE_OUT);
  assert.match((await types('status')).says, /brought\.jsonl cannot be read/);
  studio.disk.files.delete(BROUGHT);
  studio.disk.cutAt(1);
  await at.pass(MINUTE);
  studio.disk.mend();
  studio.disk.held.delete('~/.config/front-desk/letters.lock');
  const [{ code, says }, [ends, told]] = [await types('status'), await doubts()];
  const reads = /o answer comes into a thread of this computer: the service of Front Desk that brings them does not run\. Whoever set this computer up has to start it/;
  assert.deepEqual([code, reads.test(says), ends, reads.test(told), /could not be written|cannot be read/.test(says + told)], [5, true, 1, true, false], `${says}\n${told}`);
  await studio.carries();
  await at.pass(10 * MINUTE);
  assert.deepEqual([thread.got.length, (await types('status')).code, await doubts()], [1, 0, [0, NOTHING]]);
});

test('a computer on which no service ever ran says nothing of one', async () => {
  const { studio, types } = await asked();
  studio.disk.held.delete('~/.config/front-desk/letters.lock');
  studio.disk.files.delete('~/.config/front-desk/letters.json');
  assert.equal((await types('status')).code, 0);
});

/** Hanna's key signs this consent on her page with an hour so long ago, or still to come, as a changed page would have it signed. */
async function signed({ at, page, item }: Pick<Its, 'at' | 'page' | 'item'>, ago: number) {
  await page.sight(true);
  const question = waiting(page, item);
  const text = answerText({ ...meIn(page), desk: 'attic', area: question.area, item, kind: question.kind, print: question.print, pick: 1, agreed: sumOf(agreesTo(question, 1)!), words: null, files: [], at: moment(at, -ago / 1000) });
  return { text, signed: await byFinger(at, page, text) };
}
async function handsIn({ page, item }: Pick<Its, 'page' | 'item'>, proof: Awaited<ReturnType<typeof signed>>): Promise<void> {
  assert.equal((await hand(page, { do: 'answer', id: 'one', about: null, instead: null, question: waiting(page, item), proof })).refused, undefined);
}
const signsFor = async (its: Pick<Its, 'at' | 'page' | 'item'>, ago: number) => handsIn(its, await signed(its, ago));
const { text: MAIL, place: PLACE, to: TO } = consent().agree!;
/** Hours go by in which nothing comes due. */
const jumps = (at: Its['at'], ms: number) => at.clock.set(new Date(Date.parse(at.clock.now()) + ms).toISOString());
/** The page was right again a moment ago, and the two hours after that pass, while the carrier goes on looking. */
async function comesRight({ at, looked, now }: Pick<Its, 'at' | 'looked' | 'now'>, since: string): Promise<void> {
  const until = now();
  looked(until, { since, until });
  await at.pass(MINUTE);
  jumps(at, 2 * HOUR);
  looked(now(), { since, until });
  await at.pass(MINUTE);
}
const NEVER = /It has to be asked anew|Ask anew|does not count/;

test('a consent that was signed on a changed page never counts, though its hour lies before the change: not in the letter, not for show, not for use', async () => {
  for (const ago of [0, 10 * MINUTE]) {
    const its = await asked(consent());
    const { at, studio, page, item, thread, types, looked, now } = its;
    await at.pass(20 * MINUTE);
    const since = now();
    looked(now(), { since, until: null });
    await at.pass(MINUTE);
    await signsFor(its, ago);
    await at.pass(GONE_OUT);
    assert.equal(thread.got.length, 1);
    await page.sight(false);
    await comesRight(its, since);
    studio.lays('mail.txt', MAIL);
    const [shown, used] = [await types('show', item), await types('use', item, '--for', 'the mail', '--text', 'mail.txt')];
    assert.deepEqual([shown.code, used.code, thread.got.length], [1, 1, 2], `${ago}\n${shown.says}\n${used.says}\n${thread.got[1]}`);
    for (const says of [shown.says, used.says, thread.got[1]!]) assert.match(says, NEVER, `${ago}\n${says}`);
  }
});

test('an answer that this computer sees for the first time after the page is right again is in doubt for good when the question was open while it differed, also when it was given afterwards, for nobody can tell the two apart', async () => {
  for (const [asks, ago, counts] of [['before', 3 * HOUR, false], ['before', 0, false], ['worded anew', 0, true], ['afterwards', 0, true]] as const) {
    const its = await asked(consent());
    const { at, studio, page, thread, types, looked, now } = its;
    jumps(at, 5 * HOUR);
    studio.desk.silent = true;
    const since = now();
    await at.pass(MINUTE);
    await comesRight(its, since);
    studio.desk.silent = false;
    const item = asks === 'afterwards' ? await its.asks(consent({ text: 'Once more: can this mail go to three carriers?' })) : its.item;
    if (asks === 'worded anew') {
      const { files: _, steps: __, options: ___, agree, ...shown } = consent({ text: 'Once more: can this mail go to three carriers?' });
      const { text: ____, ...goes } = agree!;
      studio.lays('mail.txt', MAIL);
      studio.lays('new.json', { ...shown, ...goes, agree: 'mail.txt' });
      const changed = await types('change', item, 'new.json');
      assert.equal(changed.code, 0, changed.says);
    }
    studio.desk.silent = true;
    await signsFor({ ...its, item }, ago);
    await at.pass(GONE_OUT);
    await page.sight(false);
    studio.desk.silent = false;
    await at.pass(MINUTE);
    studio.lays('mail.txt', MAIL);
    for (let n = 0; n < 2; n += 1) {
      const shown = await types('show', item);
      assert.equal(shown.code, counts ? 0 : 1, shown.says);
      assert.ok(counts || thread.got.length > 0 && !thread.got.some((one) => /You can go on|The page was the real one/.test(one)), thread.got.join('\n'));
      if (!counts) assert.match(shown.says, NEVER);
      await at.pass(MINUTE);
    }
    assert.equal((await types('use', item, '--for', 'the mail', '--text', 'mail.txt')).code, counts ? 0 : 1);
  }
});

test('a consent that a changed page had signed for an hour still to come does not count when that hour is there and the page is right again', async () => {
  const its = await asked(consent());
  const { at, studio, page, item, types, looked, now } = its;
  await at.pass(10 * MINUTE);
  const since = now();
  looked(since, { since, until: null });
  await at.pass(MINUTE);
  const [proof, until] = [await signed(its, -3 * HOUR), now()];
  jumps(at, 3 * HOUR + MINUTE);
  looked(now(), { since, until });
  await handsIn(its, proof);
  await at.pass(GONE_OUT);
  await page.sight(false);
  studio.lays('mail.txt', MAIL);
  const used = await types('use', item, '--for', 'the mail', '--text', 'mail.txt');
  assert.equal(used.code, 1);
  assert.match(used.says, /^NO\. From .* to .* the page was not the real one\. Nobody can tell what was signed then from what was signed later, so this does not count, even if it was given on the right page\. Ask anew from /);
});

test('a text that came here before the page changed, with a signature that is none, does not make a consent older that was signed in it later', async () => {
  const its = await asked(consent());
  const { at, studio, page, item, types, looked, now, lies } = its;
  await at.pass(10 * MINUTE);
  looked(now());
  const [proof, other] = [await signed(its, 0), await signed(its, MINUTE)];
  let isAhead = true;
  lies((what, said) => { if (what === 'show' && isAhead) said.answers = [{ mark: `${item}/1`, person: 'Hanna Wilk', at: now(), question: said.question, proof: { ...proof, signed: other.signed }, ended: null, use: null, replies: [] }]; });
  await types('show', item);
  isAhead = false;
  assert.match(studio.disk.files.get(LIST)!, /"why":"other-text"/);
  await at.pass(5 * MINUTE);
  const since = now();
  await at.pass(MINUTE);
  const until = now();
  jumps(at, 3 * HOUR);
  looked(now(), { since, until });
  await handsIn(its, proof);
  await at.pass(GONE_OUT);
  await page.sight(false);
  studio.lays('mail.txt', MAIL);
  const used = await types('use', item, '--for', 'the mail', '--text', 'mail.txt');
  assert.deepEqual([used.code, NEVER.test(used.says)], [1, true], used.says);
});

test('an answer that was here before the page changed counts, whenever somebody looks at it, and also when it was in doubt then', async () => {
  for (const first of ['good', 'cannot-check', 'cannot-check, in no letter', 'cannot-check, settled since'] as const) {
    const its = await asked(consent());
    const { at, studio, page, item, types, doubts, looked, now } = its;
    jumps(at, 3 * HOUR);
    looked(first === 'good' ? now() : null);
    await signsFor(its, 0);
    await at.pass(GONE_OUT);
    await page.sight(false);
    const since = now();
    await at.pass(MINUTE);
    looked(now(), { since, until: null });
    if (first.endsWith('no letter')) studio.disk.files.set(ASKED, studio.disk.files.get(ASKED)!.split('\n').filter((line) => !line.includes('"brought"')).join('\n'));
    if (first.endsWith('settled since')) await doubts('--settled', `${item}/1`, '--why', 'She gave it.');
    for (const look of ['the first', 'the next']) {
      const shown = await types('show', item);
      assert.equal(shown.code, 0, `${first}, ${look} look\n${shown.says}`);
    }
  }
});

test('what an earlier version found good stays good, though the page differed between its hour and that look', async () => {
  const its = await asked(consent());
  const { at, page, item, types, looked, now } = its;
  jumps(at, 6 * HOUR);
  const since = now();
  looked(since);
  await signsFor(its, 5 * HOUR);
  await at.pass(GONE_OUT);
  await page.sight(false);
  const [from, until] = [new Date(Date.parse(since) - 4 * HOUR).toISOString(), new Date(Date.parse(since) - 3 * HOUR).toISOString()];
  looked(now(), { since: from, until });
  const shown = await types('show', item);
  assert.equal(shown.code, 0, shown.says);
});

test('what was first seen while the page differed is in doubt though a line `good` bears a later hour, and counts again once that page turns out to be a version known here', async () => {
  const its = await asked(consent());
  const { at, studio, page, item, types, looked, now } = its;
  jumps(at, 3 * HOUR);
  const since = now();
  looked(since, { since, until: null });
  await signsFor(its, 2 * HOUR);
  await at.pass(GONE_OUT);
  await page.sight(false);
  const until = now();
  jumps(at, 3 * HOUR);
  /** The line as 0.1.2 wrote it, with the hour of the later look. */
  const { signed, mark } = JSON.parse(studio.disk.files.get(LIST)!.trim().split('\n').at(-1)!);
  const given = JSON.parse((await types('show', item, '--proof')).says).text.at;
  studio.disk.files.set(ASKED, `${studio.disk.files.get(ASKED)}${writeAsked({ kind: 'good', at: now(), desk: 'attic', item, mark, answer: signed, given, strength: 'finger', page: at.own.page })}\n`);
  studio.lays('mail.txt', MAIL);
  const uses = () => types('use', item, '--for', 'the mail', '--text', 'mail.txt');
  looked(now(), { since, until });
  const used = await uses();
  assert.deepEqual([used.code, NEVER.test(used.says)], [1, true], used.says);
  looked(now());
  assert.equal((await uses()).code, 0);
});

test('a page of which only a file stayed away for a while costs no answer that was given later, and one that was changed does, though the question was open through both', async () => {
  for (const [silent, after, code] of [[true, 24 * HOUR, 0], [false, 24 * HOUR, 1], [true, HOUR, 1]] as const) {
    const its = await asked(consent());
    const { at, studio, page, item, types, looked, now } = its;
    await at.pass(10 * MINUTE);
    const since = now();
    await at.pass(5 * MINUTE);
    const times = { since, until: now(), ...silent && { silent } };
    jumps(at, after);
    looked(now(), times);
    await signsFor(its, 0);
    await at.pass(GONE_OUT);
    await page.sight(false);
    looked(now(), times);
    studio.lays('mail.txt', MAIL);
    const [shown, used] = [await types('show', item), await types('use', item, '--for', 'the mail', '--text', 'mail.txt')];
    assert.deepEqual([shown.code, used.code], [code, code], `${silent} ${after}\n${shown.says}`);
  }
});

test('while a file stayed away, and for two hours after it, an answer is in doubt by the hour that it bears and by the one when it came, each alone', async () => {
  for (const name of ['the hour that it bears', 'the hour when it came'] as const) {
    const ago = 5 * HOUR;
    const its = await asked(consent());
    const { at, page, item, types, looked, now } = its;
    jumps(at, 12 * HOUR);
    const back = (ms: number) => new Date(Date.parse(now()) - ms).toISOString();
    /** The silence lies around one of the two and more than two hours from the other. */
    const times = name === 'the hour that it bears' ? { since: back(ago + MINUTE), until: back(ago - MINUTE), silent: true } : { since: back(MINUTE), until: back(0), silent: true };
    looked(now(), times);
    await signsFor(its, ago);
    await at.pass(GONE_OUT);
    await page.sight(false);
    looked(now(), times);
    const { code, says } = await types('show', item);
    assert.deepEqual([code, NEVER.test(says)], [1, true], `${name}\n${says}`);
  }
});
