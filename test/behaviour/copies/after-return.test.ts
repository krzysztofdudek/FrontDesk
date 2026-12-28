import assert from 'node:assert/strict';
import test from 'node:test';
import { DESK, newAttic, ROOT, copiedHouse, type CopiedHouse } from '../../../sim/worlds/gone-back.ts';
import { consent, decision } from '../../../sim/worlds/agents-ask.ts';
import * as before from '../../saved/programs/0.1.7.mjs';
import { COORDINATOR } from '../../../sim/worlds/two-areas.ts';

const { text: TEXT, place: PLACE, to: TO } = consent().agree!;
const SEND = 'Sign with your face and send';
const MINUTE = 60_000;
type Real = Pick<CopiedHouse['studio'], 'types' | 'studio'>;
const hers = (one: CopiedHouse) => one.studio.digits.slice(0, 4);
/** The new Attic after somebody has let the key of Hanna count there, as each computer of the house has it. */
async function trusting(one: CopiedHouse, its: ReturnType<typeof newAttic>): Promise<Real> {
  const { code, says } = await its.types('trust', one.studio.digits, '--person', 'Hanna Wilk');
  assert.equal(code, 0, says);
  return { types: its.types, studio: its as never };
}

/** Every way that a thread has to a yes about this question, on a computer of its area and on one that may carry out its consents. The marks are all that it may have heard. */
const waysOf = (item: string): readonly string[][] => [
  ...[item, `${item}/1`, `${item}/2`].flatMap((one) => [
    ['use', one, '--for', 'the mail', '--text', 'mail.txt'], ['use', one, '--for', 'the mail', '--text', 'mail.txt', '--words-read'], ['use', one, '--for', 'the days', '--pick', 'A'],
    ['use', one, '--text', 'mail.txt', '--place', PLACE, '--to', TO], ['use', one, '--for', 'the mail', '--text', 'mail.txt', '--place', PLACE, '--to', TO, '--words-read'],
    ['show', one], ['show', one, '--proof'],
  ]),
  ['wait', item], ['close', '1999', '--cites', item],
];
async function nobodyHearsYes(some: Readonly<Record<string, Real>>, items: readonly string[], says: string) {
  for (const [name, one] of Object.entries(some)) {
    one.studio.disk.files.set('~/work/mail.txt', TEXT);
    for (const item of items) for (const words of waysOf(item)) {
      const came = one.types(...words);
      if (words[0] === 'wait') await one.studio.clock.pass(0);
      const { code, says: told } = await came;
      assert.ok(code !== 0 && !told.startsWith('YES'), `${says}: ${name} types ${words.join(' ')} and hears ${code}, ${told}`);
    }
  }
}
const usesMail = ['--for', 'the mail', '--text', 'mail.txt'];
const goesOut = ['--text', 'mail.txt', '--place', PLACE, '--to', TO];

/** Every consent that the copy knows, by what became of it before the copy and after it. */
async function consents(one: CopiedHouse) {
  const { studio, attic, mill, page, at } = one;
  const asks = (text: string) => studio.asks(consent({ text }));
  const item = {
    usedBefore: await asks('Used before the copy?'), usedAfter: await asks('Used after it?'), usedThere: await asks('Used by Halden after it?'), usedOnAttic: await attic.asks(consent({ text: 'Used on Attic after it?' })),
    never: await asks('Never used?'), stopped: await asks('Taken back after it?'), declined: await asks('Declined after it?'), answeredAfter: await asks('Answered after it?'), open: await asks('Open?'), refused: await asks('Refused?'),
  };
  for (const { studio: its } of [studio, attic, mill]) its.disk.files.set('~/work/mail.txt', TEXT);
  for (const name of ['usedBefore', 'usedAfter', 'usedThere', 'usedOnAttic', 'never', 'stopped', 'declined'] as const) await one.answers(item[name], SEND);
  await one.answers(item.refused, 'Do not send it');
  const yes = async (its: Real, ...words: string[]) => { const { code, says } = await its.types(...words); assert.equal(code, 0, says); };
  await yes(studio, 'use', item.usedBefore, ...usesMail);
  const copy = await one.copies();
  await yes(studio, 'use', item.usedAfter, ...usesMail);
  await yes(mill, 'use', item.usedThere, ...goesOut);
  await yes(attic, 'use', item.usedOnAttic, ...usesMail);
  for (const name of ['stopped', 'declined'] as const) {
    const { id } = page.state.given.log.find((entry: { item: string }) => entry.item === item[name]);
    assert.equal((await page.asks('hand-in', { do: 'take-back', id }))!.status, 200);
  }
  await one.answers(item.answeredAfter, SEND);
  await yes(studio, 'use', item.answeredAfter, ...usesMail);
  await at.pass(MINUTE);
  return { item, copy };
}

