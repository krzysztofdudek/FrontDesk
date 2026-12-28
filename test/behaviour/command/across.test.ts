import assert from 'node:assert/strict';
import test from 'node:test';
import type { Browser, HouseOf } from '../../../sim/house.ts';
import type { InventedComputer, Question } from '../../../sim/things/computer.ts';
import { byFinger, hand, meIn, moment, sessionOf, waiting } from '../../../sim/past-the-page.ts';
import { GONE_OUT, SOON, studioIn } from '../../../sim/studio.ts';
import { consent, decision, steps } from '../../../sim/worlds/agents-ask.ts';
import { NOW } from '../../../sim/worlds/hanna-asks.ts';
import { twoAreas } from '../../../sim/worlds/two-areas.ts';
import { opensWith, readDesk } from '../../../src/people/forms/desk.ts';
import { agreesTo, answerText } from '../../../src/shared/both/signed.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';
import saved from '../../saved/people/desk/1.json' with { type: 'json' };

const { text: TEXT, place: PLACE, to: TO } = consent().agree!;
const NEVER = '1099';
const MINUTE = 60_000;
/** A mail with two files that go out and one that does not. */
const FILES = { 'one.txt': 'one', 'two.txt': 'two', 'seen.txt': 'seen' };

/** Studio belongs to Home and asks. Mill belongs to Halden and may carry out the consents of Home. */
async function both({ confirms = [{ computer: 'Mill', area: 'Home' }], rights, trusts = true }: Pick<HouseOf, 'confirms' | 'rights'> & { trusts?: boolean } = {}) {
  const { at, attic } = await twoAreas(rights, NOW, ['Home', 'Halden'], confirms);
  const studio = await studioIn(at);
  const mill = await studioIn(at, { called: 'Mill', area: 'Halden', trusts });
  const page = await at.browser('Hanna Wilk');
  for (const { studio: one } of [studio, mill]) { one.disk.files.set('~/work/mail.txt', `${TEXT}\n`); for (const [name, content] of Object.entries(FILES)) one.disk.files.set(`~/work/${name}`, content); }
  let answered = 0;
  const its = {
    at, studio, mill, attic, page,
    asks: async (question: Question = consent()) => { const item = await studio.asks(question); await at.pass(SOON); return item; },
    /** Hanna answers with a finger. `instead`: in the place of what she said before. */
    async says(item: string, { pick = 1 as number | null, words = null as string | null, files = [] as string[], instead = null as string | null } = {}) {
      const question = instead === null ? waiting(page, item) : page.state.given.log.find((one: { id: string }) => one.id === instead).question;
      const sent = pick === null ? null : agreesTo(question, pick);
      const beside = files.map((name) => ({ sha256: sumOf(name), bytes: Buffer.byteLength(name), type: 'text/plain', name, says: null }));
      for (const { sha256, name } of beside) await page.asks('bring', new TextEncoder().encode(`${JSON.stringify({ sha256, part: 0 })}\n${name}`));
      const { print, kind, area } = question;
      const text = answerText({ ...meIn(page), desk: 'attic', area, item, kind, print, pick, agreed: sent === null ? null : sumOf(sent), words, files: beside, at: moment(at) });
      const id = `answer ${answered += 1}`;
      const { refused } = await hand(page, { do: 'answer', id, about: null, instead, question: (({ now: _, ...rest }) => rest)(question), proof: { text, signed: await byFinger(at, page, text) } });
      return { id, refused, stops: () => hand(page, { do: 'take-back', id }) };
    },
    /** Mill carries it out. A name whose value is null is not typed. */
    async takes(item: string, { text = 'mail.txt', place = PLACE, to = TO, files = [] as string[], more = [] as string[] }: { text?: string | null; place?: string | null; to?: string | null; files?: string[]; more?: string[] } = {}) {
      const { code, says } = await mill.types('use', item, '--for', 'the mail', ...text === null ? [] : ['--text', text], ...place === null ? [] : ['--place', place], ...to === null ? [] : ['--to', to], ...files.flatMap((file) => ['--file', file]), ...more);
      return [code, says] as const;
    },
    async home(item: string, ...more: string[]) { const { code, says } = await studio.types('use', item, '--for', 'the mail', '--text', 'mail.txt', ...more); return [code, says] as const; },
    /** Everything that the desk has said to Mill. */
    heardByMill: '',
  };
  mill.lies((_, said) => { its.heardByMill += `${JSON.stringify(said)}\n`; });
  return its;
}
const has = (page: Browser, words: string) => assert.ok(page.says(words), `${words} is not in ${page.lines().join('\n')}`);

