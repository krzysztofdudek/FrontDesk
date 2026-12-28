import assert from 'node:assert/strict';
import test from 'node:test';
import { REPLIES } from '../../../src/questions/offers.ts';
import { agentsComputer } from '../../../sim/command.ts';
import { contentOf } from '../../../sim/things/computer.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';

/** What an agent writes into its file, with nothing that may be left out. */
const DECISION = {
  kind: 'decision', short: 'Days for a return', text: 'How long can a customer send things back?', context: 'The form tells a customer how many days are left.',
  options: [{ choice: '30 days', leads: 'A later return goes to a person.', recommended: 'Nine of ten come within 21 days.' }, { choice: '14 days', leads: 'The shortest the law allows.' }], details: 'Up to 60 are allowed.', permanent: false,
};
const CONSENT = { kind: 'consent', short: 'A mail to three carriers', text: 'Can this mail go to three carriers?', context: 'They need our volumes first.', agree: 'mail.txt', place: 'By mail, from your address', to: 'Alder Parcel', details: 'All three were asked last year.' };
const STEPS = { kind: 'steps', short: 'Messages to customers', text: 'Switch on text messages', context: 'The provider lets only you sign in.', steps: [{ text: 'Open the settings and sign in.', open: 'https://textprovider.example/settings' }] };

/** The computer Studio, with the real desk of an invented house behind it. */
async function studio(more: Parameters<typeof agentsComputer>[0] = {}) {
  const at = await house([]);
  const computer = agentsComputer({ desk: { ask: at.own.ask, clock: at.clock }, ...more });
  computer.lays('mail.txt', 'Good morning,\n\nplease send your price.\n');
  const asks = (what: object, ...words: string[]) => { computer.lays('question.json', what); return computer.types('ask', 'question.json', ...words); };
  return { at, own: at.own, computer, asks, kept: async (item: number) => (await at.own.computer('Attic').call('show', { item }))!, waits: async () => (await at.own.computer('Attic').call('status', {}))!.waits };
}

test('a lead asks one question of each kind with what it has to say and no more, and gets its number at once', async () => {
  const { asks, kept } = await studio();
  for (const [n, what] of [DECISION, CONSENT, STEPS].entries()) {
    const { code, says } = await asks(what);
    assert.deepEqual([code, says], [0, `${141 + n}. Go on with what does not wait for it. The answer comes into this thread.`]);
    const { question, thread } = await kept(141 + n);
    assert.deepEqual([question.project, question.kind, question.shown.text, thread.title], ['Returns portal', what.kind, what.text, 'Returns portal • Lead']);
  }
  assert.deepEqual([(await kept(141)).question.shown.permanent, (await kept(142)).question.shown.permanent], [false, true]);
});

test('the same comes in by itself, with "-" in the place of the file', async () => {
  const { computer, kept } = await studio();
  computer.lays('elsewhere.json', DECISION);
  assert.equal((await computer.types('ask', '-')).code, 0);
  assert.equal((await kept(141)).question.shown.short, DECISION.short);
});

test('whoever is no lead says whose question it is, and outside T3 is told how to wait for the answer', async () => {
  const { asks, computer, kept } = await studio({ thread: null });
  const { code, says } = await asks(DECISION);
  assert.equal(code, 2);
  assert.match(says, /^Not asked\. "project" is missing/);
  const named = await asks(DECISION, '--project', 'Depots');
  assert.match(named.says, /^141\. Go on .*front-desk wait 141$/);
  assert.equal((await asks({ ...DECISION, short: 'Another', project: 'Orchard' })).code, 0);
  assert.deepEqual([(await kept(141)).question.project, (await kept(142)).question.project, (await kept(142)).thread], ['Depots', 'Orchard', null]);
  assert.equal((await computer.types('list')).says.split('\n').length, 2);
});

test('files go along with their names, and the same bytes are there', async () => {
  const { computer, asks, kept, own } = await studio();
  computer.disk.files.set('~/work/shots/The form.png', String.fromCharCode(...contentOf('The form.png')));
  assert.equal((await asks({ ...DECISION, files: [{ path: 'shots/The form.png', says: 'The form as a customer sees it' }] })).code, 0);
  const [file] = (await kept(141)).question.shown.files;
  assert.deepEqual([file.name, file.type, file.says, file.goes_out], ['The form.png', 'image/png', 'The form as a customer sees it', false]);
  assert.equal(await own.computer('Attic').piece(file.sha256), new TextDecoder().decode(contentOf('The form.png')));
});

