// Lists every state of docs/prototype.html with the test in which it runs, or with the reason why no screen of this part shows it,
// and compares what the page says in it with what the prototype says, for each person and on each device.
//   node test/states.mjs             the list, and whatever is not accounted for
//   node test/states.mjs <state>…    both sides of these states, line by line
// It ends with 1 when a state has neither a test nor a reason, when a test names a state and does not go there, when words
// differ and no line below says so, and when such a line says something that is no longer so.
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { STATES } from '../sim/worlds/hanna-states.ts';
import { openPrototype, orderOf } from './prototype.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const DEVICES = ['phone', 'tablet', 'computer'];

/** States that no test reaches yet, and what is still missing for them. */
const LATER = [
  ['a notification, which the device draws; test/behaviour/desk/calls.test.ts and test/outside/worker.test.ts say what stands on it', 'calls-cannot-read calls-notice fault-call area-notice'],
  ['a page whose program did not load', 'not-loaded'],
  ['a later piece of the talk with any agent brings it', 'agents-answered agents-find agents-find-none agent-files agent-child agent-area'],
].flatMap(([why, names]) => names.split(' ').map((name) => ({ name, why })));

/** What this page does and the prototype does not show, because it shows one person alone and each rule once. */
const OURS = [
  ['a second person sees the page too', 'board-for-other board-list-other board-merge board-idea put-off-by-other answered-by-other consent-for-nobody answer-too-late'],
  ['what this page cannot show', 'board-unknown board-print newer-form'],
  ['the same rule once more, at another moment', 'question-settled steps-done file-part-missing words-unread words-beside irreversible-no-lead'],
].flatMap(([why, names]) => names.split(' ').map((name) => ({ name, why })));

/** The talks of docs/prototype.html that the page shows. */
const TALKS = 'agent-talk agent-first agent-working agent-next agent-asks agent-marks agent-shared agent-late agent-wrote-nothing agent-stopped agent-computer-silent agent-own-window agent-held agent-dropped agent-choice agent-moved agent-closed agent-replaced agent-gone agent-too-long';
const talksBut = (...names) => TALKS.split(' ').filter((one) => !names.includes(one)).join(' ');
const NOT_HERE = ['Find an agent by name', 'Find an agent by name'];
/** The row of another area. It goes out as it stands, for one of its lines stands in another row too. */
const HALDEN = ['Halden Depots • Lead', 'You talked yesterday'];
/** The question that the prototype shows above the agents on a tablet. */
const ABOVE = ['Returns portal asks · 10:12', 'The returns form waits for this.', 'How long can a customer send things back?', 'The form tells a customer how many days are left. The contract with the warehouse allows up to 60.', 'Meanwhile: The other pages of the form are being built.', 'Technical details', 'Where the number is used', 'In the form, in the mail after the purchase and on the label.', 'What the law says', 'At least 14 days from the day the parcel came.', 'A', '30 days', 'A later return goes to a person.Advised: Nine of ten come within 21 days.', 'B', '14 days', 'The shortest the law allows.', 'C', '60 days', 'All that the contract allows.', 'Add a file', 'Write an answer', 'Write an answer', 'Not now'];
const WALK = ['Previous question', '1 of 6', 'Next question'];
const CARD = (n) => [n, 'How long can a customer send things back?', 'Returns portal · 10:12'];

