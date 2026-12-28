import assert from 'node:assert/strict';
import test from 'node:test';
import { SOON, studioIn } from '../../../sim/studio.ts';
import { ring } from '../../../sim/things/key-window.ts';
import { ASKS } from '../../../sim/worlds/hanna-asks.ts';
import { HERE, house } from '../../../sim/worlds/hanna-house.ts';
import { readCalls, writeCalls } from '../../../src/calls/offers.ts';
import { readAnswers, writeAnswers } from '../../../src/answers/offers.ts';
import { readPeople, writePeople } from '../../../src/people/offers.ts';
import { readQuestions, writeQuestions } from '../../../src/questions/offers.ts';
import { readTalk, writeTalk } from '../../../src/talk/offers.ts';
import answers from '../../saved/answers/answers/1.json' with { type: 'json' };
import told from '../../saved/answers/answers/1-told.json' with { type: 'json' };
import usedThere from '../../saved/answers/answers/1-used-there.json' with { type: 'json' };
import people from '../../saved/people/people/1.json' with { type: 'json' };
import compared from '../../saved/people/people/1-compared.json' with { type: 'json' };
import away from '../../saved/people/people/1-away.json' with { type: 'json' };
import firstKey from '../../saved/people/people/1-first-key.json' with { type: 'json' };
import calls from '../../saved/calls/calls/1.json' with { type: 'json' };
import questions from '../../saved/questions/questions/1.json' with { type: 'json' };
import closing from '../../saved/questions/questions/1-closing.json' with { type: 'json' };
import eachLine from '../../saved/desk/journals/1-each-line.json' with { type: 'json' };
import withdrawn from '../../saved/desk/journals/1-withdrawn.json' with { type: 'json' };
import whole from '../../saved/desk/journals/1.json' with { type: 'json' };
import day from '../../saved/desk/journals/1-of-0.1.0.json' with { type: 'json' };
import answersBack from '../../saved/answers/answers/1-went-back.json' with { type: 'json' };
import questionsBack from '../../saved/questions/questions/1-went-back.json' with { type: 'json' };
import answersThen from '../../saved/answers/answers/1-of-0.1.0.json' with { type: 'json' };
import peopleThen from '../../saved/people/people/1-of-0.1.0.json' with { type: 'json' };
import questionsThen from '../../saved/questions/questions/1-of-0.1.0.json' with { type: 'json' };
import talkThen from '../../saved/talk/talk/1-of-0.1.0.json' with { type: 'json' };
import talk from '../../saved/talk/talk/1.json' with { type: 'json' };
import coordinated from '../../saved/talk/talk/1-coordinator.json' with { type: 'json' };
import alarms from '../../saved/talk/talk/1-alarms.json' with { type: 'json' };

const MINUTE = 60_000;
const FORMS = { people: { saved: [...people, ...away, ...compared, ...firstKey], read: readPeople, write: writePeople }, answers: { saved: [...answers, ...told, ...usedThere, ...answersBack], read: readAnswers, write: writeAnswers }, questions: { saved: [...questions, ...closing, ...questionsBack], read: readQuestions, write: writeQuestions }, talk: { saved: [...talk, ...coordinated, ...alarms], read: readTalk, write: writeTalk } };
/** `1-each-line.json` holds lines that the desk before the areas wrote in its own tests: every kind it had, with each field once empty and once filled where it wrote both. Every kind of line that these forms have. One that came later has its example in a file of its own. */
const KINDS = {
  people: ['away', 'compared', 'device', 'digits', 'end', 'expects', 'first-key', 'gone', 'key', 'let-in', 'mine', 'person', 'read', 'second-key', 'thrown', 'wrong', 'wrong-digits'],
  answers: ['back', 'clear', 'clear-letter', 'done', 'given', 'late', 'later', 'later-letter', 'later-told', 'letter', 'note', 'now', 'opened', 'refused', 'replied', 'sent', 'unsaid', 'used', 'used-there', 'went-back'],
  questions: ['asked', 'changed', 'closing', 'news', 'same', 'went-back', 'withdrawn'],
  talk: ['again', 'alarm', 'answered', 'got', 'letter', 'over', 'said', 'told', 'typed'],
};
/** What came later to a kind that was there. A line from before is read without it. */
const LATER: Readonly<Record<string, readonly string[]>> = { withdrawn: ['cites', 'tells', 'crossing'], wrong: ['device'] };
/** The lines that version 0.1.0 wrote, the first one that was installed: every kind that it had, with each field once empty and once filled where it wrote both. */
const THEN = { people: peopleThen, answers: answersThen, questions: questionsThen, talk: talkThen };
const linesOf = (name: keyof typeof FORMS) => FORMS[name].saved.map((line) => JSON.stringify(line));