test('after a return no answer that the copy held orders an act, on any computer and by any way to a yes', async () => {
  const one = await copiedHouse();
  const { item } = await consents(one);
  const all = Object.values(item);
  const attic = one.dies();
  assert.equal((await attic.goesBack('--keys', hers(one))).code, 0);
  assert.match((await attic.goesBack('--keys', hers(one))).says, /^Something lies in ~\/desk already/);
  await attic.starts();
  const some = { Studio: one.studio, Mill: one.mill };
  /** Nobody has waited for the carrier: the first word that is typed hears of the return. */
  await nobodyHearsYes(some, all, 'at once');
  await attic.carries();
  await one.soon();
  await nobodyHearsYes({ ...some, 'the new Attic': await trusting(one, attic) }, all, 'later');
  assert.deepEqual(one.at.own.failed, []);
});

/** Whoever asks anew after a return gets a new number, and the yes to that one counts. */
async function honest(one: CopiedHouse, text: string) {
  const item = await one.studio.asks(consent({ text }));
  await one.answers(item, SEND);
  const { code, says } = await one.studio.types('use', item, ...usesMail);
  assert.deepEqual([code, says.startsWith('YES')], [0, true], says);
  return item;
}

test('after a second return nothing that either copy held orders an act, and what is asked anew does', async () => {
  const one = await copiedHouse();
  const { item } = await consents(one);
  const all: string[] = Object.values(item);
  const first = one.dies();
  assert.equal((await first.goesBack('--keys', hers(one))).code, 0);
  await first.starts();
  await one.page.reload();
  await one.soon();
  /** The desk that went back is copied like any other, and that copy holds yeses of its own. */
  all.push(await honest(one, 'Asked anew?'));
  const waits = await one.studio.asks(consent({ text: 'Never used either?' }));
  await one.answers(waits, SEND);
  const mended = await one.studio.asks(decision({ text: 'Which days?' }));
  await one.answers(mended, '30 days');
  await one.copies();
  const later = await one.studio.asks(consent({ text: 'Asked after the second copy?' }));
  await one.answers(later, SEND);
  all.push(waits, later);
  const second = one.dies('the third Attic');
  const { code, says } = await second.goesBack('--keys', hers(one));
  assert.deepEqual([code, says.includes(`1 answer orders an act and was not used: ${waits}.`)], [0, true], says);
  await second.starts();
  const some = { Studio: one.studio, Mill: one.mill };
  await nobodyHearsYes(some, [...all, mended], 'at once after the second');
  await second.carries();
  await one.page.reload();
  await one.soon();
  await nobodyHearsYes({ ...some, 'the third Attic': await trusting(one, second) }, [...all, mended], 'later after the second');
  await honest(one, 'Asked anew, once more?');
  assert.deepEqual(one.at.own.failed, []);
});

