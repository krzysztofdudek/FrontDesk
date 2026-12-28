import assert from 'node:assert/strict';
import test from 'node:test';
import { examplesIn, typedIn } from '../driver/folder.ts';
import { ADDRESS, computerKey, shipped } from '../driver/service.ts';
import { aroundNow, t3At } from '../driver/t3.ts';

const GUIDE = 'a-desk-of-your-own.md';
const DESK = '.oma/front-desk/data/desk';
const [SERVER, ALONE] = ['https://desk.hanna.example', 'http://localhost:4710'];
/** The lines with `front-desk setup` for one address, in the order of the guide: what stands there is typed, and only what every reader puts in is put in here. */
async function setupFor(address: string, own: { address: string; folder: string; key: string }) {
  const lines = (await typedIn(GUIDE)).filter(({ words }) => words[0] === 'front-desk' && words[1] === 'setup');
  const first = lines.findIndex(({ words }) => words.includes(address));
  const second = lines.findIndex(({ words }, n) => n > first && words.includes('--person'));
  assert.ok(first >= 0 && second > first, address);
  const filled = (text: string) => text.replaceAll(address, own.address).replace('~/.oma/front-desk/data/desk', own.folder).replace(/=B[\w-]+…@/, `=${own.key}@`);
  return [lines[first]!, lines[second]!].map(({ words, shows }) => ({ words: words.slice(1).map(filled), shows: shows.map(filled) }));
}
/** Every line that the guide prints under a command stands in what the command said. `…` is what every reader has otherwise. */
const isIn = (shown: readonly string[], said: string) => { for (const line of shown) assert.match(said, new RegExp(`^${line.split('…').map((part) => part.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('.*')}$`, 'm')); };

test('the lines of the guide for a server, typed in their order, open a desk that takes its question and talks with its coordinator', async (t) => {
  const { home, port, starts, written } = await shipped(t);
  const types = async (...words: readonly string[]) => { const one = await starts('front-desk', words); await one.ended; return one.said(); };
  const [computer, desk] = await setupFor(SERVER, { address: ADDRESS, folder: home.path(DESK), key: computerKey().public });
  await types(...computer!.words);
  isIn(desk!.shows.map((line) => line.replace('"desk" at', '"attic" at').replace('4600', `${port}`)), await types(...desk!.words, '--port', `${port}`));

  const [question, areas, coordinator] = await examplesIn(GUIDE) as [string, string, string];
  const adds = async (file: string, more: string) => { await home.put(file, JSON.stringify({ ...JSON.parse((await home.text(file))!), ...JSON.parse(`{${more}}`) })); };
  /** The guide has the thread on the other computer, and here is only this one. */
  await adds(`${DESK}/desk.json`, areas.replace('Laptop', 'Server'));
  const later = (await typedIn(GUIDE)).find(({ words }) => words.some((word) => word.startsWith('Studio=')))!;
  const [line, shows] = [later.words.slice(1).map((word) => word.replace('~/.oma/front-desk/data/desk', home.path(DESK)).replace(/=B[\w-]+…@/, `=${computerKey().public}@`)), later.shows];
  isIn(shows, await types(...line));
  await adds('.oma/front-desk/config/computer.json', coordinator);
  await home.put('.t3/userdata/settings.json', '{}');
  t3At(t, home.path('.t3/userdata/statev2.sqlite'), aroundNow()).thread('thread-home', 'All projects lead');

  const service = await starts('service', [home.path(DESK)], { until: /is open at|Nothing was started/ });
  assert.match(service.said(), /The desk "attic" is open at/);
  await home.put('hello.txt', 'Good morning.\n');
  await home.put('question.json', question);
  assert.match(await types('ask', home.path('question.json')), /^1\. Go on with what does not wait for it\./);
  /** Its first round is over. Here is no program t3, and that harms only the letters. */
  await written('.oma/front-desk/data/computer/letters.json', 'closed-threads');
  assert.match(await types('status'), /\nThe desk answers\.\n[\s\S]*\nThe page talks with the thread "All projects lead" on this computer\.\n/);
  assert.equal(await service.ends(), 0, service.said());
});

test('the lines of the guide for one computer alone, typed in their order, open a desk on localhost', async (t) => {
  const { home, port, starts } = await shipped(t);
  const [computer, desk] = await setupFor(ALONE, { address: `http://localhost:${port}`, folder: home.path(DESK), key: '' });
  for (const { words } of [computer!, desk!]) { const one = await starts('front-desk', words); assert.equal(await one.ended, 0, one.said()); }
  const service = await starts('service', [home.path(DESK)], { until: /is open at|Nothing was started/ });
  assert.match(service.said(), new RegExp(`The desk "Laptop" is open at http://localhost:${port}, on port ${port} of this computer\\.`));
  assert.equal(await service.ends(), 0, service.said());
});
