import assert from 'node:assert/strict';
import test from 'node:test';
import type { OpenHouse } from '../../../sim/house.ts';
import { answers, GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { consent, decision, steps } from '../../../sim/worlds/agents-ask.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import * as before from '../../saved/programs/0.1.7.mjs';

/** No two signatures of one key are the same, though they are under the same text. */
const unsigned = (text: string) => text.replaceAll(/"signature":"[\w-]+"/g, '"signature":"one"');
/** A day at a desk with each call that says something of an answer, and every byte that the desk gave to a computer. */
async function day(program?: Parameters<OpenHouse['own']['runs']>[0]) {
  const at = await house([], [], undefined, { answers: ['Studio'] });
  if (program) { at.own.runs(program); await at.own.start(); }
  const its = await studioIn(at);
  const { types, asks } = its;
  const page = await at.browser('Hanna Wilk');
  const [plain, mail, back, , waits] = [await asks(decision()), await asks(consent()), await asks(decision({ text: 'How long can a shop send things back?' })), await asks(steps()), await asks(decision({ text: 'How long, at night?' }))];
  await answers(at, page, plain, '30 days', 'Not on Sundays.');
  await answers(at, page, mail, 'Sign with your face and send');
  await answers(at, page, back, '14 days');
  await at.pass(GONE_OUT);
  for (const words of [['show', plain], ['show', mail], ['show', waits], ['find', 'things'], ['list'], ['answers', '--since', '2026-12-01T00:00:00.000Z', '--json'], ['use', mail, '--for', 'the mail', '--text', 'mail.txt'], ['done', mail], ['reply', plain, 'It is out.'], ['show', mail], ['withdraw', waits, '--why', 'It is settled.'], ['answers', '--since', '2026-12-01T00:00:00.000Z', '--json'], ['status']]) await types(...words);
  await at.pass(SOON);
  return at.own.heard.filter(({ door }) => door.startsWith('computer')).map(({ asked, reply }) => unsigned(`${new TextDecoder().decode(asked)}\n${new TextDecoder().decode(reply.bytes)}`));
}

test('a desk that never went back to a copy sends every computer the bytes that the version before sent, letter for letter', async () => {
  const [now, then] = [await day(), await day(before.desk as never)];
  const calls = new Set(now.map((one) => one.split('\n')).filter(([, reply]) => reply!.includes('"ok":true')).map(([asked]) => (JSON.parse(asked!) as { do: string }).do));
  for (const name of ['round', 'letter', 'show', 'find', 'answers', 'use', 'done']) assert.ok(calls.has(name), name);
  assert.deepEqual(now, then);
  assert.ok(!now.some((one) => one.includes('went_back')));
});