test('a consent of another area is carried out by the computer that the settings name, once, and the end of it is told by that one', async () => {
  const { asks, says, takes, home, mill, studio, attic, page, at } = await both();
  const item = await asks();
  const answer = await says(item);
  assert.deepEqual(await takes(item), [1, 'NO. Nobody has agreed to it yet.'], 'within the ten seconds');
  await at.pass(GONE_OUT);
  const mark = `${item}/1`;
  for (const [one, known] of [[mill, true], [studio, false]] as const) assert.equal((await one.types('done', mark, ...known ? [] : ['--unknown'])).code, 1, 'nobody has begun');
  const [code, yes] = await takes(item);
  assert.match(yes, /^YES\. Hanna Wilk agreed 20.* UTC to exactly this text\. Checked on this computer\.\n/);
  assert.deepEqual([code, yes.split('\n').slice(1)], [0, [`It goes to ${TO}: ${PLACE}`, `This counts once, and it was now. Afterwards: front-desk done ${item}, or with --unknown when nobody can tell whether it worked.`]]);
  assert.match((await takes(item))[1], /^NO\. It was used .* UTC, for "the mail"\. One consent is one order\.$/);
  /** Where it was asked nobody learns which computer it was, nor what it calls its act. */
  const [no, told] = await home(item);
  assert.deepEqual([no, /^NO\. Halden took it .* UTC\. One consent is one order\.$/.test(told)], [1, true], told);
  const shown = (await studio.types('show', item)).says;
  assert.match(shown, /Used up .* UTC by Halden\. Nobody has said yet whether it was done\./);
  assert.ok(!shown.includes('Mill') && !shown.includes('the mail'));
  assert.equal((await answer.stops()).refused, undefined);
  /** Only the one that took it knows that it was done. The one that asked may say that nobody can tell, and a third one neither. */
  assert.match((await studio.types('done', item)).says, /^Only the computer that took the answer can say that it was done/);
  for (const known of [true, false]) assert.equal((await attic.call('done', { mark, known }))!.refused, 'not-yours');
  assert.equal((await studio.types('done', item, '--unknown')).code, 0);
  assert.equal((await mill.types('done', item)).code, 0);
  assert.match((await mill.types('done', item)).says, /^That it was done stands there already\.$/);
  assert.match((await studio.types('show', item)).says, /by Halden\. They wanted to stop it after that\. It was done\./);
  await at.pass(SOON);
  assert.equal(page.state.given.log.find((one: { id: string }) => one.id === answer.id).said.by_area, 'Halden');
  has(page, 'Too late to take it back');
  assert.deepEqual(at.own.failed, []);
});

test('whoever does not name all that goes out, to the letter, hears the same as of a number that never was', async () => {
  const { asks, says, takes, at, mill } = await both();
  const item = await asks();
  mill.studio.disk.files.set('~/work/other.txt', TEXT.replace('15 January', '16 January'));
  const wrong = [
    { text: 'other.txt' }, { place: `${PLACE}.` }, { place: PLACE.toUpperCase() }, { to: 'Alder Parcel, Brook Express, Tern Port' }, { files: ['one.txt'] },
    { text: null }, { place: null }, { to: null }, { more: ['--pick', 'A'] },
  ];
  const stands = [
    async () => {}, async () => { await says(item, { words: 'Secret of Home.' }); await at.pass(GONE_OUT); },
  ];
  for (const comes of stands) {
    await comes();
    for (const one of wrong) {
      const [theirs, never] = [await takes(item, one), await takes(NEVER, one)];
      assert.deepEqual(theirs, [1, never[1].replace(NEVER, item)], JSON.stringify(one));
      assert.match(theirs[1], /^NO\. Question \d+ is not here\. A consent of another area is only found by whoever names all that goes out/);
    }
  }
});