test('whatever does not fit is refused before anything leaves, with its place and with what belongs there', async () => {
  const { computer, asks, own } = await studio();
  const bad: readonly (readonly [unknown, RegExp])[] = [
    ['{ "kind": ', /not JSON/], ['[]', /The question does not fit/],
    [{ ...DECISION, short: undefined }, /"short" is missing\. There belongs: the matter in at most 45 characters/],
    [{ ...DECISION, short: 'a'.repeat(46) }, /"short" has 46 characters, and 45 fit\.$/],
    [{ ...DECISION, context: ' ' }, /"context" is empty/],
    [{ ...DECISION, title: 'Days' }, /"title" is no field of such a question/],
    [{ ...DECISION, options: [DECISION.options[0], { choice: '14 days' }] }, /"options\[1\]\.leads" is missing\. There belongs: what happens then\./],
    [{ ...DECISION, options: [DECISION.options[0]] }, /"options" does not fit\. There belongs: two to four answers/],
    [{ ...DECISION, weight: 2 }, /"stands" does not fit\. There belongs: what waits, in one sentence/],
    [{ ...CONSENT, permanent: false }, /"permanent" does not fit\. There belongs: false when/],
    [{ ...DECISION, files: [{ path: 'none.png' }] }, /"files\[0\]\.path": there is no none\.png/],
    [{ ...DECISION, files: [{ file: 'none.png' }] }, /"files\[0\]\.file" is no field/],
    [{ ...DECISION, details: undefined }, /"details" is missing\. There belongs: for an expert/],
    [{ ...DECISION, permanent: undefined }, /"permanent" is missing\. There belongs: false when it can be undone/],
    [{ ...DECISION, options: DECISION.options.map((one) => ({ ...one, recommended: 'So.' })) }, /"options": two are recommended\. Advise one\./],
    [{ ...CONSENT, agree: 'none.txt' }, /"agree": there is no none\.txt\./], [{ ...CONSENT, agree: undefined }, /"agree" is missing/], [{ ...CONSENT, to: undefined }, /"to" is missing\. There belongs: who gets it/],
    [{ ...CONSENT, agree: { text: 'Good morning' } }, /"agree" does not fit\. There belongs: the path of the text/],
    [{ ...DECISION, files: ['none.png'] }, /"files\[0\]" does not fit/],
    [{ ...DECISION, project: 7 }, /"project" does not fit/],
  ];
  for (const [what, how] of bad) {
    computer.lays('question.json', what);
    const { code, says } = await computer.types('ask', 'question.json');
    assert.deepEqual([code, how.test(says)], [2, true], says);
    assert.match(says, /^Not asked\. (?!\d)/);
  }
  assert.equal(own.heard.filter(({ door }) => door === 'computer').length, 0);
  /** All of it comes back at once, each place in a line of its own. */
  const all = await asks({ ...DECISION, short: 'a'.repeat(61), details: undefined, options: [DECISION.options[0], { choice: 'b'.repeat(130), leads: '' }], files: [{ path: 'none.png' }, { path: 'mail.txt', says: 'c'.repeat(301) }], weight: 9 });
  assert.deepEqual([all.code, all.says.split('\n').map((line) => line.replace(/ There belongs.*/, ''))], [2, ['Not asked. 6 things to mend:', '"files[0].path": there is no none.png.', '"short" has 61 characters, and 45 fit.', '"details" is missing.', '"options[1].choice" has 130 characters, and 120 fit.', '"files[1].says" has 301 characters, and 300 fit.', '"weight" does not fit.']], all.says);
  /** Only the desk knows who is here, so that comes back from there. */
  const { code, says } = await asks({ ...DECISION, for: 'Nobody Here' });
  assert.deepEqual([code, /"for" does not fit\. There belongs: the name of the person/.test(says)], [2, true], says);
});

