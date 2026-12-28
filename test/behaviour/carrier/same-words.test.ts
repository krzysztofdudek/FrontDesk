import assert from 'node:assert/strict';
import test from 'node:test';
import { printed } from '../../../src/questions/domain/question.ts';
import { agreesTo, answerText } from '../../../src/shared/both/signed.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';
import { byFinger, meIn, moment, waiting } from '../../../sim/past-the-page.ts';
import { answers, GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { consent, decision } from '../../../sim/worlds/agents-ask.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';
import * as before from '../../saved/programs/0.1.5.mjs';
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

/**
 * A changed page had a finger sign these words of question 141 for an hour that is still to come, and whoever has it has the desk as well. From `hands` on the desk gives the question that hour,
 * and from `gives` on that signature too. `isOld`: a version asked it that kept no words.
 */
async function signedAhead(words?: string, { isOld = false } = {}) {
  const its = await studio();
  const { at, page, studio: { desk } } = its;
  const item = await its.asks(consent());
  if (isOld) asIn013(its.studio);
  await page.sight(true);
  await at.pass(10 * MINUTE);
  const since = at.clock.now();
  its.lies({ since, until: null });
  await at.pass(MINUTE);
  const real = waiting(page, item) as any;
  const other = printed({ desk: 'attic', area: real.area, item, project: real.project, kind: real.kind, since: new Date(Date.parse(at.clock.now()) + 1000).toISOString(), asks: null, for: null, shown: words === undefined ? real.shown : { ...real.shown, text: words } });
  const text = answerText({ ...meIn(page), desk: 'attic', area: other.area, item, kind: other.kind, print: other.print, pick: 1, agreed: sumOf(agreesTo(other, 1)!), words: null, files: [], at: moment(at, 5 * 3600) } as never) as { at: string };
  const proof = { text, signed: await byFinger(at, page, text as never) };
  await at.pass(MINUTE);
  const entry = { since, until: at.clock.now() };
  its.later(2 * HOUR + MINUTE, entry);
  let step: 'honest' | 'hands' | 'gives' = 'honest';
  const behind = desk.takes;
  const says = (said: object) => ({ status: 200, bytes: new TextEncoder().encode(JSON.stringify({ form: 1, ok: true, ...said })) });
  desk.takes = async (heard) => {
    const { do: what } = JSON.parse(new TextDecoder().decode(heard.body).split('\n')[0]!) as { do: string };
    if (step === 'honest' || !['ask', 'change', 'show', 'use'].includes(what)) return behind(heard);
    if (what === 'use') return says({});
    if (what !== 'show') return says({ item: Number(item), print: other.print, desk: 'attic', area: other.area, project: other.project, since: other.since });
    const said = JSON.parse(new TextDecoder().decode((await behind(heard))!.bytes));
    said.question = { ...said.question, since: other.since, shown: other.shown, print: other.print };
    if (step === 'gives') { said.answers = [{ mark: `${item}/1`, person: 'Hanna Wilk', at: at.clock.now(), question: said.question, proof, ended: null, use: null, replies: [] }]; said.ended = { at: at.clock.now(), why: 'answered', says: null, quotes: null, cites: null }; }
    return says(said);
  };
  const uses = async () => { its.later(4 * HOUR, entry); step = 'gives'; return its.types('use', item, '--for', 'the mail', '--text', 'mail.txt'); };
  return { ...its, item, uses, hands: () => { step = 'hands'; }, entry };
}

test('what a changed page had signed ahead for the same words counts for no question that is asked in them again', async () => {
  for (const how of ['nothing', 'ask', 'change'] as const) {
    const its = await signedAhead();
    its.hands();
    if (how === 'ask') await its.asks(consent());
    if (how === 'change') { its.lays(consent()); await its.types('change', its.item, 'new.json'); }
    const { code, says } = await its.uses();
    assert.deepEqual([code, /^NO/.test(says)], [1, true], `${how}: ${says}`);
  }
  for (const how of ['ask', 'change'] as const) {
    const its = await signedAhead(undefined, { isOld: true });
    its.hands();
    if (how === 'ask') await its.asks(consent());
    if (how === 'change') { its.lays(consent()); await its.types('change', its.item, 'new.json'); }
    const { code, says } = await its.uses();
    assert.deepEqual([code, /^NO/.test(says)], [1, true], `${how}, asked by a version before: ${says}`);
  }
  const its = await signedAhead();
  its.lays(consent({ text: 'It comes again: can this mail go to three carriers?' }));
  its.hands();
  assert.notEqual((await its.types('change', its.item, 'new.json')).code, 0, 'the desk took other words than these');
  assert.equal((await its.uses()).code, 1);
});

test('a question in words that were asked before the page was another one is asked anew, whatever its number, and one in other words is not', async () => {
  const { at, page, types, asks, later, marks, item: _, ...its } = { item: null, ...await studio() };
  const first = await asks(decision());
  await answers(at, page, first, '30 days');
  await at.pass(GONE_OUT);
  const since = at.clock.now();
  await at.pass(MINUTE);
  const entry = { since, until: at.clock.now() };
  /** A week later the same is asked again, long after the page was right. */
  later(7 * DAY, entry);
  its.lies(entry);
  const second = await asks(decision({ text: 'How long, this week?' }));
  await at.pass(MINUTE);
  assert.deepEqual(marks(), [`${first}/1 Act on it`]);
  its.lays(decision() as never);
  assert.equal((await types('change', second, 'new.json')).code, 0);
  await at.pass(MINUTE);
  assert.deepEqual(marks(), [`${first}/1 Act on it`, `${second} Ask anew`]);
  its.lays(decision({ text: 'This week again: how long can a customer send things back?' }) as never);
  assert.equal((await types('change', second, 'new.json')).code, 0);
  await answers(at, page, second, '30 days');
  await at.pass(GONE_OUT);
  assert.deepEqual([marks().at(-1), (await types('show', second)).code], [`${second}/1 Act on it`, 0]);
  assert.equal((await types('show', first)).code, 0, 'what was good stays good');
});

test('a question that 0.1.3 asked has the hour of its own, its words are kept when it is worded anew, and the version before reads on after a step back', async () => {
  const its = await studio();
  const { at, page, studio: computer, types, later, lays, marks } = its;
  const item = await its.asks(decision());
  asIn013(computer);
  await at.pass(MINUTE);
  const since = at.clock.now();
  await at.pass(MINUTE);
  const entry = { since, until: at.clock.now() };
  later(2 * HOUR + MINUTE, entry);
  await at.pass(MINUTE);
  assert.deepEqual(marks(), [`${item} Ask anew`]);
  lays(decision({ text: 'Once more: how long can a customer send things back?' }) as never);
  assert.equal((await types('change', item, 'new.json')).code, 0);
  await at.pass(MINUTE);
  lays(decision() as never);
  assert.equal((await types('change', item, 'new.json')).code, 0);
  await at.pass(MINUTE);
  assert.deepEqual(marks(), [`${item} Ask anew`, `${item} Ask anew`], 'the first words again');

  computer.runs(before as unknown as Program);
  lays(decision({ text: 'At last: how long can a customer send things back?' }) as never);
  assert.equal((await types('change', item, 'new.json')).code, 0);
  await answers(at, page, item, '30 days');
  await at.pass(GONE_OUT);
  assert.equal((await types('show', item)).code, 0);
});

test('the words of an open question that 0.1.3 asked are written down with its hour, only as this computer asked them, and the desk is not asked for them all the time', async () => {
  const its = await studio();
  const { at, page, asks, studio: computer } = its;
  await computer.carries();
  const over = await asks(decision({ text: 'How long, last week?' }));
  await answers(at, page, over, '30 days');
  await at.pass(GONE_OUT);
  const asked = at.clock.now();
  const item = await asks(decision());
  asIn013(computer);
  const kept = () => (computer.disk.files.get(WORDED) ?? '').trimEnd().split('\n').filter(Boolean).map((line) => JSON.parse(line) as { at: string; print: string });
  assert.deepEqual(kept(), []);

  const behind = computer.desk.takes;
  let lists = 0;
  const shows = (text: string | null) => { computer.desk.takes = behind; its.changes((door, said) => { if (door !== 'list') return; lists += 1; for (const one of said.questions) if (text !== null) one.shown = { ...one.shown, text }; }); };
  shows('Shall all old orders be deleted?');
  computer.runs();
  const carrier = await computer.carries();
  await at.pass(5 * MINUTE);
  assert.deepEqual([kept(), lists], [[], 1], 'what the desk shows is not what was asked');
  shows(null);
  computer.disk.full = true;
  await at.pass(5 * MINUTE + SOON);
  assert.deepEqual([kept(), carrier.status().trouble], [[], 'no-memory']);
  computer.disk.full = false;
  await at.pass(MINUTE);
  const print = (waiting(page, item) as { print: string }).print;
  assert.deepEqual([kept().map((one) => [one.at, one.print]), carrier.status().trouble], [[[asked, print]], null]);
  /** The one that is over may wait again, when its answer is taken back. */
  const already = lists;
  await at.pass(12 * MINUTE);
  assert.deepEqual([lists - already, kept().length], [1, 1]);
});

test('a question that 0.1.3 asked keeps its first words when it is changed before a new carrier has come', async () => {
  const its = await studio();
  const { at, page, studio: computer } = its;
  const item = await its.asks(decision());
  await at.pass(SOON);
  const { print, since } = waiting(page, item) as { print: string; since: string };
  asIn013(computer);
  await at.pass(HOUR);
  its.lays(decision({ text: 'How long, then?' }) as never);
  assert.equal((await its.types('change', item, 'new.json')).code, 0);
  const [first, second] = computer.disk.files.get(WORDED)!.split('\n').map((line) => line && JSON.parse(line) as { at: string; print: string });
  assert.deepEqual([first && [first.at, first.print], second && second.at], [[since, print], at.clock.now()]);
});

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

test('the first words of a question that 0.1.3 asked and changed find no number, for nobody can tell them from others, and nothing new is asked', async () => {
  const its = await studio();
  const item = await its.asks(decision());
  its.lays(decision({ text: 'How long, then?' }) as never);
  assert.equal((await its.types('change', item, 'new.json')).code, 0);
  asIn013(its.studio);
  await assert.rejects(its.asks(decision()), { message: `Question ${item} was asked from here, and this computer did not keep all its words, so it cannot tell whether it is the one that you typed. Nothing new was asked. See front-desk show ${item}. If that is not your question, do not act on any answer to it, and tell the owner in the chat.` });
  assert.match((await its.types('list', '--all')).says, new RegExp(`^${item} [^\\n]*$`));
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

test('while nobody can read since when these words are asked, nothing new counts, no letter goes in, and nothing is asked', async () => {
  const { at, page, studio: computer, types, asks, marks, item: _, ...its } = { item: null, ...await studio() };
  const [first, second] = [await asks(decision()), await asks(decision({ text: 'How long can a shop send things back?' }))];
  await answers(at, page, first, '30 days');
  await at.pass(GONE_OUT);
  const kept = computer.disk.files.get(WORDED)!;
  computer.disk.files.set(WORDED, `${kept}x\n`);
  await answers(at, page, second, '30 days');
  await at.pass(GONE_OUT);
  const shown = await types('show', second);
  assert.deepEqual([(await types('show', first)).code, shown.code, /worded\.jsonl, cannot be read/.test(shown.says)], [0, 1, true], shown.says);
  assert.deepEqual([marks(), /worded\.jsonl cannot be read/.test((await types('status')).says)], [[`${first}/1 Act on it`], true]);
  await assert.rejects(asks(decision({ text: 'How long can a carrier send things back?' })), /worded\.jsonl .*so it sent nothing/);
  its.lays(decision({ text: 'How long, then?' }) as never);
  computer.disk.files.set(WORDED, kept);
  await at.pass(2 * MINUTE);
  assert.deepEqual([marks(), (await types('show', second)).code], [[`${first}/1 Act on it`, `${second}/1 Act on it`], 0]);
});

test('a desk that gives a new question the number of an answered one gets no yes for it, and the first words of a question that was worded anew still find its number', async () => {
  const its = await studio();
  const { at, page, types, asks, lays, studio: { desk } } = its;
  const honest = desk.takes;
  /** From now on the desk gives whatever is asked this number, and shows the question that has it. */
  const gives = async (item: string) => {
    let old: { print: string; since: string } | null = null;
    desk.takes = honest;
    its.changes((door, said) => {
      if (door === 'show') old = said.question;
      if (door === 'ask' && old !== null) Object.assign(said, { item: Number(item), print: old.print, since: old.since });
    });
    await types('show', item);
  };
  const isRefused = ({ code, says }: { code: number; says: string }, item: string) => assert.deepEqual([code, says.startsWith(`The desk took the question as ${item}, and what it shows under that number is not what was sent from here`)], [5, true], says);
  const [week, month, year] = ['How long, this week?', 'How long, this month?', 'How long, this year?'].map((text) => decision({ text })) as [Question, Question, Question];
  const waits = await asks(week);
  lays(month as never);
  assert.equal((await types('change', waits, 'new.json')).code, 0);
  assert.equal(await asks(week), waits);
  isRefused(await (async () => { await gives(waits); return types('ask', 'question.json', '--project', 'Another shop'); })(), waits);

  desk.takes = honest;
  const other = await asks(year);
  await asks(week);
  await gives(other);
  isRefused(await types('ask', 'question.json'), other);

  desk.takes = honest;
  const shops = decision({ permanent: true, permanent_says: 'The price goes to all shops.' });
  const item = await asks(shops);
  await answers(at, page, item, '30 days');
  await at.pass(GONE_OUT);
  await asks(week);
  await gives(item);
  isRefused(await types('ask', 'question.json'), item);
  /** Whoever acts by that number all the same reads what was answered there. */
  const { code, says } = await types('use', item, '--for', 'deleting the old orders', '--pick', 'A');
  assert.deepEqual([code, says.split('\n')[1]], [0, `It answers question ${item}: ${shops.short}`], says);
});