test('all the files that go out belong to it, in whatever order, and one that only lies beside it does not', async () => {
  const { at, studio, says, takes } = await both();
  const lying = Object.keys(FILES).map((path) => ({ path, says: path, goes_out: path !== 'seen.txt' }));
  studio.studio.lays('question.json', { kind: 'consent', short: 'A mail with files', text: 'Can this go out?', context: 'It has two files.', details: 'None.', agree: 'mail.txt', to: TO, place: PLACE, files: lying });
  const asked = await studio.types('ask', 'question.json');
  const item = /\d+/.exec(asked.says)![0];
  await at.pass(SOON);
  await says(item);
  await at.pass(GONE_OUT);
  for (const files of [[], ['one.txt'], ['one.txt', 'two.txt', 'seen.txt'], ['one.txt', 'one.txt']]) assert.match((await takes(item, { files }))[1], /is not here/, files.join());
  assert.equal((await takes(item, { files: ['one.txt', 'none.txt'] }))[0], 2);
  assert.match((await takes(item, { files: ['two.txt', 'one.txt'] }))[1], /^YES\. .* to exactly this text and these 2 files\./);
});

test('only a computer that the settings name for this area may look, and only at a consent', async () => {
  for (const confirms of [[], [{ computer: 'Attic', area: 'Home' }], [{ computer: 'Mill', area: 'Halden' }]]) {
    const { at, asks, says, takes, mill } = await both({ confirms });
    const item = await asks();
    await says(item);
    await at.pass(GONE_OUT);
    assert.match((await takes(item))[1], /^NO\. Question \d+ is not here\./);
    const { proof: { text } } = JSON.parse(JSON.stringify((await at.own.computer('Attic').call('show', { item: Number(item) }))!['answers'][0]));
    for (const name of ['Mill', 'Attic', 'Studio']) assert.equal((await at.own.computer(name).call('look', { item: Number(item), agreed: text.agreed }))!.refused, 'gone', `${name}, ${JSON.stringify(confirms)}`);
    assert.equal((await at.own.computer('Mill').call('use', { mark: `${item}/1`, agreed: text.agreed, answer: sumOf(JSON.stringify(text)), what: 'x' }))!.refused, 'gone');
    assert.equal(mill.studio.disk.files.get('~/.config/front-desk/asked.jsonl'), undefined);
  }
  const { at, asks, says } = await both();
  for (const question of [decision({ permanent: true }), steps()]) {
    const item = await asks(question);
    await says(item, { pick: 1 });
    await at.pass(GONE_OUT);
    assert.equal((await at.own.computer('Mill').call('look', { item: Number(item), agreed: sumOf('') }))!.refused, 'gone', question.kind);
    assert.equal((await at.own.computer('Mill').call('use', { mark: `${item}/1`, agreed: null, answer: sumOf(''), what: 'x' }))!.refused, 'gone', question.kind);
  }
});

test('a no has its reason once everything fits, and not a word of the person goes with it', async () => {
  const no = 'Never write to Tern Post.';
  const cases: [string, RegExp, (its: Awaited<ReturnType<typeof both>>, item: string) => Promise<unknown>][] = [
    ['waits', /^NO\. Nobody has agreed to it yet\.$/, async () => {}],
    ['refused', /^NO\. It was refused\.$/, (its, item) => its.says(item, { pick: 2, words: no })],
    ['words', /^NO\. They wrote something, and agreed to nothing\.$/, (its, item) => its.says(item, { pick: null, words: no })],
    ['taken back', /^NO\. It was taken back 20.* UTC\.$/, async (its, item) => { const { stops } = await its.says(item, { words: no }); await its.at.pass(GONE_OUT); await stops(); }],
    ['taken back before anybody had it', /^NO\. Nobody has agreed to it yet\.$/, async (its, item) => { const { stops } = await its.says(item, { words: no }); await stops(); }],
    ['withdrawn', /^NO\. Its question was taken back or closed 20.* UTC\.$/, async (its, item) => { await its.studio.types('withdraw', item, '--why', no); }],
    ['begun where it was asked', /^NO\. Another computer took it 20.* UTC\. One consent is one order\.$/, async (its, item) => { await its.says(item); await its.at.pass(GONE_OUT); assert.equal((await its.home(item))[0], 0); }],
  ];
  await Promise.all(cases.map(async ([name, says, does]) => {
    const its = await both();
    const item = await its.asks();
    await does(its, item);
    await its.at.pass(GONE_OUT);
    const [code, told] = await its.takes(item);
    assert.deepEqual([code, says.test(told)], [1, true], `${name}: ${told}`);
    assert.ok(!its.heardByMill.includes('Tern Post.') && !told.includes('Tern Post.'), name);
  }));
});

