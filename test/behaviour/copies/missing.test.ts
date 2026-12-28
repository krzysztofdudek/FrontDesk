import assert from 'node:assert/strict';
import test from 'node:test';
import { answerTo, byFinger, hand, waiting } from '../../../sim/past-the-page.ts';
import { decision, file } from '../../../sim/worlds/agents-ask.ts';
import { copiedDesk, HOUR, LOOKS, ROOT, type CopiedDesk } from '../../../sim/worlds/copied.ts';
import { sumOf } from '../../../src/shared/domain/sum.ts';
import { DAY } from '../../../src/shared/domain/moment.ts';

const SHOWN = (...names: string[]) => decision({ files: names.map((name) => file(name)) });
const lyingAt = (one: CopiedDesk) => new Set([...one.attics.files.keys()].filter((path) => /^files\/[\da-f]{64}\.0$/.test(path)).map((path) => path.slice(6, 70)));
/** The sums of the files that came to the desk with this. */
async function sumsOf(one: CopiedDesk, does: () => Promise<unknown>): Promise<string[]> { const before = lyingAt(one); await does(); return [...lyingAt(one)].filter((sum) => !before.has(sum)); }
const lose = (one: CopiedDesk, sum: string) => { const path = `files/${sum}.0`; const text = one.attics.files.get(path)!; one.attics.files.delete(path); return () => { one.attics.files.set(path, text); }; };
/** Attic was off for so long. It clears what is old an hour after it starts. */
async function daysLater(one: CopiedDesk, days: number) {
  one.at.clock.set(new Date(Date.parse(one.at.clock.now()) + days * DAY).toISOString());
  await one.at.own.start();
  await one.at.pass(HOUR + LOOKS);
}
const missing = (one: CopiedDesk) => (one.notes()!.missing ?? []).map(({ name, item }) => [name, item]);
const status = async (one: CopiedDesk) => { const { code, says } = await one.types('status'); return { code, lines: says.split('\n').filter((line) => /missing|These lines|This computer keeps|No copy of/.test(line)) }; };
/** Hanna answers this question on her computer. */
async function answers(one: CopiedDesk, item: string) {
  const page = await one.at.browser('Hanna Wilk', 'computer');
  await one.at.pass(12_000);
  await page.go(item);
  await page.press('30 days');
  page.close();
  await one.at.pass(12_000);
}

test('a file that is missing at the desk is named with its question and the copy that still has it, and status ends with 5 until it is back', async () => {
  const one = await copiedDesk();
  const [plan] = await sumsOf(one, () => one.asks('Home', SHOWN('plan.png')));
  await one.nextDay();
  const has = one.copies().at(-1)!.copy.at;
  assert.deepEqual([(await status(one)).code, missing(one)], [0, []]);
  const back = lose(one, plan!);
  const [list] = await sumsOf(one, () => one.asks('Halden', SHOWN('list.png')));
  lose(one, list!);
  await one.nextDay();
  assert.deepEqual([one.notes()!.why, one.copies().length, one.told()!.held], [null, 3, true], 'the copy counts all the same');
  const hour = `${has.slice(0, 16).replace('T', ' ')} UTC`;
  const { code, lines } = await status(one);
  assert.equal(code, 5);
  assert.match(lines[0]!, /^This computer keeps 3 copies/);
  assert.deepEqual(lines.slice(1), [
    `The file "plan.png" of question 1001 is missing on the computer of the desk. The copy of ${hour} still has it, until 14 newer ones lie here: copy what begins with ${plan} in ${ROOT}/files into the folder "files" of the desk.`,
    'The file "list.png" of question 90001 is missing on the computer of the desk. No copy here has it.',
    'These lines stay until a new copy finds each file at the desk again. One is made each day.',
  ]);
  /** The disk of Studio lost it too, so nothing is promised. */
  const path = `${ROOT}/files/${plan}.0`;
  const text = one.disk.files.get(path)!;
  one.disk.files.set(path, `#${text.slice(1)}`);
  assert.equal((await status(one)).lines.filter((line) => line.endsWith('No copy here has it.')).length, 2);
  one.disk.files.set(path, text);
  /** A try that fails takes nothing of it back. */
  one.meanwhile((what) => what !== 'copy');
  await one.nextDay();
  const failed = await status(one);
  assert.deepEqual([failed.code, failed.lines.length, /^No copy of/.test(failed.lines[0]!)], [5, 4, true]);
  one.meanwhile(null);
  back();
  await one.nextDay();
  assert.deepEqual(missing(one), [['list.png', 90001]]);
  lose(one, plan!);
  for (let day = 0; day < 13; day += 1) await one.nextDay();
  assert.equal((await status(one)).lines.filter((line) => line.includes('still has it')).length, 1, 'thirteen without it are newer');
  await one.nextDay();
  assert.deepEqual([(await status(one)).lines.filter((line) => line.includes('still has it')).length, one.at.own.failed], [0, []]);
});