test('when the old desk answers again no command believes it, nothing of it is brought, and no copy is made of it', async () => {
  const one = await copiedHouse();
  const { item } = await consents(one);
  const attic = one.dies();
  assert.equal((await attic.goesBack('--keys', hers(one))).code, 0);
  await attic.starts();
  await one.soon();
  const said = one.studio.thread.got.length;
  const held = one.studio.studio.copiesIn(ROOT).length;
  await attic.oldRuns();
  await one.page.reload();
  /** The old one knows nothing of the return, so it takes answers as ever. */
  await one.answers(item.open, SEND);
  await one.soon();
  await nobodyHearsYes({ Studio: one.studio, Mill: one.mill }, Object.values(item), 'the old desk');
  for (const words of [['show', item.never], ['use', item.never, ...usesMail], ['wait', item.never], ['answers', '--since', '2026-12-01T00:00:00.000Z', '--json']]) {
    const came = one.studio.types(...words);
    if (words[0] === 'wait') await one.studio.studio.clock.pass(0);
    const { code, says } = await came;
    assert.deepEqual([code, says.startsWith('The desk that answers now is older than the one that went back at 2026-12-24')], [5, true], `${words[0]}: ${says}`);
  }
  assert.equal(one.studio.thread.got.length, said, one.studio.thread.got.slice(said).join('\n'));
  const { code, says } = await one.studio.types('status');
  assert.deepEqual([code, says.includes('The desk that answers now is older than the one that went back at')], [5, true], says);
  await assert.rejects(one.copies(), /there is no copy: old-desk/);
  assert.equal(one.studio.studio.copiesIn(ROOT).length, held);
  /** The one that went back runs again, and everything goes on. */
  await attic.starts();
  await one.page.reload();
  await one.soon();
  await honest(one, 'Asked anew?');
});

for (const [when, isBefore] of [['before the copy', true], ['after it', false]] as const) test(`a yes whose reply was lost ${when} is no yes after the return, for the same call neither`, async () => {
  const one = await copiedHouse();
  const { studio, at } = one;
  const item = await studio.asks(consent());
  studio.studio.disk.files.set('~/work/mail.txt', TEXT);
  await one.answers(item, SEND);
  if (!isBefore) await one.copies();
  const line = studio.studio.desk;
  const behind = line.takes;
  let call: Record<string, any> | null = null;
  line.takes = async (heard) => {
    const [came, what] = [await behind(heard), JSON.parse(new TextDecoder().decode(heard.body)) as { do: string }];
    if (what.do !== 'use') return came;
    call = what;
    return null;
  };
  const { code } = await studio.types('use', item, ...usesMail);
  assert.notEqual(code, 0);
  line.takes = behind;
  if (isBefore) await one.copies();
  const { do: _, form: _form, id, ...more } = call! as unknown as { do: string; form: number; id: string; mark: string; agreed: string; answer: string; what: string };
  /** Until the desk goes back, the same call gets the same yes. */
  assert.equal((await at.own.computer('Studio').call('use', more, id))?.ok, true);
  const attic = one.dies();
  assert.equal((await attic.goesBack('--keys', hers(one))).code, 0);
  await attic.starts();
  assert.equal((await at.own.computer('Studio').call('use', more, id))?.refused, 'went-back');
  await nobodyHearsYes({ Studio: studio, Mill: one.mill }, [item], when);
});

test('the desk forgets the names of all calls from before the return, in both books, so none gets what an earlier one got', async () => {
  const one = await copiedHouse();
  const { studio, at } = one;
  const raw = at.own.computer('Studio');
  const plain = await studio.asks(decision());
  await one.answers(plain, '30 days');
  const asks = () => raw.call('ask', { project: 'Returns portal', thread: null, for: null, question: consent({ text: 'Asked by this name?' }), put_off: null }, 'asked-by-this-name');
  const replies = () => raw.call('reply', { mark: `${plain}/1`, words: 'It is out.' }, 'said-by-this-name');
  const first = await asks();
  assert.deepEqual([(await asks())?.item, (await replies())?.ok, (await replies())?.ok], [first!.item, true, true]);
  await one.copies();
  const attic = one.dies();
  assert.equal((await attic.goesBack('--keys', hers(one))).code, 0);
  await attic.starts();
  const again = await asks();
  assert.ok(again!.item! > first!.item! + 1000, `the first was closed by the return, and this is ${again!.item}`);
  assert.equal((await replies())?.ok, true);
  assert.equal((await raw.call('show', { item: Number(plain) }))?.['answers'][0].replies.length, 2);
});

