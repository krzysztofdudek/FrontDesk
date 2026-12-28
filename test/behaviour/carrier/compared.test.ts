import assert from 'node:assert/strict';
import test from 'node:test';
import { answers, GONE_OUT, studioIn } from '../../../sim/studio.ts';
import { consent, decision } from '../../../sim/worlds/agents-ask.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';

const MINUTE = 60_000;
const DOUBTS = '~/.config/front-desk/doubts.json';
type Its = Awaited<ReturnType<typeof studioIn>>;
const ago = ({ at }: Its, minutes: number) => new Date(Date.parse(at.clock.now()) - minutes * MINUTE).toISOString();
const lies = (its: Its, what: object | string) => { its.studio.disk.files.set(DOUBTS, typeof what === 'string' ? what : JSON.stringify({ form: 1, pages: [], ...what })); };
const looked = (its: Its, page: string, checked: string | null) => ({ pages: [{ page, checked, differed: [] }] });
/** Every way in which this computer has no good look of its own that is fresh enough. */
const WAYS: readonly (readonly [string, (its: Its) => void])[] = [
  ['its carrier has never started', ({ studio }) => { studio.disk.files.delete(DOUBTS); }],
  ['the file is empty', (its) => { lies(its, ''); }],
  ['the file was cut in the middle', (its) => { lies(its, '{ "form": 1, "pages": ['); }],
  ['the file has a form of tomorrow', (its) => { lies(its, { ...looked(its, its.at.own.page, ago(its, 0)), form: 2 }); }],
  ['nobody can read the file', ({ studio }) => { studio.disk.blind.add(DOUBTS); }],
  ['its carrier has started and has not looked yet', (its) => { lies(its, looked(its, its.at.own.page, null)); }],
  ['the file names no page', (its) => { lies(its, {}); }],
  ['the file names another page', (its) => { lies(its, looked(its, 'https://other.example', ago(its, 0))); }],
  ['the last look is old', (its) => { lies(its, looked(its, its.at.own.page, ago(its, 61))); }],
  ['the last look is still to come', (its) => { lies(its, looked(its, its.at.own.page, ago(its, -61))); }],
  ['that nobody compares was said long ago', (its) => { lies(its, { alone: ago(its, 61) }); }],
  ['that nobody compares is said for an hour to come', (its) => { lies(its, { alone: ago(its, -61) }); }],
  ['that nobody compares is said beside a page', (its) => { lies(its, { alone: ago(its, 0), ...looked(its, its.at.own.page, null) }); }],
];
const [CONSENT, FINAL, ORDINARY] = [
  { question: consent(), button: 'Sign with your face and send', uses: ['--text', 'mail.txt'] },
  { question: decision({ permanent: true, permanent_says: 'The form is printed today.' }), button: '30 days', uses: ['--pick', 'A'] },
  { question: decision(), button: '30 days', uses: ['--pick', 'A'] },
];
/** Hanna has answered, and this is what the computer of the agent knows of the page. */
async function answered({ question, button, uses }: typeof CONSENT, knows: (its: Its) => void, wants: object = {}) {
  const at = await house([]);
  const its = await studioIn(at, { wants });
  const page = await at.browser('Hanna Wilk');
  const item = await its.asks(question);
  await answers(at, page, item, button);
  knows(its);
  await at.pass(GONE_OUT);
  return { ...its, page, item, letter: its.thread.got[0] ?? '', use: () => its.types('use', item, '--for', 'the mail to three carriers', ...uses), show: () => its.types('show', item) };
}
const LACKS = /(This computer has not checked the page yet|From .* UTC this computer could not check the page)\./;

for (const [name, asked] of [['a consent', CONSENT], ['an answer that cannot be undone', FINAL]] as const) test(`${name} is not acted on while its computer has not compared the page, whatever the reason`, async () => {
  for (const [way, knows] of WAYS) {
    const { letter, use, show } = await answered(asked, knows);
    assert.match(letter, new RegExp(`\\] Look first\\..*Not signed\\. ${LACKS.source}\nNothing may be done yet\\. Wait for a second letter\\.`, 's'), way);
    const [used, shown] = [await use(), await show()];
    assert.deepEqual([used.code, /^NOT YET\. /.test(used.says), LACKS.test(used.says)], [1, true, true], `${way}: ${used.says}`);
    assert.deepEqual([shown.code, LACKS.test(shown.says), /Do not act on it\./.test(shown.says)], [1, true, true], `${way}: ${shown.says}`);
  }
});

test('an ordinary answer goes on without a look at the page, and its letter says that it is not signed', async () => {
  for (const [way, knows] of WAYS) {
    const { letter } = await answered(ORDINARY, knows);
    assert.match(letter, new RegExp(`\nChosen: A, 30 days\nNot signed\\. ${LACKS.source}\nTo check it`), way);
    assert.doesNotMatch(letter, /Nothing may be done yet/, way);
  }
});

test('a computer whose settings name no network cannot compare the page, so no consent counts there', async () => {
  const { use, show, studio } = await answered(CONSENT, () => {}, { network: undefined });
  assert.equal(studio.disk.files.has(DOUBTS), false);
  assert.deepEqual([(await use()).code, LACKS.test((await show()).says)], [1, true]);
});

test('a consent counts where the page was found right, and where the carrier of a lone desk has just said that nobody compares', async () => {
  for (const knows of [() => {}, (its: Its) => { lies(its, { alone: ago(its, 0) }); }]) {
    const { use, letter } = await answered(CONSENT, knows);
    const { code, says } = await use();
    assert.deepEqual([code, /^YES\. /.test(says), /Not signed/.test(letter)], [0, true, false], says);
  }
});

test('a consent that came before the first look counts after it, and a second letter says so', async () => {
  const its = await answered(CONSENT, WAYS[0]![1]);
  assert.equal((await its.use()).code, 1);
  lies(its, looked(its, its.at.own.page, ago(its, 0)));
  await its.at.pass(MINUTE);
  assert.match(its.thread.got[1] ?? '', /The page was the real one/);
  assert.equal((await its.use()).code, 0);
});

test('the page says since when a computer without any look cannot vouch for it, and that hour stands still', async () => {
  const its = await answered(CONSENT, WAYS[0]![1]);
  await its.page.sight(true);
  const { doubt } = its.page.state.given;
  assert.equal(doubt.why, 'cannot-check');
  await its.at.pass(10 * MINUTE);
  await its.page.sight(true);
  assert.deepEqual(its.page.state.given.doubt, doubt);
});
