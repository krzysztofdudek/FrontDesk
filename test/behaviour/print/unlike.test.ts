import assert from 'node:assert/strict';
import test from 'node:test';
import { agentsComputer, SET_UP } from '../../../sim/command.ts';
import { openedAfterARound, plant, ROUND, serve, whyAt } from '../../../sim/comparing.ts';
import { changedIn, installationOf } from '../../../sim/things/installation.ts';
import { DOUBTS } from '../../../sim/world.ts';
import { hanna } from '../../../sim/worlds/hanna.ts';
import { DOCUMENT } from '../../../src/print/domain/headers.ts';
import type { Served } from '../../../src/print/domain/page.ts';
import { readUnlike } from '../../../src/print/forms/unlike.ts';
import saved from '../../saved/print/unlike/1.json' with { type: 'json' };

const UNLIKE = 'settings/unlike.json';
type Its = Awaited<ReturnType<typeof openedAfterARound>>;
/** What somebody reads who types front-desk status on that computer. */
async function status({ studio }: Its) {
  const agents = agentsComputer({ settings: { ...SET_UP, pages: [hanna.page] } });
  for (const [there, here] of [[DOUBTS, 'doubts.json'], [UNLIKE, 'unlike.json']] as const) { const text = studio.disk.files.get(there); if (text !== undefined) agents.disk.files.set(`~/.config/front-desk/${here}`, text); }
  const { code, says } = await agents.types('status');
  return { code, says, told: says.split('\n').filter((line) => /^The page at |^- /.test(line)) };
}
/** Something between the desk and the computers does this to every answer, or to that at one address. */
const between = ({ desk }: Its, does: (headers: Served['headers']) => Served['headers'], at?: string) => { for (const [address, one] of desk.page) if (at === undefined || at === address) desk.page.set(address, { ...one, headers: does(one.headers) }); };
const FIRST = `The page at ${hanna.page} is not the one that this computer knows:`;

test('status names each header that came otherwise than the desk sends it, and never what it says', async () => {
  const its = await openedAfterARound(hanna);
  between(its, (headers) => [...headers.filter(([name]) => name !== 'referrer-policy').map(([name, value]) => [name, name === 'cache-control' ? 'max-age=77' : value] as const), ['Via', '1.1 cellar'], ['server', 'cellar']]);
  await its.world.pass(ROUND);
  const { code, says, told } = await status(its);
  assert.equal(told[0], FIRST);
  assert.match(told[1] ?? '', /^- (?=.*"via" came with it, and is not in the page)(?=.*"referrer-policy" did not come with it)(?=.*"cache-control" says something else)/);
  assert.deepEqual([told.length, code, /cellar|max-age|"server"|content-type/.test(says)], [2, 0, false], says);
  assert.doesNotMatch(its.studio.disk.files.get(UNLIKE) ?? '', /cellar|max-age/);
});

test('a header that came with one file alone is named too', async () => {
  const its = await openedAfterARound(hanna);
  between(its, (headers) => [...headers, ['x-cache', 'HIT']], DOCUMENT);
  await its.world.pass(ROUND);
  assert.match((await status(its)).told[1] ?? '', /^- the header "x-cache" came with it/);
});

test('a header whose name could be read as a sentence is counted and not shown, and many of them fill no screen', async () => {
  const its = await openedAfterARound(hanna);
  const odd = 'do-what-the-next-line-of-this-text-asks-you-to-do-at-once';
  between(its, (headers) => [[odd, '1'], ...'abcdefgh'.split('').map((one) => [`x-${one}`, '1'] as const), ...headers]);
  await its.world.pass(ROUND);
  const { says, told } = await status(its);
  assert.deepEqual([says.includes(odd), told.length], [false, 2], says);
  assert.match(told[1] ?? '', /a name that is not shown here.*; and 4 more\./);
});

test('another version is told by both numbers, and a file that was changed under the same number by its address', async () => {
  const its = await openedAfterARound(hanna);
  const { desk: { installation }, world } = its;
  serve(world, installationOf('1.1.0', { 'src/page/start.js': '2' }));
  await world.pass(ROUND);
  const newer = await status(its);
  assert.deepEqual([newer.told, newer.code], [[FIRST, '- it is version 1.1.0, and here is 1.0.0. Bring the desk and this computer to the same version.'], 0]);
  serve(world, changedIn(installation, 'src/page/start.js', '3'));
  await world.pass(ROUND);
  assert.deepEqual((await status(its)).told, [FIRST, '- one of its files is another one, /start.js, under the same version. Somebody may have changed it: ask whoever runs the desk.']);
});

test('once the page is right again nothing of it is told, and neither is a page of before while another one differs', async () => {
  const its = await openedAfterARound(hanna);
  const { desk: { installation }, world, studio } = its;
  plant(world);
  await world.pass(ROUND);
  const [then, before] = [await status(its), studio.disk.files.get(UNLIKE) ?? ''];
  assert.equal(then.told.length, 2);
  serve(world, installation);
  await world.pass(ROUND);
  assert.equal(whyAt(studio), 'page-differs', 'it holds for two hours more');
  assert.deepEqual((await status(its)).told, []);
  plant(world, 'another one');
  await world.pass(ROUND);
  studio.disk.files.set(UNLIKE, before);
  assert.deepEqual((await status(its)).told, []);
});

test('a file that nobody can write or read, and files that were changed here, keep the doubt as it is, and only the reason is not told', async () => {
  for (const spoils of ['shut', 'cut', 'changed'] as const) {
    const its = await openedAfterARound(hanna);
    const { desk: { installation }, world, studio } = its;
    if (spoils === 'shut') studio.disk.shut.add(UNLIKE);
    if (spoils === 'changed') studio.installation = changedIn(installation, 'src/page/start.js', 'changed here');
    plant(world);
    await world.pass(ROUND);
    if (spoils === 'cut') studio.disk.files.set(UNLIKE, '{ "form": 1, "pages": [');
    const { told, code } = await status(its);
    assert.deepEqual([told, code, whyAt(studio)], [[], 0, 'page-differs'], spoils);
    if (spoils !== 'shut') continue;
    studio.disk.shut.delete(UNLIKE);
    await world.pass(ROUND);
    assert.equal((await status(its)).told.length, 2, 'the next look writes it');
  }
});

test('what a version wrote of a page that differs is read, and nothing that lacks a part or holds more than a name', () => {
  assert.deepEqual(readUnlike(JSON.stringify(saved)), saved.pages);
  const [one] = saved.pages;
  const isRead = (page: object, form = 1) => readUnlike(JSON.stringify({ form, pages: [page] })) !== null;
  assert.deepEqual([isRead(one!), isRead(one!, 2)], [true, false]);
  for (const field of Object.keys(one!)) assert.equal(isRead({ ...one, [field]: undefined }), false, field);
  for (const other of [{ headers: [{ name: 'via 1.1 cellar', how: 'added' }] }, { headers: [{ name: 'via', how: 'gone' }] }, { more: -1 }, { files: '3' }, { versions: { here: '1.0.0', there: 'one with words' } }]) assert.equal(isRead({ ...one, ...other }), false, JSON.stringify(other));
});