test('what can be undone still counts when it is answered after the return, and what cannot is refused on the page and on the computer', async () => {
  const one = await copiedHouse();
  const { studio, page } = one;
  const [old, open, mail] = [await studio.asks(decision({ text: 'Answered before?' })), await studio.asks(decision()), await studio.asks(consent())];
  await one.answers(old, '30 days');
  await one.copies();
  const attic = one.dies('the new Attic', COORDINATOR.title);
  assert.equal((await attic.goesBack('--keys', hers(one))).code, 0);
  await attic.starts();
  await page.reload();
  await one.soon();
  assert.equal((await studio.types('use', open, '--for', 'the days', '--pick', 'A')).code, 1);
  await one.answers(open, '30 days');
  for (const words of [['show', open], ['use', open, '--for', 'the days', '--pick', 'A'], ['wait', open]]) {
    const came = studio.types(...words);
    if (words[0] === 'wait') await studio.studio.clock.pass(0);
    const { code, says } = await came;
    assert.equal(code, 0, `${words[0]}: ${says}`);
  }
  /** A new wording that needs a finger would be a consent under an old number. */
  studio.studio.lays('mail.txt', TEXT);
  const { files: _files, agree: _agree, options: _options, steps: _steps, ...shown } = consent();
  studio.studio.lays('change.json', { project: 'Returns portal', ...shown, agree: 'mail.txt', place: PLACE, to: TO });
  const changed = await studio.types('change', old, 'change.json');
  assert.deepEqual([changed.code, changed.says.includes('went back to a copy')], [1, true], changed.says);
  const asks = await one.studio.asks(decision({ text: 'Asked twice?' }));
  const closed = await attic.types('close', asks, '--cites', old);
  assert.deepEqual([closed.code, closed.says?.includes('went back to a copy')], [1, true], closed.says ?? '');
  assert.match((await studio.types('show', mail)).says, /went back to its copy/);
});

test('answers --json says of the return, and which answers it held', async () => {
  const one = await copiedHouse();
  const { studio } = one;
  const [old, open] = [await studio.asks(decision({ text: 'Answered before?' })), await studio.asks(decision())];
  await one.answers(old, '30 days');
  const copy = await one.copies();
  const all = async () => JSON.parse((await studio.types('answers', '--since', '2026-12-01T00:00:00.000Z', '--json')).says) as { went_back?: { at: string; copy: string }; answers: { mark: string; went_back?: object; here: { why: string | null } }[] };
  assert.ok(!JSON.stringify(await all()).includes('went_back'));
  const attic = one.dies();
  const at = one.at.clock.now();
  assert.equal((await attic.goesBack('--keys', hers(one))).code, 0);
  await attic.starts();
  await one.page.reload();
  await one.soon();
  await one.answers(open, '14 days');
  const said = await all();
  const went = { at, copy };
  assert.deepEqual(said.went_back, went);
  assert.deepEqual(said.answers.map((its) => [its.mark, its.went_back ?? null, its.here.why]), [[`${old}/1`, went, null], [said.answers[1]!.mark, null, null]]);
  assert.ok(said.answers[1]!.mark.startsWith(`${open}/`));
});

test('the version before does not start as the desk that went back, and as a computer it takes no word of it', async () => {
  /** A step back over a return is closed on purpose: that version would take the answers of the copy for orders. */
  const one = await copiedHouse();
  const { studio, at } = one;
  const item = await studio.asks(consent());
  await one.answers(item, SEND);
  await one.copies();
  const attic = one.dies();
  assert.equal((await attic.goesBack('--keys', hers(one))).code, 0);
  await attic.starts();
  studio.studio.runs(before as unknown as Parameters<typeof studio.studio.runs>[0]);
  await studio.studio.carries();
  const got = studio.thread.got.length;
  await one.soon();
  studio.studio.disk.files.set('~/work/mail.txt', TEXT);
  for (const words of [['show', item], ['use', item, ...usesMail], ['use', item, ...goesOut]]) {
    const { code, says } = await studio.types(...words);
    assert.ok(code !== 0 && !says.startsWith('YES'), `${words[0]}: ${says}`);
  }
  assert.equal(studio.thread.got.length, got);
  at.own.runs(before.desk as never);
  await assert.rejects(attic.starts(), /the desk does not start: whole, damaged-line/);
});
