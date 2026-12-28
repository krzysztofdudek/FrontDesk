import assert from 'node:assert/strict';
import test from 'node:test';
import { answers, GONE_OUT, SOON } from '../../../sim/studio.ts';
import { consent, decision } from '../../../sim/worlds/agents-ask.ts';
import { copiedHouse, type CopiedHouse } from '../../../sim/worlds/gone-back.ts';

const SEND = 'Sign with your face and send';
const [MINUTE, DAY] = [60_000, 86_400_000];
const FILES = '~/.config/front-desk';
/** The copier looks this often. */
const LOOKS = 10 * MINUTE;
const hers = (one: CopiedHouse) => one.studio.digits.slice(0, 4);
const usesMail = ['--for', 'the mail', '--text', 'mail.txt'];
const backIn = (got: readonly string[]) => got.filter((text) => text.startsWith('[front-desk back]'));
const about = (got: readonly string[], item: string) => got.filter((text) => text.startsWith(`[front-desk ${item}/`));
const setOn = (one: Pick<CopiedHouse, 'at'>, ms: number) => one.at.clock.set(new Date(Date.parse(one.at.clock.now()) + ms).toISOString());

/** The desk goes back on a new computer, and whoever sits at the page opens it again. */
async function goesBack(one: CopiedHouse, called?: string) {
  const attic = one.dies(called);
  const { code, says } = await attic.goesBack('--keys', hers(one));
  assert.equal(code, 0, says);
  await attic.starts();
  await one.page.reload();
  return { attic, says };
}

/** `caught` runs so that the copier makes its next copy in the ten seconds after it. */
async function copiesAmid(one: CopiedHouse, before: () => Promise<unknown>, caught: () => Promise<unknown>) {
  const { at, studio: { studio: { desk } } } = one;
  let looked = 0;
  const behind = desk.takes;
  desk.takes = async (heard) => { if ((JSON.parse(new TextDecoder().decode(heard.body)) as { do?: string }).do === 'copy') looked = at.clock.passed(); return behind(heard); };
  await one.copies();
  setOn(one, DAY - 3 * LOOKS);
  await before();
  const next = looked + LOOKS * Math.ceil((at.clock.passed() - looked + MINUTE) / LOOKS);
  setOn(one, 3 * LOOKS);
  await at.pass(next - at.clock.passed() - 2 * SOON);
  await caught();
  await at.pass(next - at.clock.passed());
  assert.equal(looked, next, 'the copy was made in the ten seconds');
  await at.pass(1000);
}

test('an answer that was in its ten seconds, on its way, begun or in the thread in doubt at the copy is taken back, and its question is asked again', async () => {
  const one = await copiedHouse();
  const { studio, attic, at, page } = one;
  const { threads, disk } = studio.studio;
  const asks = (text: string) => studio.asks(decision({ text }));
  const item = { doubt: await asks('In doubt?'), begun: await asks('Begun?'), waits: await attic.asks(decision({ text: 'On its way?' })), kept: await asks('In its ten seconds?'), arrived: await asks('Arrived?'), mail: await studio.asks(consent()) };
  await one.answers(item.arrived, '30 days');
  const doubts = `${FILES}/doubts.json`;
  await copiesAmid(one, async () => {
    const right = disk.files.get(doubts)!;
    disk.files.set(doubts, JSON.stringify({ form: 1, pages: [{ page: at.own.page, checked: at.clock.now(), differed: [{ print: `1:${'0'.repeat(64)}`, since: at.clock.now(), until: null }] }] }));
    await one.answers(item.doubt, '30 days');
    disk.files.set(doubts, right);
    /** The thread takes a letter and nobody can look into it after that. */
    threads.next = 'drops';
    await one.answers(item.begun, '30 days');
    threads.silent = true;
    attic.studio.desk.takes = async () => null;
    await one.answers(item.waits, '30 days');
    await one.answers(item.mail, SEND);
  }, () => answers(at, page, item.kept, '30 days'));
  threads.silent = false;
  const before = threads.all[0]!.got.length;
  const back = await goesBack(one);
  const taken = [item.doubt, item.begun, item.waits, item.kept].toSorted();
  assert.ok(back.says.includes(`5 answers had not reached their agent, and are taken back: ${[...taken, item.mail].toSorted().join(', ')}.`), back.says);
  /** One that its thread was told of gets a letter that takes it back, and any other leaves without a word. */
  const ids = new Map((back.attic.linesOf('answers')).filter(({ kind }) => kind === 'given').map((line) => [line['answer'].id, line['answer'].text.item]));
  const said = Object.fromEntries(back.attic.linesOf('answers').filter(({ kind }) => kind === 'back').map(({ id, n }) => [ids.get(id), n !== null]));
  assert.deepEqual(said, { [item.doubt]: true, [item.begun]: true, [item.waits]: false, [item.kept]: false, [item.mail]: false });
  await one.soon();
  /** Those that can be undone wait again, with the amber line, and a consent never. */
  assert.deepEqual((page.state.given.waits as { item: string }[]).map(({ item: its }) => its).toSorted(), taken);
  const got = threads.all[0]!.got.slice(before);
  for (const its of [item.doubt, item.begun]) assert.match(about(got, its)[0] ?? got.join('\n---\n'), /^\[front-desk \d+\/\d+\] /);
  assert.deepEqual(about(got, item.kept), [], 'its thread never heard of that one');
  assert.equal(about(got, item.arrived).length, 0);
  for (const its of taken) await one.answers(its, '14 days');
  const { code, says } = await studio.types('use', item.kept, '--for', 'the days', '--pick', 'B');
  assert.equal(code, 0, says);
  studio.studio.disk.files.set('~/work/mail.txt', consent().agree!.text);
  assert.equal((await studio.types('use', item.mail, ...usesMail)).code, 1);
});