test('a question that is typed again is there once: after a reply that got lost, after a cut, and by mistake', async () => {
  const { asks, own, waits, computer } = await studio();
  own.loses.add('computer');
  const lost = await asks(DECISION);
  assert.equal(lost.code, 4);
  assert.match(lost.says, /nobody knows whether this arrived\. Type exactly the same again/);
  own.loses.clear();
  assert.match((await asks(DECISION)).says, /^141\. Go on with what does not wait for it\. The answer comes into this thread\.$/);
  assert.equal((await asks(DECISION)).says, '141. You have asked this already, and it still waits.');
  assert.equal(await waits(), 1);
  assert.equal((await computer.types('withdraw', '141', '--why', 'It was settled.')).code, 0);
  const over = await asks(DECISION);
  assert.equal(over.code, 0);
  assert.match(over.says, /^141\. You asked exactly this before, and it was withdrawn/);
  assert.match((await asks({ ...DECISION, context: 'The law has changed since.' })).says, /^142\. Go on/);
});

test('a desk that shows another question than the one it took is told as a fault, and one that falls silent then is asked again', async () => {
  const { computer, at } = await studio();
  computer.lays('question.json', DECISION);
  /** The desk behind it is right; on the way back somebody changes what it says. */
  const asks = async (changes: (said: { print?: string; question?: { print: string; project: string; shown: { text: string } } }) => unknown) => {
    const way = agentsComputer({ desk: { clock: at.clock, ask: (async (heard) => {
      const came = await at.own.ask(heard);
      const said = came && JSON.parse(new TextDecoder().decode(came.bytes)) as Parameters<typeof changes>[0];
      return came && said && changes(said) === 'silent' ? null : came && { ...came, bytes: new TextEncoder().encode(JSON.stringify(said)) };
    }) as typeof at.own.ask } });
    way.lays('question.json', DECISION);
    return { ...await way.types('ask', 'question.json'), knows: () => way.disk.files.get('~/.config/front-desk/asked.jsonl') };
  };
  const nought = `1:${'0'.repeat(64)}`;
  for (const change of [
    (said: { print?: string }) => { if (said.print) said.print = nought; },
    (said: { print?: string; question?: { print: string } }) => { if (said.print) said.print = nought; if (said.question) said.question.print = nought; },
    (said: { question?: { shown: { text: string } } }) => { if (said.question) said.question.shown.text = 'Shall everything be paid?'; },
  ]) {
    const { code, says, knows } = await asks(change);
    assert.deepEqual([code, /what it shows under that number is not what was sent from here.*tell the owner/.test(says), knows()], [5, true, undefined], says);
  }
  const { code, says } = await asks((said) => said.question ? 'silent' : null);
  assert.deepEqual([code, /took the question as 141 and then fell silent.*Type exactly the same again/.test(says)], [4, true], says);
  assert.equal((await computer.types('ask', 'question.json')).code, 0);
});

test('a script reads what waits in the form of the desk, and no question is typed with the number that it had elsewhere', async () => {
  const { asks, computer } = await studio();
  const { code, says } = await asks({ ...DECISION, was: '87' });
  assert.deepEqual([code, /"was"/.test(says)], [2, true], says);
  assert.equal((await asks(DECISION)).code, 0);
  const list = await computer.types('list', '--all', '--json');
  const said = JSON.parse(list.says) as { questions: readonly { item: number; shown: { was: null; short: string } }[] };
  assert.deepEqual([list.code, REPLIES.list(said)], [0, null]);
  assert.deepEqual(said.questions.map(({ item, shown: { was, short } }) => [item, was, short]), [[141, null, DECISION.short]]);
});

test('a question can be tried without being asked', async () => {
  const { asks, waits, computer } = await studio();
  assert.deepEqual(await asks(DECISION, '--check'), { code: 0, says: 'It fits, and the desk takes questions now. Nothing was asked.' });
  assert.equal((await asks({ ...DECISION, short: '' }, '--check')).code, 2);
  assert.equal(await waits(), 0);
  computer.desk.silent = true;
  assert.equal((await asks(DECISION, '--check')).code, 3);
});