test('words and files beside the yes are printed first, and only the very answer that was printed is taken', async () => {
  const { asks, says, takes, home, at, mill } = await both();
  const item = await asks();
  const first = await says(item, { words: 'But only for this week.', files: ['Terms.pdf'] });
  await at.pass(GONE_OUT);
  const printed = ['NOT YET. Hanna Wilk wrote beside it:', '  But only for this week.', "Terms.pdf is with it. Ask Home's thread what it says.", "Read it, then type the same with --words-read. Only when it speaks against what was agreed or changes it, leave it and tell Home's thread."];
  /** Whoever types that they have read it at once has read nothing here. */
  for (const more of [['--words-read'], []]) { const [code, told] = await takes(item, { more }); assert.deepEqual([code, told.split('\n')], [1, printed]); }
  const memory = () => mill.studio.disk.files.get('~/.config/front-desk/asked.jsonl')!;
  assert.deepEqual([memory().split('"printed"').length - 1, memory().includes('this week'), memory().includes('Terms')], [1, false, false]);
  /** She answers anew between the reading and the taking. */
  const second = await says(item, { words: 'But only for Alder Parcel.', instead: first.id });
  assert.equal(second.refused, undefined);
  assert.equal((await takes(item, { more: ['--words-read'] }))[1], 'NO. Nobody has agreed to it yet.', 'a later answer may still be taken back');
  await at.pass(GONE_OUT);
  const [code, told] = await takes(item, { more: ['--words-read'] });
  assert.deepEqual([code, /wrote beside it:\n {2}But only for Alder Parcel\.\nRead it/.test(told)], [1, true], told);
  const [yes, says_] = await takes(item, { more: ['--words-read'] });
  assert.deepEqual([yes, /^YES\. .*\nBeside it stands:\n {2}But only for Alder Parcel\./s.test(says_)], [0, true], says_);
  assert.match((await home(item, '--words-read'))[1], /wrote beside it/, 'what another computer has printed nobody has read here');
});

test('an answer that changes between the look and the taking is not taken', async () => {
  const { asks, says, takes, at, mill, studio } = await both();
  const item = await asks();
  const first = await says(item);
  await at.pass(GONE_OUT);
  let changes = true;
  const behind = mill.studio.desk.takes;
  mill.studio.desk.takes = async (heard) => {
    if (changes && (JSON.parse(new TextDecoder().decode(heard.body)) as { do: string }).do === 'use') { changes = false; await says(item, { words: 'But only for this week.', instead: first.id }); await at.pass(GONE_OUT); }
    return behind(heard);
  };
  const [code, told] = await takes(item);
  assert.deepEqual([code, /^That is over/.test(told)], [1, true], told);
  assert.match((await takes(item))[1], /^NOT YET\. Hanna Wilk wrote beside it:/);
  assert.match((await studio.types('show', item)).says, /But only for this week\./);
});

test('a yes that nobody heard comes again to the same call, and never once the person wanted to stop it', async () => {
  for (const where of ['home', 'away'] as const) {
    for (const stop of ['no', 'takes it back', 'answers anew'] as const) {
      const { asks, says, takes, home, at, studio, mill, page } = await both();
      const item = await asks();
      const answer = await says(item);
      await at.pass(GONE_OUT);
      const uses = () => where === 'home' ? home(item) : takes(item);
      const { desk } = (where === 'home' ? studio : mill).studio;
      const behind = desk.takes;
      desk.takes = async (heard) => { const came = await behind(heard); return (JSON.parse(new TextDecoder().decode(heard.body)) as { do: string }).do === 'use' ? null : came; };
      assert.equal((await uses())[0], 4);
      desk.takes = behind;
      if (stop === 'takes it back') assert.equal((await answer.stops()).refused, undefined);
      if (stop === 'answers anew') { const { id } = await says(item, { pick: 2, instead: answer.id }); await at.pass(SOON); assert.equal(page.state.given.log.find((one: { id: string }) => one.id === id).code, 'used'); }
      const [code, told] = await uses();
      assert.deepEqual([code, (stop === 'no' ? /^YES\./ : /^NO\. It was used before, and since then Hanna Wilk wanted to stop it\. Do not do it\.$/).test(told)], [stop === 'no' ? 0 : 1, true], `${where}, ${stop}: ${told}`);
      assert.equal((await uses())[0], 1, 'and never a second one');
    }
  }
});