test('a yes that somebody was about to change at the copy is over with that change, for it would hold again when the change is taken back', async () => {
  const one = await copiedHouse();
  const { studio, at, page } = one;
  const item = await studio.asks(consent());
  await one.answers(item, SEND);
  await copiesAmid(one, async () => {}, async () => {
    await at.pass(SOON);
    await page.sight(true);
    await page.press(page.buttons().find((its) => its.act === 'change')!);
    page.scrollToEnd();
    await page.press('Do not send it');
  });
  const { attic, says } = await goesBack(one);
  assert.ok(says.includes(`1 answer had not reached its agent, and is taken back: ${item}.`) && says.includes(`1 answer orders an act and was not used: ${item}.`), says);
  assert.deepEqual(attic.linesOf('answers').map(({ kind }) => kind).slice(-4), ['went-back', 'back', 'used', 'done']);
  studio.studio.disk.files.set('~/work/mail.txt', consent().agree!.text);
  for (const words of [['use', item, ...usesMail], ['use', `${item}/1`, ...usesMail], ['show', item]]) assert.equal((await studio.types(...words)).code, 1, words.join(' '));
});

test('each thread hears once what the desk has lost of it, also after its carrier starts anew, and later when nobody could look into it', async () => {
  const one = await copiedHouse();
  const { studio, attic, mill, at } = one;
  const { threads, disk } = studio.studio;
  disk.files.set('~/work/mail.txt', consent().agree!.text);
  const kept = await studio.asks(consent({ text: 'Asked before?' }));
  await one.answers(kept, SEND);
  await one.copies();
  assert.equal((await studio.types('use', kept, ...usesMail)).code, 0);
  const lost = await studio.asks(decision({ text: 'Asked after?' }));
  await one.answers(lost, '30 days');
  await one.soon();
  threads.silent = true;
  await goesBack(one);
  await one.soon();
  assert.equal(backIn(studio.thread.got).length, 0);
  threads.silent = false;
  await at.pass(MINUTE + SOON);
  const [letter, ...more] = backIn(studio.thread.got);
  assert.equal(more.length, 0);
  assert.deepEqual(letter?.split('\n').slice(1, -1), [`${kept}/1, an answer, used here for "the mail"`, `${lost}, a question`, `${lost}/1, an answer`], letter);
  assert.match(letter!, /^\[front-desk back\] Look first\. At 2026-12-24 \d\d:\d\d UTC the desk went back to its copy of 2026-12-24 05:07 UTC\. It has lost what this thread had since:\n/);
  assert.equal(letter!.split('\n').at(-1), 'The answers still stand in this thread. Before you do what cannot be undone, look whether it was done already, then ask anew. front-desk list shows what waits: take back what you need no more.');
  await studio.studio.carries();
  await at.pass(10 * MINUTE);
  assert.equal(backIn(studio.thread.got).length, 1);
  /** Nobody noted that it was told, and the thread itself says so. */
  const noted = JSON.parse(disk.files.get(`${FILES}/went-back.json`)!) as { told: unknown[] };
  assert.equal(noted.told.length, 1);
  disk.files.set(`${FILES}/went-back.json`, JSON.stringify({ ...noted, told: [] }));
  await studio.studio.carries();
  await one.soon();
  assert.equal(backIn(studio.thread.got).length, 1);
  assert.deepEqual([attic, mill].map((its) => backIn(its.thread.got).length), [0, 0], 'they lost nothing');
});

