import assert from 'node:assert/strict';
import { readdir, stat } from 'node:fs/promises';
import test from 'node:test';
import { ADDRESS, callKey, computerKey, NETWORK, shipped } from '../driver/service.ts';
import saved from '../saved/people/desk/1.json' with { type: 'json' };
import people from '../saved/people/people/1-of-0.1.0.json' with { type: 'json' };

test('the shipped service of another computer fetches the whole desk over the network into its folder, and both computers say so', async (t) => {
  const { home, port, starts, written } = await shipped(t);
  const key = computerKey();
  const [first] = saved.computers;
  const settings = JSON.stringify({ ...saved, address: ADDRESS, network: NETWORK, port, computers: [...saved.computers.filter(({ name }) => name !== 'Studio'), { ...first, name: 'Studio', key: key.public }], copies: 'Studio' });
  await home.put('desk/desk.json', settings);
  const known = people.filter((one) => one.entry?.id === saved.people[0]?.keys[0]?.id || (typeof one.person === 'object' && one.person?.name === saved.people[0]?.name)).map((one) => `${JSON.stringify(one)}\n`).join('');
  await home.put('desk/people.jsonl', known);
  await home.put('desk/secrets/calls.json', callKey());
  const root = home.path('studio/copies/front-desk');
  await home.put('studio/copies/front-desk/whose.txt', 'Front Desk');
  await home.put('studio/.config/front-desk/key', key.file);
  await home.put('studio/.config/front-desk/computer.json', JSON.stringify({ form: 1, server: { address: ADDRESS, key_file: '~/.config/front-desk/key' }, name: 'Studio', network: NETWORK, pages: [ADDRESS], desk: saved.desk, area: first?.area, copies: '~/copies/front-desk' }));

  await starts('service', [home.path('desk')], { until: /is open at/ });
  /** It says its first line only later, so nobody waits for that one. */
  void starts('service', [], { on: 'studio' });
  await written('studio/.oma/front-desk/data/computer/copies.json', '"told": true');
  const [name, ...others] = (await readdir(root)).filter((one) => !['files', 'whose.txt'].includes(one));
  /** The desk is told of a try that failed too, and why it did stands only here. */
  const noted = await home.text('studio/.oma/front-desk/data/computer/copies.json');
  assert.deepEqual([others, /^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d\.\d{3}Z$/.test(name ?? '')], [[], true], `${name}\n${noted}`);
  assert.deepEqual((await readdir(`${root}/${name}`)).toSorted(), ['answers.jsonl', 'copy.json', 'desk.json', 'people.jsonl', 'questions.jsonl', 'talk.jsonl']);
  for (const part of ['desk.json', 'people.jsonl']) assert.equal(await home.text(`studio/copies/front-desk/${name}/${part}`), await home.text(`desk/${part}`), part);
  if (process.platform !== 'win32') assert.deepEqual([(await stat(`${root}/${name}`)).mode & 0o777, (await stat(`${root}/${name}/copy.json`)).mode & 0o777], [0o700, 0o600]);

  const types = async (on: string) => { const one = await starts('front-desk', ['status'], { on }); await one.ended; return one.said(); };
  assert.match(await types('studio'), /This computer keeps 1 copy of the desk "attic" in ~\/copies\/front-desk\. The last one is of .* UTC and was read back whole\./);
  assert.match(String(await home.text('desk/copied.json')), /"held": ?true.*"where": ?"Studio:~\/copies\/front-desk"/s);
});