const PRICE = (day) => `Please send your price per parcel by ${day} January, for each depot separately.`;
/** Where the page says something else on purpose. `on` holds the first letter of the device; without it, on each. `lost` stands only in the prototype, `more` only on the page; a number counts lines in another language. */
const DIFFERS = [
  { states: 'question-other-language', lost: 3, more: 3, why: 'the law allows only plain letters in the repository, so the invented German question has other words' },
  { states: 'file-page', lost: ['Send something back', 'It takes a minute.', 'Start'], more: ['The form to click.html'], why: 'the prototype draws the inside of the page that an agent made; here it stands in a locked frame under its name' },
  { states: 'answers-none', more: ['christmas'], why: 'what stands in the field is no line of the prototype' },
  { states: 'home-answers home-answers-undo', lost: ['In the thread of Returns portal since 17:05', 'In the thread of Carrier rates since 16:20'], more: ['In the thread of Returns portal since 19 December, 17:05', 'In the thread of Carrier rates since 19 December, 16:20'], why: 'an hour of another day is said with its day' },
  { states: 'question-withdrawn question-closed answered-elsewhere consent-went-back', on: 'p', lost: ['6 questions wait'], more: ['5 questions wait'], why: 'one that has ended waits no more; the prototype counts it until it is closed' },
  { states: 'question-changed', on: 'p', lost: ['How long can a customer send things back?'], more: ['How many days can a customer send things back?'], why: 'the card under the old question shows the new one' },
  { states: 'list', on: 'p', lost: ['Talk'], more: ['Question'], why: 'on a phone the list opens out of a question, and leads back to it' },
  { states: 'consent-short', lost: ['Read on'], why: 'the glass has seen the end of a short text at once; the prototype does not measure' },
  { states: 'consent-again', lost: [`${PRICE('15')}${PRICE('22')}`], more: [PRICE('15'), PRICE('22')], why: 'the old paragraph and the new one stand in lines of their own' },
  { states: 'no-network-question', on: 'p', more: ['No network. You see the state of 10:38. You can read and write, sending waits for the network.'], why: 'this line lies under the question' },
  { states: 'no-network-question', on: 't c', lost: ['No network. What you write stays here. The buttons come back with the network.'], more: ['No network. You see the state of 10:38. You can read and write, sending waits for the network.'], why: 'beside the talk its line says it already' },
  { states: 'agents agents-many agents-empty agent-called', lost: NOT_HERE, row: HALDEN, why: 'the search comes later, and the first piece lists no other area' },
  { states: 'agents-one-computer agents-twins agents-loading', lost: NOT_HERE, why: 'the search comes later' },
  { states: TALKS, on: 'c', lost: NOT_HERE, row: HALDEN, why: 'the same beside a talk' },
  { states: talksBut('agent-first', 'agent-replaced'), lost: ['Show earlier'], why: 'earlier turns come later' },
  { states: talksBut('agent-moved'), lost: ['Add a file'], why: 'files go to the coordinator alone in the first piece' },
  { states: 'agent-closed', lost: ['This thread is closed. When you write, it opens again.', 'Write to this agent', 'Write to this agent'], more: ['This thread is closed.'], why: 'opening a closed thread by writing comes later' },
  { states: 'agent-called', lost: ['Returns portal • LeadAnswered you.'], why: 'the device draws it; test/behaviour/desk says what stands on it' },
  { states: 'agents agents-many agents-twins agents-loading agent-called', on: 't', row: [...WALK, ...ABOVE], more: CARD('6 questions wait'), why: 'from 600 to 1180 points the page is arranged as on a phone' },
  { states: 'agents-one-computer', on: 't', row: ABOVE, more: CARD('1 question waits'), why: 'the same' },
  { states: 'sent sent-none', on: 't', row: [...WALK, ...ABOVE], why: 'from 600 to 1180 points the page is arranged as on a phone' },
  { states: 'sent', lost: ['Went out 19 December'], more: ['Went out 19 December, 14:01'], why: 'an hour of another day is said with its day' },
  { states: 'more calls-off calls-blocked calls-iphone calls-none computers-none', more: ['Sent', 'What agents sent on your consent'], why: 'on a page without talks Sent stands under More, which the prototype shows only with them' },
].map((one) => ({ lost: [], more: [], row: [], ...one, states: one.states.split(' '), on: one.on?.split(' ') ?? null, used: false }));

/** What the glass measures, the day above the entries, the window of the device itself, and under a button that leads outside its address, which the prototype does not say. */
const LEFT_OUT = [/^(github\.com|textprovider\.example)\/\S+$/, /^\d+ more (screens?|answers?)$/, /^(Yesterday|Today)$/, /^(Drawn here in place of the window of the device|Confirm|Cancel)$/];
const compared = (lines) => lines.map((line) => line.replace(/\s*\d+ more (screens?|answers?)$/, '')).filter((line) => line && !LEFT_OUT.some((one) => one.test(line)));

const prototype = openPrototype();
function bothSides(name, who, device) {
  const page = STATES[name].reach({ who, device });
  return { page: compared(page.everything()), prototype: compared(prototype.lines(name, who, device, orderOf(page.state))) };
}
/** The lines of the first that the second does not have, each as often as it is missing. */
function without(lines, others) {
  const left = [...others];
  return lines.filter((line) => { const at = left.indexOf(line); if (at >= 0) left.splice(at, 1); return at < 0; });
}
/** Whether the first stand in the second one after the other, with others between them or not. */
const isInOrder = (some, all) => { let at = 0; for (const one of all) if (one === some[at]) at += 1; return at === some.length; };
const isSame = (one, other) => JSON.stringify(one) === JSON.stringify(other);