test('what an older desk wrote is read to the last letter, each kind of line of each journal', () => {
  for (const name of ['people', 'answers', 'questions', 'talk'] as const) {
    const { saved, read, write } = FORMS[name];
    const all = [...saved, ...eachLine[name], ...THEN[name]];
    assert.deepEqual([...new Set(all.map(({ kind }) => kind))].sort(), KINDS[name], name);
    for (const line of all.map((one) => JSON.stringify(one))) { const came = read(line); assert.ok(came.ok, line); assert.equal(write(came.value as never), line); }
  }
});

test('a line that lacks something, or has another number, is not read', () => {
  for (const name of ['people', 'answers', 'questions', 'talk'] as const) {
    const { saved, read } = FORMS[name];
    for (const line of [...saved, ...eachLine[name], ...THEN[name]]) {
      const whole = line as Record<string, unknown>;
      assert.equal(read(JSON.stringify({ ...whole, form: 2 })).ok, false);
      for (const field of Object.keys(whole).filter((one) => !LATER[line.kind]?.includes(one))) assert.equal(read(JSON.stringify({ ...whole, [field]: undefined })).ok, false, `${name}: ${line.kind} without ${field}`);
    }
  }
});

test('where an older desk called its devices is read to the last letter, and nothing that lacks a part', () => {
  const came = readCalls(JSON.stringify(calls));
  assert.ok(came.ok);
  assert.deepEqual(JSON.parse(writeCalls(came.value)), calls);
  const [device, ...others] = calls.devices;
  const isRead = (one: object) => readCalls(JSON.stringify({ ...calls, devices: [one, ...others] })).ok;
  for (const field of Object.keys(device!)) assert.equal(isRead({ ...device, [field]: undefined }), false, field);
  for (const field of Object.keys(device!.called[0]!)) assert.equal(isRead({ ...device, called: [{ ...device!.called[0], [field]: undefined }] }), false, field);
  assert.equal(readCalls(JSON.stringify({ ...calls, form: 2 })).ok, false);
});

test('a desk that finds what an older one wrote goes on from there, and one with a damaged line does not start and names it', async () => {
  const at = await house(['returns', 'mail', 'label', 'money']);
  /** Nobody has the private half of the keys in the examples, so Hanna gets one more. */
  const held = ring('a newer key');
  await at.own.lets('Hanna Wilk', held, 'phone');
  at.own.writePeopleDown();
  const newer = at.disk.files.get('desk/people.jsonl')!.trimEnd().split('\n').at(-1)!;
  for (const [name, more] of [['people', [newer]], ['answers', []], ['talk', []]] as const) at.disk.files.set(`desk/${name}.jsonl`, [...linesOf(name), ...more].map((line) => `${line}\n`).join(''));
  await at.own.start();
  const page = await at.browser('Hanna Wilk', 'phone', { keys: held });
  const { log, keys, removed } = page.state.given as { log: { kind: string; text?: string }[]; keys: unknown[]; removed: unknown[] };
  assert.deepEqual([keys.length, removed.length], [3, 1]);
  assert.deepEqual(log.filter(({ kind }) => ['mine', 'typed', 'coordinator'].includes(kind)).map(({ kind, text }) => [kind, text]), [['mine', 'What has changed since Monday?'], ['coordinator', 'Two labels are new.'], ['mine', 'And the prices?'], ['typed', 'And the week before?'], ['coordinator', 'Everything went out.']]);
  const [first, ...rest] = linesOf('answers');
  at.disk.files.set('desk/answers.jsonl', `${[first, '{"form":1,"kind":"given"', ...rest].join('\n')}\n`);
  await assert.rejects(at.own.start(), /answers|damaged-line:2/);
});