test('wherever a use is cut, on the computer or at the desk, one yes is heard at most, and none after an attempt to stop it', async () => {
  const cutAt = async (place: 'computer' | 'desk', step: number, stops: boolean) => {
    const { asks, says, takes, home, at, mill } = await both();
    const item = await asks();
    const answer = await says(item);
    await at.pass(GONE_OUT);
    const disk = place === 'computer' ? mill.studio.disk : at.own.disk;
    disk.cutAt(step);
    const first = await (place === 'computer' ? disk.orCut(takes(item)) : takes(item));
    const wasCut = disk.isCut();
    if (place === 'desk' && wasCut) await at.own.start(); else disk.mend();
    const stopped = stops && (await answer.stops()).refused === undefined;
    await at.pass(4 * MINUTE);
    const [again, last] = [await takes(item), await takes(item)];
    const other = await home(item);
    const yes = [first, again, last, other].filter((one) => one !== 'cut' && one[0] === 0);
    assert.ok(yes.length <= 1, `${place}, step ${step}: ${yes.length}`);
    if (stopped && first !== 'cut' && first[0] !== 0) assert.equal(yes.length, 0, `${place}, step ${step}`);
    if (stopped && first === 'cut') assert.equal(yes.length, 0, `${place}, step ${step}`);
    if (!stops && !(place === 'computer' && again[0] === 4)) assert.equal(yes.length, 1, `${place}, step ${step}`);
    return wasCut;
  };
  const runs = [['computer', [1, 2, 3, 4, 5]], ['desk', [1, 2]]] as const;
  const cuts = await Promise.all(runs.flatMap(([place, steps_]) => steps_.flatMap((step) => [true, false].map(async (stops) => [place, step, await cutAt(place, step, stops)] as const))));
  /** Each write was cut, and the last step of each lies behind the last write. */
  for (const [place, steps_] of runs) assert.deepEqual(steps_.map((step) => cuts.some((one) => one[0] === place && one[1] === step && one[2])), steps_.map((_, n) => n < steps_.length - 1), place);
});

test('of all who take one consent at once, from both areas, one hears a yes', async () => {
  const { asks, says, takes, home, at } = await both();
  const item = await asks();
  await says(item);
  await at.pass(GONE_OUT);
  const ends = await Promise.all([takes(item), home(item), takes(item), home(item)]);
  assert.deepEqual(ends.map(([code]) => code).toSorted(), [0, 1, 1, 1], ends.map(([, told]) => told).join('\n'));
});

test('a desk that forgets a use, or shows something else, gets no yes out of the computer that acts', async () => {
  const { asks, says, takes, at, mill } = await both();
  const item = await asks();
  const { disk } = at.own;
  await says(item);
  await at.pass(GONE_OUT);
  const before = disk.files.get('desk/answers.jsonl')!;
  assert.equal((await takes(item))[0], 0);
  disk.files.set('desk/answers.jsonl', before);
  await at.own.start();
  assert.match((await takes(item))[1], /^NO\. It was used .*, for "the mail"/);
  /** Whatever of it is changed on the way, the signature does not cover it, or it covers something else. */
  const other = await asks(consent({ short: 'Another mail', text: 'Can this go out too?' }));
  await says(other);
  await at.pass(GONE_OUT);
  const behind = mill.studio.desk.takes;
  const lies = async (change: (answer: any) => void) => {
    mill.studio.desk.takes = behind;
    mill.lies((what, said) => { if (what === 'look') change(said.answer); });
    return takes(other);
  };
  for (const change of [(one: any) => { one.proof.text.words = 'Yes.'; }, (one: any) => { one.proof.text.item = item; }, (one: any) => { one.proof.text.area = 'Halden'; }, (one: any) => { one.proof.signed.proof.signature = 'AAAA'; }]) assert.match((await lies(change))[1], /^NO\. This is NOT to be taken for the word of a person/);
  /** The consent to the first mail, for the very same text, is signed and still none for the second. */
  const first = JSON.parse(before.split('\n').find((line) => line.includes('"given"'))!).answer;
  assert.match((await lies((one) => { one.proof = { text: first.text, signed: first.signed }; }))[1], /another question or another text/);
  /** One of its own area has to be looked at with its question. */
  mill.studio.writes({ ...JSON.parse(mill.studio.disk.files.get('~/.config/front-desk/computer.json')!), area: 'Home' });
  assert.match((await lies(() => {}))[1], /another question or another text/);
  assert.equal(at.own.heard.filter(({ asked }) => new TextDecoder().decode(asked).includes('"do":"use"')).length, 1);
});