test('what the desk threw away by its own rule is never missing, not even when a late word names it once more, and what it lost before that is', async () => {
  const one = await copiedDesk();
  await one.attic.ask(SHOWN('plan.png', 'more.png'), { project: 'Rezepte', thread: { id: 'thread-other', title: 'Another matter' } });
  const [open] = await sumsOf(one, () => one.asks('Home', decision({ text: 'Is there a second one?', files: [file('open.png')] })));
  await answers(one, '1001');
  await one.at.pass(LOOKS);
  await daysLater(one, 80);
  const [lost] = [...lyingAt(one)];
  const back = lose(one, lost!);
  await one.nextDay();
  assert.equal(missing(one).length, 1, 'ninety days are not over');
  back();
  await daysLater(one, 20);
  assert.deepEqual([[...lyingAt(one)], missing(one), one.notes()!.why], [[open], [], null]);
  /** Its agent says something more, and that wakes the question. */
  const mark = one.attic.got.map((letter) => letter.mark).find((its) => its.startsWith('1001/'))!;
  assert.equal((await one.attic.call('reply', { mark, words: 'It stands there now.' }, 'a-late-word-of-it'))!.ok, true);
  await one.nextDay();
  assert.deepEqual([lyingAt(one).size, missing(one), one.notes()!.why], [1, [], null]);
  /** Somebody asks with one of them anew, so it lies there again and counts again. */
  const [again] = await sumsOf(one, () => one.asks('Home', decision({ text: 'Is it still so?', files: [file('plan.png')] })));
  await one.nextDay();
  assert.deepEqual(missing(one), []);
  lose(one, again!);
  await one.nextDay();
  assert.equal(missing(one).length, 1);
  assert.equal(missing(one)[0]![0], 'plan.png');
});

test('a file that nobody has asked with yet is not missing, and neither is one whose question was changed to do without it', async () => {
  const one = await copiedDesk();
  const thread = { id: 'thread-other', title: 'Another matter' };
  const { item, print } = (await one.attic.ask(SHOWN('plan.png'), { project: 'Rezepte', thread }))!;
  assert.equal((await one.attic.call('change', { item: Number(item), print: String(print), thread, question: decision() }))!.ok, true);
  await daysLater(one, 1);
  assert.deepEqual([lyingAt(one).size, missing(one), one.notes()!.why], [0, [], null]);
  one.meanwhile(async (what) => { if (what === 'talk' || what === 'questions') { one.meanwhile(null); await one.asks('Home', SHOWN('new.png')); } });
  await one.nextDay();
  assert.deepEqual([missing(one), one.notes()!.why], [[], null]);
});

test('an answer that was refused as it came names files that nobody may ever have brought, and none of them is called missing', async () => {
  const one = await copiedDesk();
  const page = await one.at.browser('Hanna Wilk', 'computer');
  const thread = { id: 'thread-other', title: 'Another matter' };
  const { item, print } = (await one.attic.ask(SHOWN('plan.png'), { project: 'Rezepte', thread }))!;
  await one.at.pass(12_000);
  const never = { name: 'never.txt', type: 'text/plain', bytes: 5, sha256: sumOf('never'), says: null };
  const text = answerTo(one.at, page, String(item), { words: 'see the file', files: [never] });
  const handed = { do: 'answer', id: 'one', about: null, instead: null, question: waiting(page, String(item)), proof: { text, signed: await byFinger(one.at, page, text) } };
  assert.equal((await one.attic.call('change', { item: Number(item), print: String(print), thread, question: decision() }))!.ok, true);
  assert.deepEqual(await hand(page, handed), { done: null });
  page.close();
  await daysLater(one, 1);
  const refused = one.attics.files.get('desk/answers.jsonl')!;
  assert.ok(refused.includes('"kind":"refused"') && refused.includes(never.sha256), refused);
  assert.deepEqual([missing(one), one.notes()!.why], [[], null]);
});