test('five wrong tries that an older desk wrote, with no word on which device, close a new key on every device', async () => {
  const at = await house(['returns']);
  const [phone, desk] = [await at.browser('Hanna Wilk'), await at.browser('Hanna Wilk', 'computer')];
  await phone.asks('hand-in', { do: 'wait-for-device' });
  const tablet = await at.browser(null, 'tablet', { keys: ring('her tablet', 'none') });
  await tablet.press('add-device');
  const tries = async (digits: string) => Promise.all([phone, desk].map(async (page) => (await page.asks('hand-in', { do: 'compare', digits }))!.said));
  assert.deepEqual(await tries('1'.repeat(20)), [{ refused: 'other-digits' }, { refused: 'other-digits' }]);
  const file = 'desk/people.jsonl';
  const lines = at.disk.files.get(file)!.trimEnd().split('\n');
  const isWrong = (line: string) => JSON.parse(line).kind === 'wrong';
  const { device: _, ...older } = JSON.parse(lines.find(isWrong)!);
  at.disk.files.set(file, [...lines.filter((line) => !isWrong(line)), ...Array(5).fill(JSON.stringify(older))].map((line) => `${line}\n`).join(''));
  await at.own.start();
  assert.deepEqual(await tries('1'.repeat(20)), [{ refused: 'unknown-key' }, { refused: 'unknown-key' }]);
});

/** A house whose desk finds this folder. There were no areas then: the settings of today name those of each person, with the keys that they had named. Hanna has one more key, for nobody has the private half of those in the examples. */
async function opensFolder(older: Record<'people' | 'questions' | 'answers' | 'talk', readonly object[]>, now = '2026-12-23T06:00:00.000Z') {
  const at = await house([], [], { ...HERE, now });
  const held = ring('a newer key');
  await at.own.lets('Hanna Wilk', held, 'computer');
  at.own.writePeopleDown();
  const newer = JSON.parse(at.disk.files.get('desk/people.jsonl')!.trimEnd().split('\n').at(-1)!);
  for (const name of ['people', 'questions', 'answers', 'talk'] as const) at.disk.files.set(`desk/${name}.jsonl`, [...older[name], ...name === 'people' ? [newer] : []].map((line) => `${JSON.stringify(line)}\n`).join(''));
  const lines = at.disk.files.get('desk/people.jsonl')!.trimEnd().split('\n').map((line) => JSON.parse(line));
  const keysOf = (name: string) => lines.filter(({ kind, person }) => kind === 'key' && person === name).map(({ entry, about }) => ({ entry, about }));
  at.own.settled = lines.filter(({ kind }) => kind === 'person').map(({ person }) => ({ person: { ...person, areas: ['Home'] }, keys: keysOf(person.name) }));
  return { at, held };
}

test('the newest desk opens the whole folder of an older one: the same answers, nothing goes out twice, and the same device is called', async () => {
  const { at, held } = await opensFolder(whole);
  at.disk.files.set('desk/calls.json', JSON.stringify(whole.calls));
  for (const [sum, text] of Object.entries(whole.files)) at.disk.files.set(`files/${sum}`, text);
  await at.own.start();
  const page = await at.browser('Hanna Wilk', 'computer', { keys: held });
  await at.pass(5 * MINUTE);
  /** What the page heard then, but for one word that it hears no more: `area` stands in the question now. */
  const said = whole.said.map((one) => Object.fromEntries(Object.entries(one).filter(([name]) => name !== 'area')));
  assert.deepEqual(page.state.given.log, said);
  assert.deepEqual([at.services.asked, Object.values(at.projects).flatMap(({ answers: all }) => all), at.own.coordinator.got], [0, [], []]);
  /** While she looks at the page nobody calls her. */
  page.close();
  const item = await at.projects['returns']!.ask(ASKS.returns());
  await at.pass(5 * MINUTE);
  assert.deepEqual([item, [...at.services.came].map(([to, calls]) => [to, calls.length])], ['143', [[whole.calls.devices[0]!.to.endpoint, 1]]]);
});