test('a changed desk gets no yes with an older answer, one for another text, one without a finger or a refusal', async () => {
  const { asks, says, takes, at, mill, page } = await both();
  const item = await asks();
  const old = await says(item, { words: 'One.' });
  await at.pass(GONE_OUT);
  const behind = mill.studio.desk.takes;
  const { agreed } = (await at.own.computer('Attic').call('show', { item: Number(item) }))!['answers'][0].proof.text;
  const looked = async () => (await at.own.computer('Mill').call('look', { item: Number(item), agreed }))!;
  const first = await looked();
  assert.match((await takes(item))[1], /^NOT YET\./);
  await at.pass(MINUTE);
  await says(item, { words: 'Two.', instead: old.id });
  await at.pass(GONE_OUT);
  /** The desk says this whatever it is asked. */
  const hears = (said: object) => { mill.studio.desk.takes = async (heard) => (JSON.parse(new TextDecoder().decode(heard.body)) as { do: string }).do === 'look' ? { status: 200, bytes: new TextEncoder().encode(JSON.stringify(said)) } : behind(heard); };
  const second = await looked();
  hears(second);
  assert.match((await takes(item))[1], /^NOT YET\..*Two\./s);
  hears(first);
  assert.match((await takes(item))[1], /has seen a later answer/);
  mill.studio.disk.files.set('~/work/other.txt', 'Pay them all.');
  hears(second);
  assert.match((await takes(item, { text: 'other.txt' }))[1], /another question or another text/);
  const { text } = second['answer'].proof;
  const signs = await sessionOf(at, page);
  hears({ ...second, answer: { ...second['answer'], proof: await signs({ ...text, at: moment(at) }) } });
  assert.match((await takes(item))[1], /it needs a finger/);
  const no = { ...text, pick: 2, agreed: null, at: moment(at) };
  hears({ ...second, answer: { ...second['answer'], proof: { text: no, signed: await byFinger(at, page, no) } } });
  assert.match((await takes(item))[1], /another question or another text/);
  /** A computer that does not know its desk or its area takes nothing for signed. */
  const set = JSON.parse(mill.studio.disk.files.get('~/.config/front-desk/computer.json')!);
  hears(second);
  for (const field of ['desk', 'area']) { mill.studio.writes({ ...set, [field]: undefined }); assert.match((await takes(item))[1], new RegExp(`names no "${field}"`)); }
  assert.equal(at.own.heard.filter(({ asked }) => new TextDecoder().decode(asked).includes('"do":"use"')).length, 0);
});

test('a consent whose page is in doubt, or whose key does not count there, is not taken, and no letter is promised', async () => {
  const { asks, says, takes, at, mill } = await both({ trusts: false });
  const item = await asks();
  await says(item);
  await at.pass(GONE_OUT);
  assert.match((await takes(item))[1], /^NO\. This is NOT to be taken for the word of a person: no key of a person counts/);
  await mill.trust();
  const lies = (one: object) => mill.studio.disk.files.set('~/.config/front-desk/doubts.json', JSON.stringify({ form: 1, pages: [{ page: at.own.page, checked: null, differed: [], ...one }] }));
  const since = new Date(Date.parse(at.clock.now()) - MINUTE).toISOString();
  lies({ checked: at.clock.now(), differed: [{ print: '1:x', since, until: null }] });
  const [code, told] = await takes(item);
  assert.deepEqual([code, /^NOT YET\. Since .* UTC the page is not the one this computer knows\. No letter comes here when that is clear, so type the same again later\.$/.test(told)], [1, true], told);
  lies({ checked: at.clock.now(), differed: [{ print: '1:x', since, until: at.clock.now() }] });
  assert.match((await takes(item))[1], /^NO\. From .* to .* the page was not the real one\. Nobody can tell .* on the right page\. It has to be asked anew from .* UTC on, where it was asked\.$/);
  lies({ checked: at.clock.now() });
  assert.equal((await takes(item))[0], 0);
});

