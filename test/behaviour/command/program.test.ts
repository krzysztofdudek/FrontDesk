import assert from 'node:assert/strict';
import test from 'node:test';
import { hereOf, judged, judgedWords, ODD, writeKey, type Own } from '../../../src/asking/offers.ts';
import { checker } from '../../../src/people/offers.ts';
import { printed } from '../../../src/questions/domain/question.ts';
import { momentOf } from '../../../src/shared/both/signed.js';
import { answers, GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { signer, type Signer } from '../../../sim/things/signer.ts';
import { decision } from '../../../sim/worlds/agents-ask.ts';
import { COORDINATOR, LEAD, twoAreas } from '../../../sim/worlds/two-areas.ts';

const [MINUTE, HOUR] = [60_000, 3_600_000];
const [KEYS, DOUBTS] = ['~/.config/front-desk/keys.jsonl', '~/.config/front-desk/doubts.json'];
type Here = { why: string | null; since: string | null; until: string | null; strength: string | null; page: string | null; hour: string | null; doubt: Doubt | null };
type Doubt = { why: string; since: string | null; until: string | null };
type Key = { person: string; digits: string; counts: boolean; from: string; until: string | null; entry: { id: string; until: string | null; pages: string[]; ended?: object; vouched?: object } };
type Given = { form: number; answers: { mark: string; person: string; question: object | null; proof: { text: { at: string }; signed: object } | null; here: Here | null }[]; keys: Key[] | null; more: boolean };

/** Attic may hear every answer of its area, and the coordinator works there. Hanna has answered a question that Attic asked. */
async function program({ answered = true } = {}) {
  const { at } = await twoAreas({ answers: ['Attic'] });
  const its = await studioIn(at, { called: 'Attic', wants: { coordinator: COORDINATOR.title } });
  const page = await at.browser('Hanna Wilk');
  const item = await its.asks(decision());
  if (answered) { await answers(at, page, item, '30 days'); await at.pass(GONE_OUT); }
  const { files } = its.studio.disk;
  const gets = async () => { const { code, says } = await its.types('answers', '--since', '2020-01-01T00:00Z', '--json'); assert.equal(code, 0, says); return { ...JSON.parse(says) as Given, says }; };
  /** What a program without Front Desk makes of an answer, with this one entry. */
  const checks = ({ proof }: Given['answers'][number], { person, entry }: Key) => (checker.checkAnswer(proof!.text, proof!.signed, { people: [{ name: person, keys: [entry] }] }) as { word: string }).word;
  const writes = (...lines: Parameters<typeof writeKey>[0][]) => { files.set(KEYS, `${files.get(KEYS) ?? ''}${lines.map((line) => `${writeKey(line)}\n`).join('')}`); };
  return { ...its, page, item, files, gets, checks, writes, now: at.clock.now, id: at.own.keys[0]!.made.id };
}
const NONE = { since: null, until: null, hour: null, doubt: null };
/** Nobody has judged the page. */
const NOBODY: Doubt = { why: 'not-judged', since: null, until: null };
/** Another computer asked it, or hears it. */
const ELSEWHERE: Doubt = { why: 'not-asked-here', since: null, until: null };
const digitsOf = ({ person, entry }: Signer) => (checker.digits(person, entry, { people: [] }) as { digits: string }).digits.replaceAll(' ', '');

test('another program gets each answer with what this computer makes of it, and the key with which it checks the answer without Front Desk', async () => {
  const { at, gets, checks, digits, item, id, files } = await program();
  const before = JSON.stringify([...files]);
  const given = await gets();
  assert.deepEqual([Object.keys(given).slice(0, 4), given.form, given.more, given.answers.length], [['form', 'answers', 'keys', 'more'], 1, false, 1]);
  const [answer, [key, ...others]] = [given.answers[0]!, given.keys!];
  assert.deepEqual([answer.mark, answer.here], [`${item}/1`, { why: null, ...NONE, strength: 'session', page: at.own.page }]);
  const { entry, ...said } = key!;
  assert.deepEqual([said, others], [{ person: 'Hanna Wilk', digits, counts: true, from: (entry as { from?: string }).from, until: null }, []]);
  assert.deepEqual([entry.id, entry.until, checks(answer, key!)], [id, null, 'good']);
  assert.equal(JSON.stringify([...files]), before, 'nothing is written down');
});

test('a key that ended is still given, with the earlier of the two moments of its end and never with the words of the person, and the checker calls nothing good under it', async () => {
  const its = await program();
  const { at, gets, checks, writes, now, id } = its;
  await at.pass(5 * MINUTE);
  const spoken = now();
  writes({ kind: 'ended', at: spoken, key: id, ended: { words: 'I lost it on the ferry.', at: spoken, on: 'Attic' } });
  const given = await gets();
  const [answer, key] = [given.answers[0]!, given.keys![0]!];
  assert.deepEqual([key.counts, key.until, key.entry.until, 'ended' in key.entry], [false, momentOf(Date.parse(spoken)), momentOf(Date.parse(spoken)), false]);
  assert.deepEqual([checks(answer, key), answer.here!.why], ['key-ended', null], 'this computer found it good before');
  assert.doesNotMatch(given.says, /ferry|"on"/);
  /** The person signed the end with another key an hour before this computer heard of it. */
  const signed = await program();
  const tablet = await signer('Hanna Wilk', { site: signed.at.own.site, page: signed.at.own.page }, 'tablet');
  await signed.at.pass(5 * MINUTE);
  const [heard, before] = [signed.now(), new Date(Date.parse(signed.now()) - HOUR).toISOString()];
  const { ended } = await tablet.ends({ id: signed.id }, before);
  signed.writes({ kind: 'compared', at: heard, person: 'Hanna Wilk', entry: tablet.entry }, { kind: 'ended', at: heard, key: signed.id, ended });
  const later = await signed.gets();
  const old = later.keys!.find(({ entry }) => entry.id === signed.id)!;
  assert.deepEqual([old.until, old.entry.until, old.entry.ended], [momentOf(Date.parse(before)), old.until, ended]);
  assert.equal(signed.checks(later.answers[0]!, old), 'after-end');
  assert.deepEqual(later.keys!.filter(({ counts }) => counts).map(({ digits }) => digits), [digitsOf(tablet)]);
});

test('a key whose page has another address now is given once for each, the end of it stands in both, and only the one that counts says so', async () => {
  const its = await program();
  const { studio, gets, checks, writes, now, files, id } = its;
  const moved = 'https://desk.hanna.example:9443';
  const old = (await gets()).keys![0]!;
  studio.writes({ ...JSON.parse(files.get('~/.config/front-desk/computer.json')!), pages: [moved] });
  const { from, ...first } = { ...old.entry, from: old.from } as unknown as Signer['entry'];
  const given = async () => (await gets()).keys!.map(({ entry, counts, until }) => [entry.pages, counts, until]);
  assert.deepEqual(await given(), [[old.entry.pages, false, null]], 'nobody has typed the digits for the new address yet');
  writes({ kind: 'compared', at: now(), person: 'Hanna Wilk', entry: { ...first, from, pages: [moved] } });
  assert.deepEqual(await given(), [[old.entry.pages, false, null], [[moved], true, null]]);
  const { answers: all, keys } = await gets();
  assert.deepEqual(keys!.map((key) => checks(all[0]!, key)), ['good', 'wrong-page'], 'so a program looks at counts too');
  assert.equal((checker.checkAnswer(all[0]!.proof!.text, all[0]!.proof!.signed, { people: [{ name: 'Hanna Wilk', keys: keys!.map(({ entry }) => entry) }] }) as { word: string }).word, 'unreadable');
  writes({ kind: 'ended', at: now(), key: id, ended: { words: 'Gone.', at: now(), on: 'Attic' } });
  const until = momentOf(Date.parse(now()));
  assert.deepEqual(await given(), [[old.entry.pages, false, until], [[moved], false, until]]);
});

test('a key that never counted here is not given: one that waits for its digits, one of another page, and one that ended before it came', async () => {
  const { at, gets, writes, now, id } = await program();
  const here = { site: at.own.site, page: at.own.page };
  const [waits, elsewhere, late, vouched] = await Promise.all([signer('Hanna Wilk', here, 'waits'), signer('Hanna Wilk', { site: 'example.com', page: 'https://other.example.com' }, 'elsewhere'), signer('Hanna Wilk', here, 'late'), signer('Omar Lind', here, 'tablet of Omar')]);
  const spare = await signer('Omar Lind', here, 'spare of Omar');
  const came = { kind: 'came', at: now(), person: 'Hanna Wilk' } as const;
  writes({ ...came, entry: waits.entry }, { ...came, entry: elsewhere.entry }, { kind: 'ended', at: now(), key: late.entry.id, ended: { words: 'No.', at: now(), on: 'Attic' } }, { ...came, entry: late.entry },
    { kind: 'compared', at: now(), person: 'Omar Lind', entry: vouched.entry }, { ...came, person: 'Omar Lind', entry: await vouched.vouches(spare.entry, now()) });
  const { keys } = await gets();
  assert.deepEqual(keys!.map(({ person, entry, counts }) => [person, entry.id, counts, 'vouched' in entry]), [['Hanna Wilk', id, true, false], ['Omar Lind', vouched.entry.id, true, false], ['Omar Lind', spare.entry.id, true, true]]);
});

test('a list of keys that nobody can read is told as null and not as an empty one, and then no answer is taken', async () => {
  const its = await program({ answered: false });
  await answers(its.at, its.page, its.item, '30 days');
  its.files.set(KEYS, `${its.files.get(KEYS)}not a line\n`);
  await its.at.pass(GONE_OUT);
  const given = await its.gets();
  assert.deepEqual([given.keys, given.answers[0]!.here], [null, { why: 'damaged-list', ...NONE, doubt: NOBODY, strength: null, page: null }]);
});

test('a doubt about the page stands beside the answer with its hours, a wrong hour as a remark, and what was taken back before it left has nothing to judge', async () => {
  const its = await program({ answered: false });
  const { at, page, item, files, gets, now } = its;
  const back = (ms: number) => new Date(Date.parse(now()) - ms).toISOString();
  const looked = (checked: string | null, ...differed: object[]) => { files.set(DOUBTS, JSON.stringify({ form: 1, pages: [{ page: at.own.page, checked, differed }] })); };
  await at.pass(10 * MINUTE);
  await answers(at, page, item, '30 days');
  const [since, print] = [back(5 * MINUTE), `1:${'0'.repeat(64)}`];
  looked(now(), { print, since, until: null });
  await at.pass(GONE_OUT);
  const here = async () => (await gets()).answers[0]!.here;
  const none = { strength: null, page: null, hour: null };
  assert.deepEqual(await here(), { why: 'page-differs', since, until: null, ...none, doubt: { why: 'page-differs', since, until: null } });
  const until = now();
  looked(until, { print, since, until });
  assert.deepEqual(await here(), { why: 'page-differs', since, until, ...none, doubt: { why: 'page-differs', since, until } });
  looked(null);
  assert.deepEqual(await here(), { why: 'cannot-check', since: null, until: null, ...none, doubt: { why: 'cannot-check', since: null, until: null } });
  looked(now());
  files.set(KEYS, files.get(KEYS)!.replaceAll(/"from":"[^"]*"/g, `"from":"${momentOf(Date.parse(now()) + HOUR)}"`));
  const early = await gets();
  assert.deepEqual([early.answers[0]!.here, its.checks(early.answers[0]!, early.keys![0]!)], [{ why: null, since: null, until: null, strength: 'session', page: at.own.page, hour: 'before-key', doubt: null }, 'before-key']);
});

test('words to the coordinator are judged as words, and an answer that was taken back before its agent had it has no remark', async () => {
  const its = await program();
  const { at, page, gets, studio } = its;
  studio.threads.opens({ id: COORDINATOR.id, title: COORDINATOR.title, project: 'depots' });
  await page.sight(true);
  await page.write('say', 'What went out on Sundays?');
  await page.press(page.buttons().find(({ act, value }) => act === 'send' && value === 'say')!);
  await at.pass(2 * SOON);
  const words = (await gets()).answers.find(({ mark }) => mark.startsWith('W'))!;
  assert.deepEqual([words.question, words.here], [null, { why: null, ...NONE, strength: 'session', page: at.own.page }]);
  const other = at.own.computer('Studio');
  const asked = `${(await other.ask(decision({ short: 'Returns on Sundays' }), { thread: LEAD }))!.item!}`;
  await answers(at, page, asked, '30 days');
  await at.pass(GONE_OUT);
  const elsewhere = async () => (await gets()).answers.findLast(({ mark }) => mark.startsWith(`${asked}/`))!;
  assert.deepEqual((await elsewhere()).here, { why: null, ...NONE, doubt: ELSEWHERE, strength: 'session', page: at.own.page }, 'whoever asked');
  other.silent = true;
  await at.pass(MINUTE);
  const last = () => page.state.given.log.findLast(({ item }: { item?: string }) => item === asked).id as string;
  await page.press(page.buttons().find(({ act, value }) => act === 'change' && value === last())!);
  await page.press(page.buttons().find(({ act, value }) => act === 'pick' && value === '2')!);
  await at.pass(GONE_OUT);
  assert.equal((await page.asks('hand-in', { do: 'take-back', id: last() }))!.said.done, null);
  const gone = await elsewhere();
  assert.deepEqual([gone.mark, gone.proof, gone.here], [`${asked}/2`, null, null]);
});

test('what this computer thinks of the page stands in a field of its own, and is null only for a signature that is good for this kind of question', async () => {
  const [hanna, stranger, now] = [await signer('Hanna Wilk'), await signer('Hanna Wilk', undefined, 'somebody else'), '2031-03-10T09:30:00.000Z'];
  const [answered, differed] = ['2031-03-10T09:00:00.000Z', { why: 'page-differs', since: '2031-03-10T08:40:00.000Z', until: '2031-03-10T09:05:00.000Z' }];
  const { files: _, ...shown } = decision({ permanent: true });
  const question = printed({ desk: 'attic', area: 'Home', item: '141', project: 'Returns portal', kind: 'decision', since: '2031-03-10T08:00:00.000Z', asks: null, for: null, shown: { ...shown, files: [] } });
  const [finger, session] = [await hanna.answers(question, { pick: 1, at: answered }), await hanna.answersInSession(question, { pick: 1, at: answered })];
  const said = await hanna.answers({ ...question, item: 'say', kind: 'say' as never }, { words: 'What went out on Sundays?', at: answered });
  const asked = { kind: 'asked', at: question.since, desk: 'attic', item: '141', print: question.print, thread: null } as const;
  const own: Own = {
    keys: { all: [{ person: 'Hanna Wilk', entry: hanna.entry }], waits: [], ended: [] }, memory: [asked], worded: [], coordinator: COORDINATOR.title, notTheirs: [], pages: hanna.entry.pages, desk: 'attic', area: 'Home', now,
    doubt: () => ({ ...differed, again: null, silent: false, leaves: null }),
  };
  const later = { kind: 'good', at: now, desk: 'attic', item: '141', mark: '141/2', answer: '0'.repeat(64), given: '2031-03-10T09:10:00Z', strength: 'finger', page: hanna.entry.pages[0]! } as const;
  const here = (proof: object, more: Partial<Own> = {}) => hereOf(judged({ mark: '141/1', person: 'Hanna Wilk', at: answered, question, proof, ended: null, use: null, replies: [] } as never, 141, { ...own, ...more }));
  const words = (more: Partial<Own>) => hereOf(judgedWords({ mark: 'W2', proof: said as never }, { ...own, ...more }));
  /** For every word that this computer says of a good signature: a new one is red here until somebody has decided about it. */
  const odd: Record<keyof typeof ODD, (more: Partial<Own>) => ReturnType<typeof hereOf>> = {
    'no-desk': (more) => here(finger, { ...more, desk: null }),
    'no-area': (more) => here(finger, { ...more, area: null }),
    'other-question': (more) => here(finger, { ...more, area: 'Halden' }),
    'not-as-asked': (more) => here(finger, { ...more, memory: [{ ...asked, print: `1:${'0'.repeat(64)}` }] }),
    overtaken: (more) => here(finger, { ...more, memory: [asked, later] }),
    'came-before': (more) => words({ ...more, memory: [{ kind: 'brought', at: now, desk: 'attic', mark: 'W1', signed: judgedWords({ mark: 'W2', proof: said as never }, own).sum, letter: '0'.repeat(64) }] }),
    'finger-needed': (more) => here(session, more),
  };
  assert.deepEqual(Object.keys(odd).toSorted(), Object.keys(ODD).toSorted());
  const isRight = { doubt: () => null };
  const seen = Object.entries(odd).map(([word, makes]) => { const [doubted, right] = [makes({}), makes(isRight)]; assert.deepEqual([doubted.why, right.why, doubted.since, doubted.until], [word, word, null, null], word); return [word, doubted.doubt, right.doubt]; });
  assert.deepEqual(seen, [
    ['no-desk', NOBODY, NOBODY], ['no-area', NOBODY, NOBODY], ['other-question', NOBODY, NOBODY],
    ['not-as-asked', differed, null], ['overtaken', differed, null], ['came-before', differed, null], ['finger-needed', NOBODY, NOBODY],
  ]);
  /** The word that hides a missing finger does not hide it here. */
  for (const more of [{}, isRight]) assert.deepEqual([here(session, { ...more, memory: [asked, later] }).why, here(session, { ...more, memory: [asked, later] }).doubt], ['overtaken', NOBODY]);
  const other = await stranger.answers(question, { pick: 1, at: answered });
  for (const [proof, more, why] of [[other, {}, 'unknown-key'], [finger, { pages: ['https://other.example.com'] }, 'wrong-page'], [finger, { memory: 'damaged' }, 'no-memory'], [finger, { pages: [] }, 'no-pages']] as const) assert.deepEqual([here(proof, { ...isRight, ...more }).why, here(proof, { ...isRight, ...more }).doubt], [why, NOBODY]);
  /** Where nobody asked it, or no coordinator works, that is all that is said of the page, whatever else is wrong. */
  const none = { memory: [] };
  for (const [why, makes] of [
    ['page-differs', () => here(finger, none)], [null, () => here(finger, { ...none, ...isRight })], ['finger-needed', () => here(session, none)], ['overtaken', () => here(finger, { memory: [later] })], ['no-desk', () => here(finger, { ...none, desk: null })],
    ['other-question', () => here(finger, { ...none, area: 'Halden' })], ['unknown-key', () => here(other, none)], ['no-pages', () => here(finger, { ...none, pages: [] })],
    ['page-differs', () => words({ coordinator: null })], [null, () => words({ ...isRight, coordinator: null })],
  ] as const) assert.deepEqual([makes().why, makes().doubt], [why, ELSEWHERE], String(why));
  assert.deepEqual([words({}).doubt, words(isRight).doubt], [differed, null]);
  assert.deepEqual([here(finger), here(finger, isRight)].map(({ why, doubt }) => [why, doubt]), [['page-differs', differed], [null, null]]);
});

test('an answer and words that came an hour before the page was another one stay good where they came, and a computer that sees them later says only that they are not its own', async () => {
  const { at } = await twoAreas({ answers: ['Attic', 'Studio'] });
  const [attic, studio] = [await studioIn(at, { called: 'Attic', wants: { coordinator: COORDINATOR.title } }), await studioIn(at, { called: 'Studio' })];
  attic.studio.threads.opens({ id: COORDINATOR.id, title: COORDINATOR.title, project: 'depots' });
  const page = await at.browser('Hanna Wilk');
  const item = await attic.asks(decision());
  await answers(at, page, item, '30 days');
  await at.pass(GONE_OUT);
  await page.sight(true);
  await page.write('say', 'What went out on Sundays?');
  await page.press(page.buttons().find(({ act, value }) => act === 'send' && value === 'say')!);
  await at.pass(2 * SOON);
  const passes = (ms: number) => { at.clock.set(new Date(Date.parse(at.clock.now()) + ms).toISOString()); return at.clock.now(); };
  const [since, until] = [passes(HOUR), passes(10 * MINUTE)];
  passes(MINUTE);
  for (const { studio: { disk } } of [attic, studio]) disk.files.set(DOUBTS, JSON.stringify({ form: 1, pages: [{ page: at.own.page, checked: at.clock.now(), differed: [{ print: `1:${'0'.repeat(64)}`, since, until }] }] }));
  const told = async ({ types }: typeof attic) => { const { code, says } = await types('answers', '--since', '2020-01-01T00:00Z', '--json'); assert.equal(code, 0, says); return (JSON.parse(says) as Given).answers.map(({ mark, here }) => [mark, here!.why, here!.doubt]); };
  assert.deepEqual(await told(attic), [[`${item}/1`, null, null], ['W1', null, null]]);
  assert.deepEqual(await told(studio), [[`${item}/1`, 'page-differs', ELSEWHERE], ['W1', 'page-differs', ELSEWHERE]]);
  const { code, says } = await attic.types('show', 'W1');
  assert.deepEqual([code, /The signature is that of Hanna Wilk/.test(says)], [1, true], says);
  assert.deepEqual((await attic.types('show', item)).code, 0);
  const files = attic.studio.disk.files;
  files.set(KEYS, `${files.get(KEYS)}${writeKey({ kind: 'ended', at: at.clock.now(), key: at.own.keys[0]!.made.id, ended: { words: 'I lost it.', at: at.clock.now(), on: 'Attic' } })}\n`);
  assert.deepEqual(await told(attic), [[`${item}/1`, null, null], ['W1', null, null]], 'also when its key ends');
});

test('an answer under a wording that this computer never asked is held against the hour of that number', async () => {
  const { at, page, item, files, gets, now } = await program({ answered: false });
  const ASKED = '~/.config/front-desk/asked.jsonl';
  await at.pass(HOUR);
  const since = now();
  await at.pass(10 * MINUTE);
  const until = now();
  /** Signed long after the page was right, as far as anybody can tell from the answer. */
  at.clock.set(new Date(Date.parse(until) + 5 * HOUR).toISOString());
  await answers(at, page, item, '30 days');
  files.set(ASKED, files.get(ASKED)!.replace(/"print":"1:[\da-f]{64}"/, `"print":"1:${'0'.repeat(64)}"`));
  files.set(DOUBTS, JSON.stringify({ form: 1, pages: [{ page: at.own.page, checked: now(), differed: [{ print: `1:${'0'.repeat(64)}`, since, until }] }] }));
  await at.pass(GONE_OUT);
  const { here } = (await gets()).answers[0]!;
  assert.deepEqual([here!.why, here!.doubt], ['not-as-asked', { why: 'page-differs', since, until }]);
});

test('an answer that this computer had found good stays good after a change of address, unless the page differed then, and one that it had not is of a page that is none of ours', async () => {
  const { studio, at, gets, files, now } = await program();
  const DAY = 24 * HOUR;
  const known = files.get(DOUBTS);
  studio.writes({ ...JSON.parse(files.get('~/.config/front-desk/computer.json')!), pages: ['https://desk.hanna.example:9443'] });
  const why = async () => (await gets()).answers[0]!.here!.why;
  const looked = (...differed: object[]) => { files.set(DOUBTS, JSON.stringify({ form: 1, pages: [{ page: 'https://desk.hanna.example:9443', checked: now(), differed: [] }, ...differed.length ? [{ page: at.own.page, checked: null, differed }] : []] })); };
  assert.equal(await why(), null, String(known));
  at.clock.set(new Date(Date.parse(now()) + DAY).toISOString());
  looked();
  const { here } = (await gets()).answers[0]!;
  assert.deepEqual(here, { why: null, ...NONE, strength: 'session', page: at.own.page });
  looked({ print: `1:${'0'.repeat(64)}`, since: new Date(Date.parse(now()) - DAY - HOUR).toISOString(), until: new Date(Date.parse(now()) - DAY + HOUR).toISOString() });
  assert.equal(await why(), 'page-differs');
  looked();
  const ASKED = '~/.config/front-desk/asked.jsonl';
  files.set(ASKED, files.get(ASKED)!.split('\n').filter((line) => !line.includes('"good"')).join('\n'));
  assert.equal(await why(), 'no-keys');
});
