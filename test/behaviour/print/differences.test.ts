import assert from 'node:assert/strict';
import test from 'node:test';
import { openedAfterARound, pageAt, pagePrintOf, plant, PLANTED, ROUND, serve, whyAt } from '../../../sim/comparing.ts';
import { changedIn, installationOf } from '../../../sim/things/installation.ts';
import type { Computer } from '../../../sim/world.ts';
import { hanna } from '../../../sim/worlds/hanna.ts';
import { doubtOf } from '../../../src/print/domain/doubt.ts';
import { DOCUMENT, headersOf } from '../../../src/print/domain/headers.ts';
import { LIST, type Served } from '../../../src/print/domain/page.ts';

const [MINUTE, HOUR, DAY] = [60_000, 3_600_000, 86_400_000];

test('the page differs: one entry with the print that was seen, since the last good moment, whatever version it claims', async () => {
  for (const claims of [hanna.version, '9.9.9']) {
    const { world, desk, studio } = await openedAfterARound(hanna);
    const { checked } = pageAt(studio);
    serve(world, changedIn({ ...desk.installation, version: claims }, 'src/page/start.js', PLANTED));
    await world.pass(10 * MINUTE);
    assert.deepEqual(pageAt(studio), { page: hanna.page, checked, differed: [{ print: pagePrintOf(desk.installation, desk), since: checked, until: null }] });
    assert.match(pageAt(studio).differed[0]?.print as string, /^1:[0-9a-f]{64}$/);
    assert.equal(whyAt(studio), 'page-differs');
    assert.equal(doubtOf(pageAt(studio), new Date(Date.parse(checked as string) - 1).toISOString())?.why, 'cannot-check', 'what was signed before it is not in doubt for it');
  }
});

test('a changed header, and one that nobody knows, are found too', async () => {
  for (const headers of [headersOf(DOCUMENT, hanna.network).slice(1), [...headersOf(DOCUMENT, hanna.network), ['x-invented', '1'] as const]]) {
    const { world, desk, studio } = await openedAfterARound(hanna);
    desk.page.set(DOCUMENT, { ...desk.page.get(DOCUMENT) as NonNullable<ReturnType<typeof desk.page.get>>, headers });
    await world.pass(ROUND);
    assert.equal(whyAt(studio), 'page-differs');
  }
});

test('when the page is right again the entry gets its end, holds for two hours more, and stays until 30 more days with a look', async () => {
  const { world, desk, studio, attic } = await openedAfterARound(hanna);
  const good = desk.installation;
  plant(world);
  await world.pass(10 * MINUTE);
  serve(world, good);
  await world.pass(ROUND);
  const { until } = pageAt(studio).differed[0] ?? {};
  assert.ok(until);
  assert.ok(Date.parse(studio.clock.now()) - Date.parse(until) <= ROUND);
  await world.pass(Date.parse(until) + 2 * HOUR - Date.parse(studio.clock.now()));
  assert.equal(whyAt(studio), 'page-differs');
  await world.pass(1);
  assert.equal(whyAt(studio), null);
  /** The lid opens once a day for a look; a year without one counts for nothing. */
  const days = async (many: number, apart = DAY) => { for (let day = 0; day < many; day += 1) { studio.clock.closeLid(); attic.clock.closeLid(); await world.pass(apart); studio.clock.openLid(); await world.pass(ROUND); } };
  await days(1, 365 * DAY);
  await days(28);
  assert.deepEqual(pageAt(studio).differed.map((one) => one.until), [until]);
  await days(1);
  assert.deepEqual(pageAt(studio).differed, []);
});

test('the same change a second time is an entry of its own', async () => {
  const { world, desk, studio } = await openedAfterARound(hanna);
  const good = desk.installation;
  for (const _ of [1, 2]) { plant(world); await world.pass(ROUND); serve(world, good); await world.pass(ROUND); }
  const [first, second] = pageAt(studio).differed;
  assert.equal(first?.print, second?.print);
  assert.ok(first?.until && second && second.since >= first.until);
});

test('a page that is another one at every look fills no disk and stays in doubt', async () => {
  const { world, desk, studio } = await openedAfterARound(hanna);
  (world.computers['Attic'] as Computer).clock.closeLid();
  for (let look = 0; look < 130; look += 1) { plant(world, `${look}`); await world.pass(ROUND); }
  assert.equal(pageAt(studio).differed.length, 100);
  serve(world, installationOf(hanna.version));
  desk.start();
  await world.pass(ROUND);
  assert.ok(pageAt(studio).differed.every(({ until }) => until !== null));
  assert.equal(whyAt(studio), 'page-differs');
});

test('a page that answers for its list in two ways is a difference', async () => {
  const { world, desk, studio, attic } = await openedAfterARound(hanna);
  attic.clock.closeLid();
  const good = desk.page.get(LIST) as Served;
  const said = JSON.parse(new TextDecoder().decode(good.bytes));
  const twice = { ...good, bytes: new TextEncoder().encode(`${JSON.stringify({ ...said, files: [...said.files, LIST] })}\n`) };
  desk.page.set(LIST, twice);
  const answer = desk.answer;
  desk.answer = (address) => { const now = answer(address); if (address === LIST) desk.page.set(LIST, desk.page.get(LIST) === twice ? good : twice); return now; };
  await world.pass(ROUND);
  assert.equal(whyAt(studio), 'page-differs');
});