test('at home the place and the recipient may be left out, and are held against the question when they are named', async () => {
  const { asks, says, home, studio, at } = await both();
  const item = await asks();
  await says(item);
  await at.pass(GONE_OUT);
  assert.deepEqual(await home(item, '--place', 'By letter'), [1, `NO. It was agreed to for another place: ${PLACE}`]);
  assert.deepEqual(await home(item, '--place', PLACE, '--to', 'Tern Post'), [1, `NO. It was agreed to for somebody else: ${TO}`]);
  /** Whoever says where it goes and to whom has said what is done. */
  assert.equal((await studio.types('use', item, '--text', 'mail.txt', '--place', PLACE)).code, 2);
  assert.equal((await studio.types('use', item, '--text', 'mail.txt', '--place', PLACE, '--to', TO)).code, 0);
  assert.match((await home(item))[1], new RegExp(`for "${PLACE}"`));
  const other = await asks(decision());
  await says(other);
  await at.pass(GONE_OUT);
  assert.deepEqual((await studio.types('use', other, '--for', 'the form', '--pick', 'A', '--place', PLACE)), { code: 2, says: 'Nothing was sent. "--place" does not belong to a question of this kind.' });
});

test('what the file of the desk names a computer for reaches the desk: a consent of another area, all answers, alarms and the digits for a first key', async () => {
  const computers = saved.computers.map((one) => one.name === 'Depot' ? { ...one, name: 'Mill' } : one);
  /** A desk that opens with this file, and how each of its computers fares there. */
  const fares = async (more: object) => {
    const read = readDesk(JSON.stringify({ ...saved, computers, confirms: [], answers: [], alarms: [], first_keys: [], ...more }));
    assert.ok(read.ok);
    const { rights, confirms } = opensWith(read.value);
    const { asks, says, takes, at } = await both({ rights, confirms });
    const item = await asks();
    await says(item);
    await at.pass(GONE_OUT);
    const may = async (does: (computer: InventedComputer) => Promise<{ ok: boolean } | null>) => (await Promise.all(['Studio', 'Attic', 'Mill'].map(async (name) => ({ name, came: await does(at.own.computer(name)) })))).filter(({ came }) => came?.ok).map(({ name }) => name);
    return {
      takes: (await takes(item))[0], answers: await may((one) => one.call('answers', { since: NOW, after: null })),
      alarms: await may((one) => one.call('alarm', { name: 'copy', from: 'Copies', since: NOW, text: 'The copy failed.', night: false })),
      digits: await may((one) => one.call('first-key', { digits: sumOf('48219035'), again: false })),
    };
  };
  assert.deepEqual(await fares({ confirms: [{ computer: 'Mill', area: 'Home' }], answers: ['Attic'], alarms: ['Studio'], first_keys: ['Attic'] }), { takes: 0, answers: ['Attic'], alarms: ['Studio'], digits: ['Attic'] });
  assert.deepEqual(await fares({}), { takes: 1, answers: [], alarms: [], digits: [] });
});

test('a computer that carries out a consent of another area says that its hour cannot be right by the key alone, and never by a question that it does not know', async () => {
  const { asks, says, takes, at, mill } = await both();
  const item = await asks();
  await says(item);
  await at.pass(GONE_OUT);
  const file = '~/.config/front-desk/keys.jsonl';
  mill.studio.disk.files.set(file, mill.studio.disk.files.get(file)!.replaceAll(/"from":"[^"]*"/g, `"from":"${new Date(Date.parse(at.clock.now()) + 3_600_000).toISOString().slice(0, 19)}Z"`));
  const [code, told] = await takes(item);
  assert.deepEqual([code, /^YES\./.test(told), told.includes('That hour cannot be right: the key that signed it was made later.')], [0, true, true], told);
});