test('what was asked outside every thread is told once by list, and only to whoever types it there', async () => {
  const one = await copiedHouse();
  const { disk } = one.studio.studio;
  await one.copies();
  const item = await one.studio.asks(decision());
  /** Whoever asked it sat before a terminal and in no thread. */
  disk.files.set(`${FILES}/asked.jsonl`, disk.files.get(`${FILES}/asked.jsonl`)!.replaceAll(/"thread":\{[^}]*\}/g, '"thread":null'));
  await goesBack(one);
  await one.soon();
  assert.equal(backIn(one.studio.thread.got).length, 0);
  assert.ok(!(await one.studio.types('list', '--all')).says.includes('It has lost'), 'typed in a thread');
  const told = async () => (await one.studio.studio.typesOutside('list', '--all')).says!.includes(`${item}, a question`);
  assert.deepEqual([await told(), await told()], [true, false]);
});

test('a question whose asker never heard its number is asked again after the return, and gets one that nobody has heard', async () => {
  const one = await copiedHouse();
  const { studio } = one;
  const known = await studio.asks(decision({ text: 'Asked and heard?' }));
  const desk = studio.studio.desk;
  const behind = desk.takes;
  const deaf = () => { desk.takes = async (heard) => { const came = await behind(heard); return (JSON.parse(new TextDecoder().decode(heard.body)) as { do: string }).do === 'ask' ? null : came; }; };
  deaf();
  await assert.rejects(studio.asks(decision({ text: 'Asked before the copy, and nobody heard?' })));
  desk.takes = behind;
  await one.copies();
  deaf();
  await assert.rejects(studio.asks(decision({ text: 'Asked after it, and nobody heard?' })));
  desk.takes = behind;
  await goesBack(one);
  await one.soon();
  const [first, second] = [await studio.asks(decision({ text: 'Asked before the copy, and nobody heard?' })), await studio.asks(decision({ text: 'Asked after it, and nobody heard?' }))];
  /** The first still waits, so it is the same one. */
  assert.equal(Number(first), Number(known) + 1);
  assert.ok(Number(second) > Number(known) + 1000, second);
  await one.answers(second, '30 days');
  const { code, says } = await studio.types('use', second, '--for', 'the days', '--pick', 'A');
  assert.equal(code, 0, says);
});

/** `last` of the copy is the highest number of any area, so each of the two has to be the one that listens. */
for (const [listens, other] of [['mill', 'studio'], ['studio', 'mill']] as const) test(`the computer of another area hears of the return nothing that tells how much this one has asked: ${listens} listens`, async () => {
  const hears = async (asked: number) => {
    const one = await copiedHouse();
    for (let n = 0; n < asked; n += 1) await one[other].asks(decision({ text: `Question ${n}?` }));
    const theirs = await one[listens].asks(decision({ text: 'How many tables?' }));
    await one.copies();
    const from = one.at.own.heard.length;
    await goesBack(one);
    await one.soon();
    const next = await one[listens].asks(decision({ text: 'How many chairs?' }));
    for (const words of [['show', theirs], ['show', next], ['list', '--all'], ['find', 'tables'], ['status'], ['show', other === 'mill' ? '90001' : '1001'], ['answers', '--since', '2026-12-01T00:00:00.000Z', '--json']]) await one[listens].types(...words);
    const key = one.at.own.heard.at(-1)!.to;
    return { next, bytes: one.at.own.heard.slice(from).filter(({ to }) => to === key).map(({ door, reply }) => [door, new TextDecoder().decode(reply.bytes).replaceAll(/\d\d:\d\d:\d\d\.\d{3}Z|"signature":"[\w-]+"/g, '')]) };
  };
  const [few, many] = [await hears(1), await hears(7)];
  assert.ok(few.bytes.length > 7);
  assert.deepEqual(many, few);
});