function wordsWrong(name, who, device) {
  const sides = bothSides(name, who, device);
  for (const one of DIFFERS.filter(({ states, on, row }) => row.length && states.includes(name) && (on === null || on.includes(device[0])))) {
    const at = sides.prototype.findIndex((_line, n) => one.row.every((line, m) => sides.prototype[n + m] === line));
    if (at < 0) return [`#${name} for ${who} on a ${device}: the prototype has no row ${JSON.stringify(one.row)}`];
    sides.prototype = sides.prototype.toSpliced(at, one.row.length);
    one.used = true;
  }
  const [lost, more] = [without(sides.prototype, sides.page), without(sides.page, sides.prototype)];
  const said = DIFFERS.filter(({ states, on }) => states.includes(name) && (on === null || on.includes(device[0])));
  for (const one of said) one.used = true;
  const fits = (found, field) => { const asSaid = said.flatMap((one) => one[field]); return typeof asSaid[0] === 'number' ? found.length === asSaid[0] : isSame(found.toSorted(), asSaid.toSorted()); };
  const at = `#${name} for ${who} on a ${device}`;
  if (!fits(lost, 'lost') || !fits(more, 'more')) return [`${at}: only the prototype says ${JSON.stringify(lost)}, only the page ${JSON.stringify(more)}`];
  return isInOrder(without(sides.prototype, lost), sides.page) ? [] : [`${at}: the same lines in another order`];
}

/** The tests by the states in their names. */
function testsOf() {
  const [found, wrong] = [new Map(), []];
  for (const file of globSync('test/behaviour/page/*.test.ts', { cwd: root }).sort()) {
    for (const part of readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').split(/^(?=test\()/m).slice(1)) {
      const title = /^test\((['"`])(.*?)\1, /.exec(part)?.[2] ?? '';
      for (const [, name] of title.matchAll(/#([a-z][a-z\d-]*)/g)) {
        if (!part.includes(`'${name}'`)) wrong.push(`${file} names #${name} in "${title}" and does not go there`);
        found.set(name, [...found.get(name) ?? [], { file, title }]);
      }
    }
  }
  return { found, wrong };
}

const only = process.argv.slice(2);
if (only.length) {
  for (const name of only) for (const who of STATES[name].who.slice(0, 1)) for (const device of STATES[name].computerOnly ? ['computer'] : DEVICES) {
    const sides = bothSides(name, who, device);
    console.log(`#${name} for ${who} on a ${device}\n${sides.page.map((line) => `  ${sides.prototype.includes(line) ? ' ' : '+'} ${line}`).join('\n')}\n${without(sides.prototype, sides.page).map((line) => `  - ${line}`).join('\n')}`);
  }
} else {
  const { found, wrong } = testsOf();
  const known = new Map(prototype.states.map((one) => [one.name, one]));
  let [run, seen, group] = [0, 0, ''];
  for (const { name, group: of, title, who } of prototype.states) {
    if (of !== group) console.log(`\n${group = of}`);
    const [tests, later, state] = [found.get(name) ?? [], LATER.find((one) => one.name === name), STATES[name]];
    console.log(`  #${name}  ${title}\n      ${later ? `later: ${later.why}` : tests.length ? tests.map((one) => `${one.file.split('/').at(-1)}: ${one.title}`).join('\n      ') : 'NO TEST'}`);
    if (later && (tests.length || state)) wrong.push(`#${name} is said to come later, and it is here`);
    if (later) continue;
    if (!tests.length) wrong.push(`#${name} runs in no test, and nothing says why`);
    if (!state) { wrong.push(`#${name} is reached by nobody`); continue; }
    run += 1;
    for (const one of who) for (const device of state.computerOnly ? ['computer'] : DEVICES) { seen += 1; wrong.push(...wordsWrong(name, one, device)); }
  }
  const ours = new Set(OURS.map((one) => one.name));
  for (const name of new Set([...found.keys(), ...Object.keys(STATES), ...LATER.map((one) => one.name)])) if (!known.has(name) && !ours.has(name)) wrong.push(`the prototype has no #${name}`);
  for (const name of ours) if (known.has(name) || !STATES[name]) wrong.push(`#${name} is not one of ours any more`);
  console.log('\nWhat this page does beside it');
  for (const { name, why } of OURS) console.log(`  #${name}: ${why}`);
  for (const { states, on, used } of DIFFERS) if (!used) wrong.push(`the difference of ${states.join(', ')}${on ? ` on ${on.join(', ')}` : ''} is none any more`);
  console.log(`\nWhere the words differ, and why`);
  for (const { states, on, why } of DIFFERS) console.log(`  ${states.map((name) => `#${name}`).join(' ')}${on ? ` (${on.join(', ')})` : ''}: ${why}`);
  console.log(`\n${prototype.states.length} states: ${run} run, ${prototype.states.length - run} come later. ${seen} times the words were compared.`);
  for (const one of wrong) console.log(`WRONG ${one}`);
  process.exitCode = wrong.length ? 1 : 0;
}
