import assert from 'node:assert/strict';
import test from 'node:test';
import { printed } from '../../../src/questions/domain/question.ts';
import { agreesTo, answerText } from '../../../src/shared/both/text.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';
import { meIn, moment, waiting } from '../../../sim/past-the-page.ts';
import { answers, GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { consent, decision } from '../../../sim/worlds/agents-ask.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import * as before from '../../saved/programs/0.1.7.mjs';
import type { Program } from '../../../sim/command.ts';

const [MINUTE, HOUR, DAY] = [60_000, 3_600_000, 24 * 3_600_000];
const [DOUBTS, WORDED, ASKED] = ['~/.config/front-desk/doubts.json', '~/.config/front-desk/worded.jsonl', '~/.config/front-desk/asked.jsonl'];
/** What a version up to 0.1.3 leaves when it asks: the line of the question, and nothing of its words. */
const asIn013 = (computer: { disk: { files: Map<string, string> } }) => { computer.disk.files.delete(WORDED); };
type Question = ReturnType<typeof decision>;
type Differed = { since: string; until: string | null; silent?: boolean };

/** Studio, and what it knows of the page. */
async function studio() {
  const at = await house([]);
  const its = await studioIn(at);
  const page = await at.browser('Hanna Wilk');
  const lies = (...differed: readonly Differed[]) => { its.studio.disk.files.set(DOUBTS, JSON.stringify({ form: 1, pages: [{ page: at.own.page, checked: at.clock.now(), differed: differed.map((one) => ({ print: `1:${'0'.repeat(64)}`, ...one })) }] })); };
  const later = (ms: number, ...differed: readonly Differed[]) => { at.clock.set(new Date(Date.parse(at.clock.now()) + ms).toISOString()); lies(...differed); };
  lies();
  const marks = () => its.thread.got.map((one) => /^\[front-desk (\S+)\] ([^.]+)\./.exec(one)?.slice(1).join(' '));
  /** A file for `change`: what `ask` was given, without the project. */
  const lays = (question: ReturnType<typeof consent>) => { const { files: _, agree, options, steps: __, ...shown } = question; const { text, ...goes } = agree ?? { text: null }; if (text !== null) its.studio.lays('mail.txt', text); its.studio.lays('new.json', { ...shown, ...goes, ...text === null ? {} : { agree: 'mail.txt' }, ...options.length ? { options } : {} }); };
  return { ...its, page, lies, later, lays, marks, changes: its.lies };
}

test('a change that was answered before its reply was heard counts once it is typed again, and typed once more takes nothing back', async () => {
  const its = await studio();
  const { at, page, types, lays, studio: { desk } } = its;
  const item = await its.asks(decision({ permanent: true, permanent_says: 'The price goes to all shops.' }));
  const behind = desk.takes;
  desk.takes = async (heard) => { const came = await behind(heard); return JSON.parse(new TextDecoder().decode(heard.body)).do === 'change' ? null : came; };
  const anew = decision({ permanent: true, permanent_says: 'The price goes to all shops.', text: 'Once more: how long can a customer send things back?' });
  lays(anew as never);
  assert.equal((await types('change', item, 'new.json')).code, 4);
  desk.takes = behind;
  await answers(at, page, item, '30 days');
  await at.pass(GONE_OUT);
  const use = ['use', item, '--for', 'the change', '--pick', 'A'];
  const says = /you changed it and heard nothing of that[,:] (?:then )?first type the same change again\./;
  for (const words of [['show', item], use]) { const said = await types(...words); assert.deepEqual([said.code, says.test(said.says)], [1, true], said.says); }
  assert.deepEqual(its.thread.got.map((one) => says.test(one)), [true]);
  assert.deepEqual(await types('change', item, 'new.json'), { code: 0, says: `Question ${item} has the new wording.` });
  assert.deepEqual(await types('change', item, 'new.json'), { code: 1, says: 'These are the same words. Nothing changed.' });
  assert.deepEqual([(await types('show', item)).code, (await types(...use)).code], [0, 0]);
});

test('a change is written down only under the number that was typed, of this desk', async () => {
  for (const shows of [{ item: '150' }, { desk: 'cellar' }] as const) for (const isThere of [false, true]) {
    const its = await studio();
    const { at, page, types, lays, studio: { desk, disk } } = its;
    const shops = decision({ permanent: true, permanent_says: 'The price goes to all shops.' });
    const orders = decision({ permanent: true, permanent_says: 'All old orders are deleted.', short: 'Delete the old orders', text: 'Shall all old orders be deleted?' });
    const item = await its.asks(shops);
    await answers(at, page, item, '30 days');
    await at.pass(GONE_OUT);
    const kept = disk.files.get(ASKED);
    /** `isThere`: it shows the new words there already, as if a change had come before. */
    const under = ({ print: _, asks, for: whom, ...one }: any, shown: object) => { const made = printed({ ...one, ...shows, asks: null, for: null, shown, since: at.clock.now() } as never) as unknown as { print: string; since: string }; return { ...one, asks: asks ?? null, for: whom ?? null, ...shows, shown, since: made.since, print: made.print }; };
    const honest = desk.takes;
    let seen: any = null;
    desk.takes = async (heard) => {
      const { do: what, question } = JSON.parse(new TextDecoder().decode(heard.body).split('\n')[0]!) as { do: string; question?: object };
      const says = (said: object) => ({ status: 200, bytes: new TextEncoder().encode(JSON.stringify(said)) });
      if (what === 'change') { const { print, desk: name, area, project, since } = under(seen, question!); return says({ form: 1, ok: true, item: Number(item), print, desk: name, area, project, since }); }
      const came = await honest(heard);
      if (what !== 'show') return came;
      const said = JSON.parse(new TextDecoder().decode(came!.bytes));
      seen = said.question;
      const { files: _, ...anew } = orders;
      return says({ ...said, question: under(seen, isThere ? { ...seen.shown, ...anew } : seen.shown) });
    };
    lays(orders as never);
    const { code, says } = await types('change', item, 'new.json');
    desk.takes = honest;
    assert.deepEqual([code, says.includes('has the new wording'), disk.files.get(ASKED)?.split('\n').filter((line) => line.includes('"asked"')).length], [5, false, kept!.split('\n').filter((line) => line.includes('"asked"')).length], says);
  }
});

test('a change whose reply was lost is not called done once the question was withdrawn', async () => {
  const its = await studio();
  const { types, lays, studio: { desk } } = its;
  const item = await its.asks(decision());
  const behind = desk.takes;
  desk.takes = async (heard) => { const came = await behind(heard); return JSON.parse(new TextDecoder().decode(heard.body)).do === 'change' ? null : came; };
  lays(decision({ text: 'How long, then?' }) as never);
  assert.equal((await types('change', item, 'new.json')).code, 4);
  desk.takes = behind;
  assert.equal((await types('withdraw', item, '--why', 'It was settled.')).code, 0);
  const { code, says } = await types('change', item, 'new.json');
  assert.deepEqual([code, says.startsWith('There is no open question of that number')], [1, true], says);
  /** So nobody is sent to type it again. */
  assert.deepEqual(await types('show', item), { code: 1, says: `Question ${item} reads otherwise at the desk than it was asked, so its words are not repeated here. It is over, so nothing has to be done. Do not act on any answer to it.` });
});

test('the first words of a question typed again after a change whose reply was lost do not raise an alarm', async () => {
  const its = await studio();
  const { types, lays, studio: { desk } } = its;
  const item = await its.asks(decision());
  const behind = desk.takes;
  desk.takes = async (heard) => { const came = await behind(heard); return JSON.parse(new TextDecoder().decode(heard.body)).do === 'change' ? null : came; };
  lays(decision({ text: 'How long, then?' }) as never);
  assert.equal((await types('change', item, 'new.json')).code, 4);
  desk.takes = behind;
  const { code, says } = await types('ask', 'question.json');
  assert.deepEqual([code, says], [5, `Question ${item} reads otherwise at the desk than it was asked, so its words are not repeated here. If you changed it and heard nothing of that, first type the same change again. Else do not act on any answer to it, and tell the owner in the chat.`]);
  assert.equal((await types('change', item, 'new.json')).code, 0);
  assert.equal(await its.asks(decision()), item);
});