test('a desk that is silent, or does not know this computer, takes nothing, and the agent is told to ask in the chat', async () => {
  const { computer, asks, own } = await studio();
  computer.desk.silent = true;
  const silent = await asks(DECISION);
  assert.deepEqual([silent.code, /does not answer\. Ask in the chat/.test(silent.says), own.heard.length], [3, true, 0]);
  computer.desk.silent = false;
  for (const lost of ['no such name', 'unknown certificate'] as const) {
    computer.desk.lost = lost;
    const { code, says } = await asks(DECISION);
    assert.deepEqual([code, /does not answer/.test(says), own.heard.length], [3, false, 0], says);
  }
  computer.desk.lost = null;
  computer.disk.files.set('~/.config/front-desk/key', 'the computer Cellar');
  for (const come of [await asks(DECISION), await computer.types('status'), await computer.types('list')]) {
    assert.equal(come.code, 3);
    assert.match(come.says, /The desk does not know this computer.*has to give it this key: [\w-]{87}\. Ask in the chat\./s);
  }
  assert.equal((await agentsComputer({ settings: null }).types('list')).code, 3);
});

test('a question gets another wording and is taken back, and what is over can be neither', async () => {
  const { at, computer, asks, kept, waits } = await studio();
  await asks(DECISION);
  computer.lays('better.json', { ...DECISION, short: 'Days for sending back' });
  /** The new wording has an hour of its own. */
  await at.clock.pass(60_000);
  assert.deepEqual(await computer.types('change', '141', 'better.json'), { code: 0, says: 'Question 141 has the new wording.' });
  const { question } = await kept(141);
  assert.equal(question.shown.short, 'Days for sending back');
  /** The same once more changes nothing, and calls nobody anew. */
  await at.clock.pass(60_000);
  assert.deepEqual(await computer.types('change', '141', 'better.json'), { code: 1, says: 'These are the same words. Nothing changed.' });
  assert.equal((await kept(141)).question.print, question.print);
  assert.deepEqual(await computer.types('withdraw', '141', '--why', 'They settled it.', '--quotes', 'Make it 30 days.'), { code: 0, says: 'Question 141 is withdrawn. Nobody can answer it any more.' });
  assert.deepEqual([(await kept(141)).ended.quotes, await waits()], ['Make it 30 days.', 0]);
  for (const words of [['withdraw', '141', '--why', 'Once more.'], ['change', '141', 'better.json'], ['withdraw', '9', '--why', 'It never was.']]) {
    const { code, says } = await computer.types(...words);
    assert.deepEqual([code, /There is no open question of that number/.test(says)], [1, true], words.join(' '));
  }
  assert.equal(await waits(), 0);
});

test('what changes something is typed again after a silence and counts once, and nothing leaves that this computer could not write down', async () => {
  const { computer, asks, own, kept } = await studio();
  await asks(DECISION);
  own.loses.add('computer');
  computer.lays('better.json', { ...DECISION, short: 'Days for sending back' });
  const names = () => own.heard.map(({ asked }) => JSON.parse(new TextDecoder().decode(asked)) as { do: string; id?: string }).filter((one) => one.do === 'withdraw').map(({ id }) => id);
  assert.equal((await computer.types('withdraw', '141', '--why', 'It was settled.')).code, 4);
  own.loses.clear();
  assert.equal((await computer.types('withdraw', '141', '--why', 'It was settled.')).code, 0);
  assert.deepEqual([names().length, new Set(names()).size], [3, 1]);
  /** Now the desk has answered, so the same words are meant anew. */
  assert.equal((await computer.types('withdraw', '141', '--why', 'It was settled.')).code, 1);
  assert.equal(new Set(names()).size, 2);
  await asks({ ...DECISION, short: 'Another' });
  /** A new wording that arrived in silence is new to whoever types it again. */
  const behind = computer.desk.takes;
  computer.desk.takes = async (heard) => { const came = await behind(heard); return JSON.parse(new TextDecoder().decode(heard.body)).do === 'change' ? null : came; };
  assert.equal((await computer.types('change', '142', 'better.json')).code, 4);
  computer.desk.takes = behind;
  /** Until then the question reads otherwise here, and whoever looks hears what to do first. */
  for (const words of [['show', '142'], ['list', '--all'], ['files', '142', 'here']]) assert.match((await computer.types(...words)).says, /reads? otherwise.*[^]*If you changed (?:it|one that reads otherwise) and heard nothing of that, first type the same change again\./, words[0]);
  assert.deepEqual([(await computer.types('change', '142', 'better.json')).says, (await computer.types('change', '142', 'better.json')).says], ['Question 142 has the new wording.', 'These are the same words. Nothing changed.']);
  const before = own.heard.length;
  computer.disk.shut.add('~/.config/front-desk/asked.jsonl');
  const shut = await computer.types('withdraw', '142', '--why', 'It was settled.');
  assert.deepEqual([shut.code, /so it sent nothing/.test(shut.says), own.heard.length], [5, true, before]);
  assert.equal((await kept(142)).ended, null);
});

