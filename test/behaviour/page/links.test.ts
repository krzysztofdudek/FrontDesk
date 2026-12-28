import assert from 'node:assert/strict';
import test from 'node:test';
import { house } from '../../../sim/worlds/hanna-house.ts';

const [SOON, MINUTE] = [20_000, 60_000];
const ROW = { id: 'thread-returns', title: 'Returns portal • Lead', group: { id: 'group-shop', name: 'Shop' }, project: 'Returns portal', lead: true, child: false, closed: false, working: null, asks: false, talked: null };

async function opens() {
  const at = await house(['returns']);
  const studio = at.own.computer('Studio');
  studio.talks = { environment: 'environment-studio', list: null };
  await studio.round(at.clock.now());
  await studio.call('threads', { list: 'open', rows: [ROW] });
  const page = await at.browser('Hanna Wilk', 'computer');
  await at.pass(SOON);
  return { at, studio, page };
}
async function follows(world: Awaited<ReturnType<typeof opens>>, link: string) {
  world.page.event({ what: 'called', item: link });
  await world.at.pass(SOON);
}

test('a link to a question opens it, and one to a number that is not there says so', async () => {
  const world = await opens();
  await follows(world, '121');
  assert.equal(world.page.state.open.id, '121');
  await follows(world, '9999');
  assert.ok(world.page.says('This question is not here.'), JSON.stringify(world.page.lines()));
});

test('a link to what was sent opens it', async () => {
  const world = await opens();
  await follows(world, '#sent');
  assert.equal(world.page.state.place, 'sent');
  assert.ok(world.page.says('Nothing yet.'), JSON.stringify(world.page.lines()));
});

test('a link to a talk opens it by the name that T3 gave the computer, and says when the thread or the computer is not there', async () => {
  const world = await opens();
  await follows(world, '#agent/environment-studio/thread-returns');
  assert.deepEqual(world.page.state.agent, { on: 'Studio', thread: 'thread-returns' });
  assert.ok(world.page.says(ROW.title));
  await follows(world, '#agent/environment-studio/thread-nothing');
  assert.ok(world.page.says('This thread is not here.'), JSON.stringify(world.page.lines()));
  await follows(world, '#agent/environment-elsewhere/thread-returns');
  assert.ok(world.page.says('Looking for this agent'), JSON.stringify(world.page.lines()));
  await world.at.pass(2 * MINUTE);
  assert.ok(world.page.says('This agent is not here.'), JSON.stringify(world.page.lines()));
});

test('a link whose parts could be no id says at once that the agent is not here, and asks the desk nothing', async () => {
  const world = await opens();
  for (const link of [`#agent/${'e'.repeat(201)}/thread-returns`, `#agent/environment-studio/${'t'.repeat(201)}`, '#agent/environment-studio/%20', '#agent/environment-studio', '#agent//thread-returns']) {
    world.page.event({ what: 'called', item: link });
    assert.ok(world.page.says('This agent is not here.'), link);
    assert.deepEqual([world.page.state.linked, world.page.state.agent], [null, null], link);
  }
});

test('the looking for an agent ends with Escape and with a touched notification', async () => {
  for (const goes of [(world: Awaited<ReturnType<typeof opens>>) => world.page.event({ what: 'key', key: 'Escape' }), (world: Awaited<ReturnType<typeof opens>>) => world.page.touchCall('121')]) {
    const world = await opens();
    world.page.event({ what: 'called', item: '#agent/environment-elsewhere/thread-returns' });
    await goes(world);
    await world.at.pass(2 * MINUTE);
    assert.equal(world.page.state.linked, null);
    assert.ok(!world.page.says('this agent') && !world.page.says('This agent'), JSON.stringify(world.page.lines()));
  }
});

test('a link to a question that an answer which was not taken keeps out of the list opens it as it stands', async () => {
  const { at, page } = await opens();
  const asked = page.state.given.waits.find(({ item }: { item: string }) => item === '121');
  const answer = (id: string) => ({ do: 'answer', id, about: null, instead: null, question: asked, pick: 1, words: null, files: [] });
  await page.asks('hand-in', answer('first-answer-of-two'));
  await page.asks('hand-in', answer('second-answer-of-two'));
  await page.asks('hand-in', { do: 'take-back', id: 'first-answer-of-two' });
  await at.pass(SOON);
  assert.ok(!page.state.given.waits.some(({ item }: { item: string }) => item === '121'));
  await page.touchCall('121');
  await at.pass(SOON);
  await at.pass(SOON);
  assert.deepEqual([page.state.open?.id, page.state.open?.end, page.state.place], ['121', null, 'home'], JSON.stringify(page.lines()));
  assert.ok(!page.says('This question is not here.'));
});
