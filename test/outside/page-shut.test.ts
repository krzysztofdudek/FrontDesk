import assert from 'node:assert/strict';
import test from 'node:test';
import { ADDRESS, computerKey, NETWORK, shipped } from '../driver/service.ts';
import saved from '../saved/people/desk/1.json' with { type: 'json' };

const OPEN = /The desk "attic" is open at.*\n/;
const NO_LIST = (areas: string, file: string) => `The page opens for nobody: this desk has ${areas} areas, and ${file} does not say which computers must not see it. Write "no_page_for" with their addresses in the network, or [] when all may. Then start the desk again.`;
const NO_ADDRESS = 'The page did not open: the last call came without the address of its device, so nobody knows whether "no_page_for" names it. The web server in front of the desk has to write that address into X-Forwarded-For.';

test('the shipped programs say on the desk\'s computer and in the log of the service why the page stays shut, and on which computer of another area it opens too', async (t) => {
  const { home, port, door, starts, from } = await shipped(t);
  const [desks, mills] = [computerKey(), computerKey()];
  const settings = { ...saved, address: ADDRESS, network: NETWORK, port, computers: [{ name: 'Attic', key: desks.public, area: 'Home' }, { name: 'Mill', key: mills.public, area: 'Halden' }], confirms: [], answers: ['Attic'], alarms: ['Attic'], moves: ['Attic'] };
  const computer = (name: string, area: string) => JSON.stringify({ form: 1, server: { address: ADDRESS, key_file: '~/.config/front-desk/key' }, name, network: NETWORK, pages: [ADDRESS], desk: saved.desk, area });
  await home.put('desk/desk.json', JSON.stringify(settings));
  await home.put('.config/front-desk/key', desks.file);
  await home.put('.config/front-desk/computer.json', computer('Attic', 'Home'));
  await home.put('mill/.config/front-desk/key', mills.file);
  await home.put('mill/.config/front-desk/computer.json', computer('Mill', 'Halden'));
  const file = home.path('desk/desk.json');
  async function status() {
    const one = await starts('front-desk', ['status']);
    return { code: await one.ended, said: one.said() };
  }

  const shut = await starts('service', [home.path('desk')], { until: OPEN });
  assert.ok(shut.said().includes(NO_LIST('2', file)), shut.said());
  assert.equal(await door('/'), 404);
  const unlisted = await status();
  assert.equal(unlisted.code, 5, unlisted.said);
  assert.ok(unlisted.said.includes(NO_LIST('several', file)), unlisted.said);
  assert.equal(await shut.ends(), 0, shut.said());

  await home.put('desk/desk.json', JSON.stringify({ ...settings, no_page_for: ['192.0.2.31'] }));
  const listed = await starts('service', [home.path('desk')], { until: OPEN });
  assert.equal(await door('/'), 404);
  const blind = await status();
  assert.equal(blind.code, 5, blind.said);
  assert.ok(blind.said.includes(NO_ADDRESS), blind.said);
  assert.equal(await door('/', undefined, { 'x-forwarded-for': '192.0.2.7' }), 200);

  from.address = '192.0.2.40';
  await (await starts('front-desk', ['status'], { on: 'mill' })).ended;
  from.address = null;
  const told = await status();
  assert.ok(told.said.includes('The page opens on "Mill" (area "Halden") too: it calls from 192.0.2.40, and "no_page_for" does not name that address. Add it, unless Mill may see the page.'), told.said);
  assert.ok(!told.said.includes(NO_ADDRESS), told.said);
  assert.equal(told.code, 0, told.said);
  assert.equal(await listed.ends(), 0, listed.said());
  assert.ok(listed.said().includes(NO_ADDRESS), listed.said());

  await home.put('desk/desk.json', JSON.stringify({ ...settings, no_page_for: [] }));
  const open = await starts('service', [home.path('desk')], { until: OPEN });
  from.address = '192.0.2.40';
  await (await starts('front-desk', ['status'], { on: 'mill' })).ended;
  from.address = null;
  const quiet = await status();
  assert.ok(!quiet.said.includes('The page open'), quiet.said);
  assert.equal(quiet.code, 0, quiet.said);
  assert.equal(await open.ends(), 0, open.said());
});
