import assert from 'node:assert/strict';
import test from 'node:test';
import { ADDRESS, callKey, computerKey, NETWORK, shipped, taken } from '../driver/service.ts';
import { aroundNow, CAME, t3At } from '../driver/t3.ts';
import copied from '../saved/people/copied/1.json' with { type: 'json' };
import saved from '../saved/people/desk/1.json' with { type: 'json' };
import people from '../saved/people/people/1-of-0.1.0.json' with { type: 'json' };
import questions from '../saved/questions/questions/1.json' with { type: 'json' };

const standing = questions[0] as { question: { item: string } };

/** What an agent hands in, as `front-desk template decision` prints it. */
const ASKED = {
  kind: 'decision', project: 'Returns portal', short: 'How long to send things back', text: 'How long can a customer send things back?', context: 'The page says 14 days today.', details: 'The number stands in one place.', permanent: false,
  options: [{ choice: '30 days', leads: 'More time to decide.', recommended: 'Nine of ten come within 21 days.' }, { choice: '14 days', leads: 'Nothing changes.' }],
};

/** The coordinator of the first area in these settings. */
const LEAD = 'Returns portal • Lead';

test('the shipped service opens its desk, brings what was said to the coordinator into its talk, takes a question that is typed on a computer of its own, lets it do what the settings name it for, and nothing from anybody else', async (t) => {
  const { home, port, door, starts, written } = await shipped(t);
  const key = computerKey();
  const [attic, ...others] = saved.computers;
  await home.put('desk/desk.json', JSON.stringify({ ...saved, address: ADDRESS, network: NETWORK, port, computers: [{ ...attic, key: key.public }, ...others], areas: saved.areas.map((one) => one.name === 'Halden' ? { ...one, first: Number(standing.question.item) } : one), answers: ['Attic'], no_page_for: [], moves: [others[0]?.name], answers_from: '2026-12-01T00:00:00Z' }));
  await home.put('.config/front-desk/key', key.file);
  await home.put('.config/front-desk/computer.json', JSON.stringify({ form: 1, server: { address: ADDRESS, key_file: '~/.config/front-desk/key' }, name: 'Attic', network: NETWORK, pages: [ADDRESS], desk: saved.desk, area: 'Home', lasting: ' • Lead', coordinator: LEAD }));
  /** This desk has begun before, with the first key of its settings. The other one was added since. */
  const known = people.filter((one) => one.entry?.id === saved.people[0]?.keys[0]?.id || (typeof one.person === 'object' && one.person?.name === saved.people[0]?.name));
  await home.put('desk/people.jsonl', known.map((one) => `${JSON.stringify(one)}\n`).join(''));
  await home.put('desk/secrets/calls.json', callKey());
  /** A question of the first area has the number at which the row of the other one was written to begin. */
  await home.put('desk/questions.jsonl', `${JSON.stringify(standing)}\n`);
  await home.put('desk/copied.json', JSON.stringify({ ...copied, held: false }));
  /** The person typed to the coordinator in T3, before this service began. */
  await home.put('.t3/userdata/settings.json', '{}');
  const t3 = t3At(t, home.path('.t3/userdata/statev2.sqlite'), aroundNow());
  t3.thread('thread-home', LEAD);
  t3.run('run-1', 'thread-home', 'completed');
  t3.message('run-1', 'thread-home', 'user', `Is the label paid? The password: ${'hunter'}2hunter2`, CAME.typed, -2);
  t3.message('run-1', 'thread-home', 'assistant', 'It is paid.', {}, -1);
  const service = await starts('service', [home.path('desk')], { until: /"answers_from".* It can go\./ });
  assert.match(service.said(), /The desk "attic" is open at/);
  assert.match(service.said(), /desk\/desk\.json, line 1: the next number of "Halden" was given out in another area, so the desk takes no question there\./);
  for (const name of ['moves', 'answers_from']) assert.match(service.said(), new RegExp(`desk/desk\\.json, line 1: "${name}" is of an earlier version, and this one passes over it\\. It can go\\.`));

  /** Here is no T3, and whoever asks hears it before any answer is on its way. */
  await written('.oma/front-desk/data/computer/letters.json', 'closed-threads');
  assert.match(service.said(), /The files of this computer lie in ~\/\.oma\/front-desk\/config and ~\/\.oma\/front-desk\/data\/computer now\./);
  const status = await starts('front-desk', ['status']);
  assert.deepEqual([await status.ended, /The desk answers\.\nSince .* no answer comes into a thread of this computer: the service finds no program t3 on its path/.test(status.said())], [5, true], status.said());
  /** What became of the copy of this desk is said here too. */
  assert.match(status.said(), /The copy of this desk failed 2026-12-27 02:04 UTC\. .* should lie at "Studio:\/srv\/copies\/front-desk"/);

  /** What was said there stands at the desk, without the password. */
  await written('desk/talk.jsonl', 'It is paid.');
  const talk = await home.text('desk/talk.jsonl');
  assert.ok(talk?.includes('Is the label paid? The password: \u2588') && !talk.includes('hunter'), String(talk));

  await home.put('question.json', JSON.stringify(ASKED));
  const asked = await starts('front-desk', ['ask', home.path('question.json')]);
  assert.equal(await asked.ended, 0, asked.said());
  assert.match(asked.said(), /1001/);

  /** The settings let this computer fetch the answers of its area. */
  const fetched = await starts('front-desk', ['answers', '--since', '2026-01-01T00:00:00Z', '--json']);
  assert.deepEqual([await fetched.ended, fetched.said()], [0, '{"form":1,"answers":[],"keys":null,"more":false}\n']);

  assert.deepEqual([await door('/'), await door('/health'), await door('/nothing'), await door('/look', '{}'), await door('/look', '{}', { origin: ADDRESS }), await door('/computer', '{"do":"status"}')], [200, 200, 404, 404, 200, 404]);
  assert.equal(await service.ends(), 0, service.said());
});

test('a service that cannot begin says why in one line, and leaves nothing behind', async (t) => {
  const { home, port, starts } = await shipped(t);
  const settings = (more: object) => home.put('desk/desk.json', JSON.stringify({ ...saved, address: ADDRESS, network: NETWORK, port, ...more }));
  const left = async () => (await Promise.all(['people.jsonl', 'questions.jsonl', 'secrets/calls.json'].map((name) => home.text(`desk/${name}`)))).filter((one) => one !== null);
  await settings({ port: await taken(t) });
  const late = await starts('service', [home.path('desk')]);
  assert.deepEqual([await late.ended, await left()], [1, []], late.said());
  assert.match(late.said(), /^\S+ Port \d+ of this computer is taken by another program\. Nothing was started\.\n$/);
});