test('a desk opens a folder in which an older one wrote that a question was withdrawn and what somebody did in another area', async () => {
  const { at, held } = await opensFolder(withdrawn);
  await at.own.start();
  const page = await at.browser('Hanna Wilk', 'computer', { keys: held });
  await at.pass(5 * MINUTE);
  assert.deepEqual([page.state.given.waits, at.own.noTalk], [[], []]);
  const came = await at.own.computer('Studio').call('show', { item: 141 });
  /** Whoever asked took it back, so nobody else closed it, and no letter goes out about it now. */
  assert.deepEqual(came?.['ended'], { at: '2026-12-23T04:58:00.000Z', why: 'settled-in-a-chat', says: 'They settled it.', quotes: 'Make it 30 days.', cites: null });
  assert.deepEqual(Object.values(at.projects).flatMap(({ answers: all }) => all), []);
  assert.equal(await at.projects['returns']!.ask(ASKS.returns()), '142');
});

test('both folders of a day under version 0.1.0 open here: its answers are signed, what was used up stays so, nothing goes out twice, and its letter is still known', async () => {
  const { at, held } = await opensFolder(day.desk, day.now);
  for (const [name, content] of Object.entries(day.files)) at.disk.files.set(`files/${name}`, content);
  await at.own.start();
  const { coordinator } = day.computer['computer.json'];
  const { studio, types, thread } = await studioIn(at, { called: 'Attic', trusts: false, wants: { coordinator } });
  const lead = studio.threads.opens({ id: 'thread-home', title: coordinator, project: 'depots' });
  for (const [name, what] of Object.entries(day.computer)) studio.disk.files.set(`~/.config/front-desk/${name}`, Array.isArray(what) ? what.map((line) => `${JSON.stringify(line)}\n`).join('') : JSON.stringify(what));
  studio.disk.files.set('~/work/mail.txt', day.mail);
  await studio.carries();
  const page = await at.browser('Hanna Wilk', 'computer', { keys: held });
  await at.pass(5 * MINUTE);
  const log = async () => { await page.sight(true); return page.state.given.log.filter(({ kind }: { kind: string }) => kind !== 'working'); };
  /** The advice to make a second key is over, for now she has one. */
  assert.deepEqual([at.own.failed, at.own.noTalk, await log(), thread.got, lead.got], [[], [], day.said.filter(({ kind }) => kind !== 'second-key'), [], []]);
  const { first, mail } = day.items;
  const [shown, used] = [await types('show', first), await types('use', mail, '--for', 'the mail', '--text', 'mail.txt')];
  assert.ok(shown.code === 0 && /The signature is that of Hanna Wilk/.test(shown.says) && shown.says.includes('Not on Sundays.'), shown.says);
  assert.deepEqual([used.code, /used/.test(used.says)], [1, true], used.says);
  /** The turn that 0.1.0 began with its letter ends only now. */
  const [letter] = day.lead;
  lead.got.push(letter!);
  lead.turns.push({ ended: at.clock.now(), isCut: false, said: [{ by: 'command', text: letter!, id: 'said-1', at: day.now, files: [] }], last: { id: 'told-1', at: at.clock.now(), text: 'Both went out.' } });
  await at.pass(2 * SOON);
  assert.deepEqual([(await log()).at(-1).text, lead.got.length], ['Both went out.', 1]);
  /** A computer that no longer knows what it found good judges it anew, and to the same end. */
  const asked = '~/.config/front-desk/asked.jsonl';
  const kept = studio.disk.files.get(asked)!.split('\n').filter((line) => line !== '' && (JSON.parse(line) as { kind: string }).kind !== 'good');
  studio.disk.files.set(asked, kept.map((line) => `${line}\n`).join(''));
  assert.deepEqual(await types('show', first), shown);
});
