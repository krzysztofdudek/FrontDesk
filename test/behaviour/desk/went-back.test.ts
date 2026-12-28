import assert from 'node:assert/strict';
import test from 'node:test';
import { answers, GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { consent, decision, steps } from '../../../sim/worlds/agents-ask.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';

/** A day at a desk with each call that says something of an answer, and every byte that the desk gave to a computer. */
async function day() {
  const at = await house([], [], undefined, { answers: ['Studio'] });
  const its = await studioIn(at);
  const { types, asks } = its;
  const page = await at.browser('Hanna Wilk');
  const [plain, mail, back, , waits] = [await asks(decision()), await asks(consent()), await asks(decision({ text: 'How long can a shop send things back?' })), await asks(steps()), await asks(decision({ text: 'How long, at night?' }))];
  await answers(at, page, plain, '30 days', 'Not on Sundays.');
  await answers(at, page, mail, 'Agree and send');
  await answers(at, page, back, '14 days');
  await at.pass(GONE_OUT);
  for (const words of [['show', plain], ['show', mail], ['show', waits], ['find', 'things'], ['list'], ['answers', '--since', '2026-12-01T00:00:00.000Z', '--json'], ['use', mail, '--for', 'the mail', '--text', 'mail.txt'], ['done', mail], ['reply', plain, 'It is out.'], ['show', mail], ['withdraw', waits, '--why', 'It is settled.'], ['answers', '--since', '2026-12-01T00:00:00.000Z', '--json'], ['status']]) await types(...words);
  await at.pass(SOON);
  return at.own.heard.filter(({ door }) => door.startsWith('computer')).map(({ asked, reply }) => (`${new TextDecoder().decode(asked)}\n${new TextDecoder().decode(reply.bytes)}`));
}

test('a desk that never went back to a copy says nothing of a return to any computer', async () => {
  const now = await day();
  const calls = new Set(now.map((one) => one.split('\n')).filter(([, reply]) => reply!.includes('"ok":true')).map(([asked]) => (JSON.parse(asked!) as { do: string }).do));
  for (const name of ['round', 'letter', 'show', 'find', 'answers', 'use', 'done']) assert.ok(calls.has(name), name);
  assert.ok(!now.some((one) => one.includes('went_back')));
});
