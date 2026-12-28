import assert from 'node:assert/strict';
import test from 'node:test';
import type { Program } from '../../../sim/command.ts';
import { answers, GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { consent, decision } from '../../../sim/worlds/agents-ask.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import notTheirs from '../../saved/asking/not-theirs/1.json' with { type: 'json' };
import beside from '../../saved/people/beside/1.json' with { type: 'json' };
import copied from '../../saved/people/copied/1.json' with { type: 'json' };
import unlike from '../../saved/print/unlike/1.json' with { type: 'json' };
import * as before from '../../saved/programs/0.1.7.mjs';

const MINUTE = 60_000;
const LEAD = 'Depots • Lead';
/** What was installed before this version, as it shipped. Nothing here comes from a desk that went back to a copy: the version before does not open its journals, on purpose, and test/behaviour/copies/after-return.test.ts holds that. */
const BEFORE = { '0.1.7': { desk: before.desk as never, program: before as unknown as Program } };

for (const [version, before] of Object.entries(BEFORE)) test(`${version} opens what this version wrote: every answer is signed there, nothing comes twice, and this one goes on from it again`, async () => {
  const at = await house(['returns', 'mail']);
  const its = await studioIn(at, { called: 'Attic', wants: { coordinator: LEAD } });
  const { studio, thread, types } = its;
  const lead = studio.threads.opens({ id: 'thread-home', title: LEAD, project: 'depots' });
  const page = await at.browser('Hanna Wilk');
  const writes = async (words: string) => { await page.sight(true); await page.write('say', words); await page.press(page.buttons().find((one) => one.act === 'send' && one.value === 'say')!); await at.pass(SOON); };
  const said = async () => { await page.sight(true); return page.state.given.log.filter(({ kind }: { kind: string }) => kind !== 'working').map(({ kind, text }: { kind: string; text?: string }) => [kind, text ?? null]); };
  const [first, mail, later] = [await its.asks(decision()), await its.asks(consent()), await its.asks(decision({ text: 'How long can a shop send things back?' }))];
  await answers(at, page, first, '30 days', 'Not on Sundays.');
  await answers(at, page, mail, 'Sign with your face and send');
  await at.pass(GONE_OUT);
  await writes('What went out?');
  assert.deepEqual([thread.got.length, lead.got.length, (await types('show', first)).code], [2, 1, 0]);
  const log = await said();
  /** What this version alone writes lies there as well. */
  studio.disk.files.set('~/.config/front-desk/not-theirs.jsonl', `${JSON.stringify(notTheirs[0])}\n`);
  studio.disk.files.set('~/.config/front-desk/unlike.json', JSON.stringify(unlike));
  studio.disk.files.set('~/.config/front-desk/beside.json', JSON.stringify(beside));
  at.disk.files.set('desk/copied.json', JSON.stringify(copied));

  at.own.runs(before.desk);
  studio.runs(before.program);
  await at.own.start();
  await studio.carries();
  await at.pass(5 * MINUTE);
  assert.deepEqual([at.own.failed, at.own.noTalk, await said()], [[], [], log]);
  assert.deepEqual([thread.got.length, lead.got.length], [2, 1], 'nothing comes once more');
  const shown = await types('show', first);
  assert.ok(shown.code === 0 && /The signature is that of Hanna Wilk/.test(shown.says) && shown.says.includes('Not on Sundays.'), shown.says);
  const use = () => types('use', mail, '--for', 'the mail', '--text', 'mail.txt');
  const used = await use();
  assert.ok(used.code === 0 && /^YES/.test(used.says), used.says);
  await answers(at, page, later, '14 days');
  await at.pass(GONE_OUT);
  await writes('And the label?');
  assert.deepEqual([thread.got.length, lead.got.length], [3, 2], 'what comes under it goes in');

  const after = await said();
  at.own.runs();
  studio.runs();
  await at.own.start();
  await studio.carries();
  await at.pass(5 * MINUTE);
  assert.deepEqual([at.own.failed, at.own.noTalk, await said(), thread.got.length, lead.got.length], [[], [], after, 3, 2]);
  assert.deepEqual([(await types('show', first)).code, (await types('show', later)).code, (await use()).code], [0, 0, 1], 'and the consent is used up');
});

for (const [version, before] of Object.entries(BEFORE)) test(`a question that is open at the step from ${version} keeps its number and its answer counts, and so it is on the way back`, async () => {
  const at = await house([]);
  const its = await studioIn(at);
  const { studio, thread, types, asks } = its;
  const page = await at.browser('Hanna Wilk');
  const steps = async (to: typeof before | null) => { if (to) { at.own.runs(to.desk); studio.runs(to.program); } else { at.own.runs(); studio.runs(); } await at.own.start(); await studio.carries(); await at.pass(MINUTE); };
  const rewords = async (item: string, text: string) => { const { files: _, agree: __, steps: ___, ...shown } = decision({ text }); studio.lays('new.json', shown); return types('change', item, 'new.json'); };
  await steps(before);
  const [plain, first, last] = [decision({ text: 'How long, this week?' }), decision({ text: 'How long, this month?' }), 'How long, this year?'];
  const [same, changed] = [await asks(plain), await asks(first)];
  assert.equal((await rewords(changed, last)).code, 0);

  await steps(null);
  assert.equal(await asks(plain), same, 'typed again it is there once');
  assert.equal(await asks(first), changed);
  for (const item of [same, changed]) await answers(at, page, item, '30 days');
  await at.pass(GONE_OUT);
  assert.deepEqual([thread.got.length, (await types('show', same)).code, (await types('show', changed)).code], [2, 0, 0]);

  const [waits, anew] = [await asks(decision({ text: 'How long, on Sundays?' })), await asks(decision({ text: 'How long, at night?' }))];
  assert.equal((await rewords(anew, 'How long, at noon?')).code, 0);
  await steps(before);
  assert.equal(await asks(decision({ text: 'How long, on Sundays?' })), waits);
  for (const item of [waits, anew]) await answers(at, page, item, '14 days');
  await at.pass(GONE_OUT);
  const shown = await Promise.all([same, changed, waits, anew].map(async (item) => (await types('show', item)).code));
  assert.deepEqual([thread.got.length, shown, at.own.failed], [4, [0, 0, 0, 0], []]);
});

for (const [version, before] of Object.entries(BEFORE)) test(`an answer whose hour is wrong does no harm between this version and ${version}, whichever of the two is the desk`, async () => {
  const [HOUR, REMARK, WRONG] = [3_600_000, 'That hour cannot be right', 'The hour on your answer cannot be right'];
  for (const which of ['desk', 'computer'] as const) {
    const at = await house([]);
    const its = await studioIn(at);
    if (which === 'desk') { at.own.runs(before.desk); await at.own.start(); } else { its.studio.runs(before.program); await its.studio.carries(); }
    const page = await at.browser('Hanna Wilk');
    const item = await its.asks(decision());
    await page.sight(true);
    await page.go(item);
    page.scrollToEnd();
    await at.pass(2000);
    page.clockIs(-HOUR);
    await page.pressNow('30 days');
    /** It is refused at once, and what comes then is right for the other version too. */
    assert.ok(page.says(WRONG), page.lines().join('\n'));
    await page.press('Answer again');
    if (!page.buttons().some(({ act }) => act === 'undo')) { page.scrollToEnd(); await page.press('30 days'); }
    await at.pass(GONE_OUT);
    assert.equal(its.thread.got.length, 1, `${which}: ${page.lines().join('\n')}`);
    assert.doesNotMatch(its.thread.got[0]!, /NOT to be taken/);
    const { code, says } = await its.types('show', item);
    assert.deepEqual([code, says.includes(REMARK)], [0, false], says);
  }
});

for (const [version, before] of Object.entries(BEFORE)) test(`${version} reads what this version says of a page of which a file stayed away`, async () => {
  const at = await house([]);
  const its = await studioIn(at);
  const page = await at.browser('Hanna Wilk');
  const [since, until] = [at.clock.now(), at.clock.now()];
  at.clock.set(new Date(Date.parse(until) + 5 * 3_600_000).toISOString());
  const item = await its.asks(decision());
  await answers(at, page, item, '30 days');
  await at.pass(GONE_OUT);
  its.studio.disk.files.set('~/.config/front-desk/doubts.json', JSON.stringify({ form: 1, pages: [{ page: at.own.page, checked: at.clock.now(), differed: [{ print: `1:${'0'.repeat(64)}`, since, until, silent: true }] }] }));
  its.studio.runs(before.program);
  const { code, says } = await its.types('show', item);
  assert.equal(code, 0, says);
});

for (const [version, before] of Object.entries(BEFORE)) test(`a desk of ${version} is enough to tell a coordinator that its question was open in vain, and a carrier of ${version} takes that letter for nobody's words and writes nothing more`, async () => {
  const at = await house([]);
  at.own.runs(before.desk);
  await at.own.start();
  const its = await studioIn(at, { called: 'Attic', title: LEAD, wants: { coordinator: LEAD } });
  const { studio, thread } = its;
  const page = await at.browser('Hanna Wilk');
  const lies = (differed: readonly object[]) => { studio.disk.files.set('~/.config/front-desk/doubts.json', JSON.stringify({ form: 1, pages: [{ page: at.own.page, checked: at.clock.now(), differed }] })); };
  lies([]);
  const item = await its.asks(decision());
  await at.pass(MINUTE);
  const since = at.clock.now();
  await at.pass(MINUTE);
  const entry = { print: `1:${'0'.repeat(64)}`, since, until: at.clock.now() };
  at.clock.set(new Date(Date.parse(entry.until) + 121 * MINUTE).toISOString());
  lies([entry]);
  await at.pass(2 * MINUTE);
  assert.deepEqual(thread.got.map((one) => one.startsWith(`[front-desk ${item}] Ask anew.`)), [true]);
  studio.runs(before.program);
  await studio.carries();
  await at.pass(5 * MINUTE);
  await page.sight(true);
  assert.deepEqual([thread.got.length, page.state.given.log.map(({ kind }: { kind: string }) => kind).filter((kind: string) => kind !== 'working'), at.own.failed], [1, [], []]);
});