test('what waits is told by number, for the project of the lead or for all', async () => {
  const { computer, asks } = await studio();
  assert.deepEqual(await computer.types('list'), { code: 0, says: 'No question of Returns portal waits.' });
  await asks(DECISION);
  await asks({ ...CONSENT, project: 'Carrier rates' });
  assert.match((await computer.types('list')).says, /^141  \d{4}-\d\d-\d\d \d\d:\d\d UTC  Returns portal: Days for a return \(waits\)$/);
  assert.equal((await computer.types('list', '--all')).says.split('\n').length, 2);
});

test('a lead that has asked already and names the number is not sent to the page again', async () => {
  const { computer, asks } = await studio();
  const ends = (text: string) => computer.hook('end', 'claude', { stop_hook_active: false, last_assistant_message: text });
  await asks(DECISION);
  assert.deepEqual(await ends('I asked how long a return may take, question 141. Shall it be 30 days?'), { code: 0, says: '{}' });
  for (const text of ['There are 1141 returns. Shall I go on?', 'It costs 141,50. Shall I go on?', 'Shall I go on?']) assert.match((await ends(text)).says, /"decision":"block"/, text);
});

test('each template names every field of its kind, and what is filled in after it is taken', async () => {
  const { computer, asks } = await studio();
  computer.disk.files.set('~/work/a.png', 'a picture');
  const values: Record<string, unknown> = { ...DECISION, ...CONSENT, ...STEPS, details: 'Up to 60.', files: [{ path: 'a.png', says: 'The form' }], weight: 1, stands: 'The form waits.', stands_short: 'the form', meanwhile: 'I build the rest.', without: 'It stays closed.', project: 'Depots', for: 'Hanna Wilk', links: ['https://example.com/law'], by: '2031-03-10T16:00:00.000Z', does: 'It goes out.' };
  for (const [kind, permanent] of [['decision', 'It is law.'], ['consent', 'It is law.'], ['steps', undefined]] as const) {
    const { code, says } = await computer.types('template', kind);
    assert.equal(code, 0);
    const names = [...Object.keys(JSON.parse(says.split('\n\n')[0] ?? '') as object), ...[...says.split('\n\n').slice(1).join('').matchAll(/^Only.*|^Seldom.*/gm)].flatMap(([line]) => [...line.matchAll(/"([a-z]+)"(?= \(|,|\.)/g)].map(([, name]) => name as string)).filter((name) => name in values)];
    const { code: end, says: why } = await asks({ ...Object.fromEntries(names.map((name) => [name, values[name]])), kind, ...permanent === undefined ? {} : { permanent }, short: kind });
    assert.equal(end, 0, why);
  }
  for (const words of [[], ['decision', 'steps'], ['question']]) assert.equal((await computer.types('template', ...words)).code, 2);
});

test('a line that is typed wrongly does nothing and says how it is typed', async () => {
  const { computer, own } = await studio();
  for (const [words, how] of [[['ask'], /takes the file/], [['ask', 'none.json'], /There is no none\.json/], [['ask', 'a', 'b'], /takes no "b"/], [['change', 'x', 'a'], /number of a question/], [['change', '141'], /takes the file/], [['withdraw', '141'], /--why/], [['withdraw', '--why', 'So.'], /number of a question/], [['withdraw', '141', '--why'], /takes no "--why"/], [['list', '-a'], /takes no "-a"/]] as const) {
    const { code, says } = await computer.types(...words);
    assert.deepEqual([code, how.test(says)], [2, true], `${words.join(' ')}: ${says}`);
  }
  assert.equal(own.heard.length, 0);
});
