import type { Device, Page } from '../page.ts';
import type { Answer, Given, Item } from '../things/given.ts';
import { COMPUTERS } from './computers-states.ts';
import { ask, ASKS, PROJECTS, clock, FILES, key, more, NOW, ROW, type Name } from './hanna-asks.ts';
import { answeredAt, BROKEN, EARLIER, OVER } from './hanna-behind.ts';
import { go, open, opening, type Around, type Who } from './hanna-page.ts';

/** Every state of the six screens that docs/prototype.html shows, by its name there, and the moves that lead to it. */
export type State = { who: Who[]; computerOnly?: boolean; reach: (around: Around) => Page };

const hanna = ({ who }: Around) => who === 'hanna';
const other = (around: Around) => hanna(around) ? 'Omar Lind' : 'Hanna Wilk';
/** Only the person who runs the page hears the name of a computer. */
const named = (around: Around, computer: string) => hanna(around) ? computer : null;
const add = (given: Given, name: Name, change: (item: Item) => void = () => {}) => { const item = given.waits.find((one) => one.item === ROW[name]) ?? ASKS[name](); if (!given.waits.includes(item)) given.waits.push(item); change(item); };
const TEN_SECONDS = 10_000;
/** Lets the page say what came in the meantime. */
const settled = (page: Page, change: (page: Page) => void) => { change(page); page.give(); return page; };

/** The page with one question open. */
const asked = (name: Name, change: (item: Item, given: Given) => void = () => {}, at = NOW) => (around: Around) => go(open(around, (given) => add(given, name, (item) => change(item, given)), { at }), ROW[name]);
/** An answer was touched and has arrived. */
function answered(around: Around, name: Name, letter: string, { change = () => {}, at = NOW, words = '', held = null }: { change?: (given: Given) => void; at?: string; words?: string; held?: Answer['held'] } = {}): Page {
  const page = go(open(around, (given) => { add(given, name); change(given); }, { at }), ROW[name]);
  if (held) page.desk.held.set(ASKS[name]().project, held);
  if (words !== '') page.answer(words);
  page.press(letter);
  if (page.state.finger) page.finger();
  page.pass(TEN_SECONDS);
  return page;
}
function wrote(around: Around, words: string, change: (given: Given) => void = () => {}, at = NOW): Page {
  const page = go(open(around, change, { at }), ROW.returns);
  page.answer(words);
  page.press('Send');
  page.pass(TEN_SECONDS);
  return page;
}
const since = (page: Page, at: string) => { page.pass(Date.parse(at) - page.state.at); return page; };
/** Words to the coordinator lie at the desk for longer than a minute. */
const unfetched = (held: { why: string; on?: string; since: string }) => (around: Around) => { const page = open(around); page.write('say', 'The label can wait until Monday.'); page.press('Send'); return settled(page, ({ desk }) => desk.delivered(desk.lastWords().id, 'waits', held)); };
/** A text was read to its end and signed. */
function signed(around: Around, { change = () => {}, at = NOW }: { change?: (given: Given) => void; at?: string } = {}): Page {
  const page = go(open(around, change, { at }), ROW.mail);
  page.press('read-on');
  page.press('sign');
  page.finger();
  page.pass(TEN_SECONDS);
  return page;
}
const says = (name: Name, ...said: Parameters<Page['desk']['says']> extends [string, ...infer More] ? More : never) => (page: Page) => settled(page, () => page.desk.says(ROW[name], ...said));
/** Her other device had answered, and its key was removed here before the answer went out. */
const cutOff = (name: Name, more: { words?: string } = {}, opens = false) => (around: Around) => {
  const page = open(around);
  const device = around.device === 'phone' ? 'computer' : 'phone';
  settled(page, ({ desk }) => { desk.given.keys = desk.given.keys.filter((one) => one.device !== device); desk.cutOff(ROW[name], { pick: 1, at: NOW, removed: clock('10:41'), device, ...more }); });
  return opens || around.device !== 'phone' ? go(page, ROW[name]) : page;
};
/** On a phone everything else lies under the question, so whoever goes to More has closed it. */
const earlier = (given: Given) => { given.log.unshift(...EARLIER.map((one) => structuredClone(one))); };
const underMore = (room: string | null = null, change: (given: Given) => void = () => {}) => (around: Around) => { const page = open(around, (given) => { earlier(given); change(given); }); page.press('go'); if (room) page.press(room); return page; };
const broken = (...alarms: Given['alarms']) => (around: Around) => open(around, (given) => { given.alarms = alarms.map((one) => ({ ...one })); });
const opensBroken = (one: Given['alarms'][number]) => (around: Around) => { const page = broken(one)(around); page.press('alarm'); return page; };
/** A page without a coordinator: what was answered on two days, and one question put off. */
const noLead = (given: Given) => { given.you.coordinator = false; };
const alone = () => (around: Around) => open(around, (given) => {
  noLead(given);
  given.waits = given.waits.filter(({ item }) => [ROW.returns, ROW.texts, ROW.halden].includes(item));
  const later = given.waits.find(({ item }) => item === ROW.halden)!;
  later.now.later = { person: null, until: clock('18:00') };
  const taken = (name: Name, at: string, more: Partial<Answer> = {}) => answeredAt(ASKS[name](), at, { pick: 1, ...more });
  given.log = [
    answeredAt(ask('rates', '130', 'decision', { since: clock('8:20', -4), text: ASKS.contract().shown.text, context: 'All three carriers agree to it.', options: ASKS.contract().shown.options }), clock('16:20', -4), { pick: 1 }), taken('photos', clock('17:05', -4), { pick: 2, words: 'And no names on them.' }), taken('recipes', clock('8:40')),
    taken('mail', clock('10:05'), { said: { at: clock('10:05'), begun: clock('10:06'), done: clock('10:06') } }), { kind: 'put-off', id: 'later', at: clock('10:20'), item: later.item, title: later.shown.text, until: clock('18:00') }, taken('label', clock('10:31')),
  ];
});
/** A device that calls nobody yet. */
const NOT_CALLED = { called: false };
const nothing = (given: Given) => { given.waits = []; };
const odd = (why: string) => (around: Around) => { const page = open(around, (given) => { if (why === 'kind') given.waits.push({ ...ASKS.returns(), item: '139', kind: 'riddle', since: clock('10:31') }); else given.odd.push({ why, project: PROJECTS.returns, at: clock('10:31') }); }); page.press(around.device === 'phone' ? 'open' : 'list'); if (around.device === 'phone') page.press('list'); return page; };
const doubt = (why: string, on: string, from: string, until: string | null = null) => (around: Around) => (given: Given) => { given.doubt = { why, on: named(around, on), since: clock(from), until }; };
const [NOCHECK, DIFFERS] = [doubt('cannot-check', 'Studio', '9:36'), doubt('page-differs', 'Studio', '10:38')];
const silent = (around: Around) => ({ why: 'silent', on: named(around, 'Studio'), since: clock('9:15') });
const CLOSED = { why: 'no-thread', on: null, since: clock('9:36') };
/** She asked something in words, and the project answered beside the question. */
const SAID_BACK = 'It takes things back for 60 days. Longer returns would cost it nothing.';
/** The same words of an agent in the talk and beside an answer. */
export const MARKS = '## Where it stands\n\nThe form is **finished**, as in [the plan](https://plan.example/returns).\nTwo things wait for you:\n\n- how long a customer can send things back\n- the text messages at the provider\n\n| Carrier | Price per parcel |\n|---|---|\n| North | 4.20 |\n| South | 3.90 |\n\n```\nnpm test\n```';
const askedBack = (words: string) => (around: Around) => settled(since(wrote(around, 'And what does the warehouse say?', () => {}, clock('10:36')), NOW), ({ desk }) => desk.replies(ROW.returns, words));
/** The last thing that came is from this hour, and nothing came since. */
const lastHeard = (around: Around, at: string, then: (page: Page) => void, change: (given: Given) => void = () => {}) => { const page = open(around, change, { at }); then(page); page.after(Date.parse(NOW) - Date.parse(at)); return page; };
const news = (page: Page, code: string, name: Name, more: object = {}) => page.desk.given.news.push({ id: 'news', code, title: ASKS[name]().shown.text, entry: page.desk.answer(ROW[name]).id, ...more });
const lost = (code: string, said: Parameters<Page['desk']['refuses']>[2], letter = '30 days', weak = true) => (around: Around) => settled(answered(around, 'returns', letter), (page) => { page.desk.refuses(ROW.returns, code, said); news(page, 'does-not-count', 'returns', { weak }); });
const keys = (change: (given: Given, around: Around) => void = () => {}) => (around: Around) => { const page = open(around, (given) => change(given, around)); page.press('go'); page.press('Your keys'); return page; };
const NEW = ({ device }: Around) => device === 'tablet' ? 'computer' : 'tablet';
const asksToJoin = (given: Given, around: Around) => { given.keys.push(key(NEW(around), null, { id: 'new', waits: true })); };
export const DIGITS = '48219035551727406688';
const notKnown = (given: Given, around: Around) => { given.unknownKey = { project: hanna(around) ? null : PROJECTS.returns, digits: DIGITS, computers: hanna(around) ? [{ name: 'Attic', has: true }, { name: 'Studio', has: false }] : [] }; };
/** A second key that somebody used yesterday. Hanna has one from the beginning. */
const second = (given: Given, around: Around) => { if (!hanna(around)) given.keys.push(key(NEW(around), 'Google', { used: clock('21:40', -1) })); };
/** A key that another one had let in. */
const letIn = (given: Given, around: Around) => { given.keys.push(key(NEW(around), hanna(around) ? null : 'Google', { id: 'let in', used: clock('12:00', -9), vouched: { by: given.keys[1]?.id ?? 'gone', at: clock('9:00', -11), whose: null } })); };
const asks = (page: Page, id: string) => { const one = page.buttons().find(({ act, value }) => act === 'ask-remove' && value === id); if (!one) throw new Error(`${id} has no button`); page.after(800); page.pressNow(one); return page; };
const ends = (page: Page, id: string) => { asks(page, id).press('remove-key'); page.finger(); return page; };
const secondId = (page: Page) => page.desk.given.keys[1]!.id;
/** The second key has ended, and so much of it has been confirmed. */
const ended = (times: number) => (around: Around) => { const page = keys(second)(around); const id = secondId(page); ends(page, id); return times ? settled(page, ({ desk }) => { for (let n = 0; n < times; n += 1) desk.confirms(id); }) : page; };
const removed = (around: Around) => { const page = open(around); page.event({ what: 'door', door: { kind: 'removed', at: clock('10:42'), from: around.device === 'phone' ? 'computer' : 'phone' } }); return page; };
/** A device that nobody knows, while the desk waits for the eight digits of a first key. */
const EIGHT = '4821 9035';
const atDigits = (around: Around, left: number | null = null) => {
  const page = open(around, () => {}, { door: { kind: 'stranger' } });
  page.event({ what: 'digits-wait', until: clock('10:57'), ends: Date.parse(clock('10:57')) });
  page.write('digits', EIGHT);
  if (left !== null) { page.press('first-digits'); page.event({ what: 'digits-came', came: { refused: 'other-digits', left } }); if (left > 0) page.write('digits', EIGHT); }
  return page;
};

const H: Who[] = ['hanna'];
const HO: Who[] = ['hanna', 'omar'];
const own = (reach: (around: Around) => Page, who = HO): State => ({ who, reach });

export const STATES: Record<string, State> = {
  home: own((around) => open(around)),
  'home-empty': own((around) => open(around, nothing)),
  'home-first': own((around) => open(around, (given) => { nothing(given); given.log = []; given.first = true; given.areas = []; }, NOT_CALLED)),
  'home-answers': own(alone(), H), 'home-answers-undo': own((around) => { const page = alone()(around); if (page.state.open?.id !== ROW.returns) go(page, ROW.returns); page.press('30 days'); page.pass(3000); return page; }, H),
  'home-answers-first': own((around) => open(around, (given) => { noLead(given); nothing(given); given.keys.length = 1; const item = more(0); given.log = [answeredAt(item, clock('10:42'), { pick: 1 }), { kind: 'second-key', id: 'second', at: NOW }]; }), H),
  'home-answers-none': own((around) => open(around, (given) => { noLead(given); nothing(given); given.log = []; given.first = true; given.areas = []; }, NOT_CALLED), H),
  'home-loading': own(opening),
  'home-went-back': own((around) => open(around, (given) => { given.news.push({ id: 'went-back', code: 'went-back', title: '', at: clock('0:03', -1) }); }), H),
  'home-full': own((around) => open(around, (given) => { for (let n = 0; n < 31; n += 1) given.waits.push(more(n)); }), H),
  'talk-marks': own((around) => settled(open(around), ({ desk }) => desk.tells(MARKS)), H),
  question: own(asked('returns')),
  'question-words': own((around) => { const page = asked('returns')(around); page.answer('A, but show the last day as a date too.'); return page; }),
  'question-key': { who: HO, computerOnly: true, reach: (around) => { const page = asked('returns')(around); page.key('a'); return page; } },
  'question-long': own(asked('contract'), H),
  'question-long-answers': own((around) => { const page = asked('contract')(around); if (page.has('sheet')) page.press('sheet'); return page; }, H),
  'question-confirm': own((around) => { const page = since(asked('returns', () => {}, clock('8:41'))(around), NOW); page.press('30 days'); return page; }),
  'question-deadline': own(asked('returns', ({ shown }) => { shown.by = clock('10:30'); })),
  'question-later': own((around) => { const page = asked('returns')(around); page.press('Not now'); return page; }),
  'question-withdrawn': own((around) => { const page = asked('returns')(around); page.answer('30 days, but'); return settled(page, ({ desk }) => desk.ends(ROW.returns, { why: 'withdrawn', quotes: null, says: 'you settled it in the talk, 30 days.' })); }),
  'question-closed': own((around) => settled(asked('returns')(around), ({ desk }) => desk.ends(ROW.returns, { why: 'answered-before', quotes: '30 days, also for sale items', answered: clock('12:00', -11) }))),
  'question-parts': own((around) => { const page = asked('photos')(around); page.press('fold'); return page; }, H),
  'question-went-back': own(asked('returns', (item) => { item.now.copied = true; })),
  'question-asked-before': own(asked('returns', ({ shown }) => { shown.was = '121'; })),
  'question-answered-back': own((around) => { const page = askedBack(SAID_BACK)(around); if (around.device === 'phone') return go(page, ROW.returns); page.press('Open the question'); return page; }),
  'question-files': own(asked('label')),
  'question-settled': own((around) => { const page = asked('returns')(around); page.answer('30 days, but'); return settled(page, ({ desk }) => desk.ends(ROW.returns, { why: 'settled', quotes: 'Make it 45 days, the warehouse agreed.', at: clock('10:41') })); }),
  'question-changed': own((around) => settled(asked('returns')(around), ({ desk }) => desk.changes(ROW.returns, (shown) => { shown.text = 'How many days can a customer send things back?'; }))),
  'answer-undo': own((around) => { const page = asked('returns')(around); page.press('30 days'); page.pass(3000); return page; }),
  'answer-arrived': own((around) => answered(around, 'returns', '30 days')),
  'answer-change': own((around) => { const page = says('returns', { at: clock('10:41') })(answered(around, 'returns', '30 days')); page.press('Change'); return page; }),
  'answer-changed': own((around) => { const page = since(answered(around, 'returns', '30 days', { at: clock('10:36') }), NOW); page.press('Change'); page.press('60 days'); page.pass(TEN_SECONDS); return page; }),
  'answer-too-late': own((around) => lost('answered', { person: other(around), at: clock('10:41'), pick: 1 }, '60 days', false)(around)),
  'answer-old-wording': own(lost('changed', null)),
  'answer-not-needed': own(lost('gone', null)),
  'talk-arrived': own((around) => { const page = open(around); page.write('say', 'The label can wait until Monday.'); page.press('Send'); return settled(page, ({ desk }) => { desk.delivered(desk.lastWords().id, 'got'); desk.given.log.push({ kind: 'working', id: 'working', at: NOW }); }); }, H),
  'talk-computer-silent': own(unfetched({ why: 'silent', on: 'Studio', since: clock('9:15') }), H), 'talk-no-thread': own(unfetched({ why: 'no-thread', since: clock('10:41') }), H),
  'talk-cannot-read': own((around) => { const page = answered(around, 'returns', '30 days'); return settled(page, ({ desk }) => { desk.given.noTalk = 'Attic'; desk.given.log = desk.given.log.filter(({ kind }) => kind === 'answer'); }); }, H),
  'put-off': own((around) => { const page = asked('label')(around); page.press('Not now'); page.press('This evening'); return page; }),

  list: own((around) => { const page = open(around, (given) => { if (hanna(around)) { add(given, 'recipes', ({ now }) => { now.later = { person: null, until: clock('18:00') }; }); add(given, 'halden2'); given.waits.push(more(3)); } add(given, 'label', ({ now }) => { now.later = { person: null, until: clock('7:00', 1) }; }); }); if (around.device === 'phone') page.press('open'); page.press('list'); return page; }),
  'board-for-other': own((around) => asked('returns', (item) => { item.for = other(around); })(around)),
  'board-list-other': own((around) => { const page = open(around, (given) => add(given, 'returns', (item) => { item.for = other(around); })); if (around.device === 'phone') page.press('open'); page.press('list'); return page; }),
  'board-idea': own(asked('idea'), H), steps: own(asked('texts'), H),
  'steps-ticked': own((around) => { const page = asked('texts')(around); page.press('Step 1'); page.after(3000); page.press('Step 2'); return page; }, H), 'steps-done': own((around) => { const page = asked('texts')(around); page.press('tick'); page.after(3000); page.press('Done'); page.pass(TEN_SECONDS); return page; }, H),
  'steps-trouble': own((around) => { const page = asked('texts')(around); page.press('tick'); page.answer('The page says that my account is locked.'); return page; }, H),
  'board-merge': own(asked('merge')), 'question-other-language': own(asked('recipes'), H),
  'board-unknown': own(odd('kind')), 'board-print': own(odd('print')), 'newer-form': own(odd('form')),
  'file-picture': own((around) => { const page = asked('label')(around); page.press('look'); return page; }),
  'file-page': own((around) => { const page = asked('label')(around); page.press('Look'); return page; }),
  'no-room': own((around) => { const page = asked('returns')(around); page.file(ROW.returns, 'Photo 14.jpg'); page.desk.given.files.left = 1000; page.give(); page.file(ROW.returns, 'Photo 15.jpg'); return page; }, H),
  'file-pieces': own((around) => { const page = asked('label')(around); page.press('Fetch'); for (const part of [0, 1]) page.event({ what: 'part', file: FILES.film.sha256, part, parts: 4, there: true }); return page; }),
  'file-part-missing': own((around) => { const page = asked('label')(around); page.press('Fetch'); for (const part of [0, 1]) page.event({ what: 'part', file: FILES.film.sha256, part, parts: 4, there: true }); page.event({ what: 'part', file: FILES.film.sha256, part: 2, parts: 4, there: false }); return page; }),
  'put-off-by-other': own((around) => asked('returns', ({ now }) => { now.later = { person: other(around), until: clock('18:00') }; })(around)),
  'answer-nobody-home': own((around) => { const page = since(answered(around, 'returns', '30 days', { at: clock('9:36'), held: CLOSED }), NOW); return settled(page, () => news(page, 'not-read', 'returns', { at: clock('9:36') })); }),
  'words-answered': own(askedBack(SAID_BACK)), 'words-answered-marks': own(askedBack(MARKS)),
  'words-anew': own((around) => settled(wrote(around, 'It depends on whether we pay for the delivery.'), ({ desk }) => { const item = structuredClone(desk.answer(ROW.returns).question); Object.assign(item, { print: `${item.print}+`, since: ASKS.money().since, shown: structuredClone(ASKS.money().shown) }); desk.ask(item); })),
  'words-unread': own((around) => wrote(around, 'A month is fine, but not over Christmas.')),
  'words-beside': own((around) => answered(around, 'returns', '30 days', { words: 'but show the last day as a date too.' })),
  'answer-computer-blind': own((around) => answered(around, 'returns', '30 days', { held: { why: 'blind', on: named(around, 'Studio'), since: clock('9:40') } })),
  'answer-no-thread': own((around) => answered(around, 'returns', '30 days', { held: CLOSED })),
  'answer-own-window': own((around) => answered(around, 'returns', '30 days', { held: { why: 'own-window', on: named(around, 'Studio'), since: NOW } })),
  'answer-key-ended': own(cutOff('returns', { words: 'but show the last day as a date too.' })),
  'question-key-ended': own(cutOff('returns', { words: 'but show the last day as a date too.' }, true)),
  'consent-key-ended': own(cutOff('mail', {}, true), H),

  consent: own(asked('mail'), H), 'consent-long': own(asked('terms'), H),
  'consent-refusing': own((around) => { const page = asked('mail')(around); page.press('Do not send it'); return page; }, H), 'consent-files': own(asked('mail'), H),
  'consent-remark': own((around) => { const page = asked('mail')(around); page.press('Please send your price per parcel by 15 January, for each depot separately.'); page.answer('Give them one week more.'); return page; }, H),
  'consent-again': own((around) => {
    const page = asked('mail', () => {}, clock('10:21'))(around);
    page.answer('Give them one week more.'); page.press('Send'); page.pass(TEN_SECONDS);
    const item = structuredClone(page.desk.answer(ROW.mail).question);
    page.desk.changes(ROW.mail, ({ agree, files }) => { if (agree) { agree.to += ', Fern Cargo'; agree.text = agree.text.replace('15 January', '22 January'); } files[0] = { ...FILES.volumes, sha256: FILES.volumes.sha256.replaceAll('1', '2') }; }, item);
    page.desk.ask(item);
    page.desk.given.log = page.desk.given.log.filter(({ kind }) => kind !== 'answer');
    return go(since(page, NOW), ROW.mail);
  }, H),
  'consent-unseen': own(asked('mail', ({ shown }) => { if (shown.agree) shown.agree.text = shown.agree.text.replace(/Please send .*/, 'Please send your price per parcel by 15 January. We pay at most \u202e00.01\u202c dollars for each.'); }), H),
  'consent-for-nobody': own(asked('mail', (item) => { item.for = null; }), H),
  'consent-signing': own((around) => { const page = asked('mail')(around); page.press('read-on'); page.press('sign'); return page; }, H),
  'consent-short': own(asked('pay'), H),
  'consent-given': own((around) => signed(around), H),
  'consent-refused': own((around) => answered(around, 'mail', 'Do not send it'), H),
  'consent-change': own((around) => { const page = signed(around); page.press('Change'); return page; }, H),
  'consent-taken-back': own((around) => { const page = signed(around); page.press('Take the consent back'); return page; }, H),
  'consent-went-back': own((around) => settled(asked('mail')(around), ({ desk }) => desk.ends(ROW.mail, { why: 'went-back', quotes: null })), H),
  'consent-refused-went-back': own((around) => settled(signed(around), (page) => { page.desk.refuses(ROW.mail, 'went-back'); news(page, 'does-not-count', 'mail'); }), H),
  'consent-too-late': own((around) => { const page = signed(around); page.desk.says(ROW.mail, { done: clock('10:36') }); page.press('Take the consent back'); return page; }, H),
  'consent-going': own((around) => says('mail', { begun: clock('10:33') })(signed(around)), H),
  'consent-went': own((around) => says('mail', { begun: clock('10:33'), done: clock('10:36') })(signed(around)), H),
  'consent-unknown': own((around) => says('mail', { begun: clock('10:33'), lost: true })(signed(around)), H),

  irreversible: own(asked('money')),
  'irreversible-words': own((around) => { const page = asked('money')(around); page.answer('but only for this week.'); page.press('Only for a whole order'); return page; }),
  'irreversible-only-words': own((around) => { const page = asked('money')(around); page.answer('Only for a whole order, if the lawyer agrees.'); return page; }),
  'irreversible-finger': own((around) => { const page = asked('money')(around); page.press('Only for a whole order'); return page; }),
  'irreversible-given': own((around) => answered(around, 'money', 'Only for a whole order')),
  'irreversible-unread': own((around) => answered(around, 'money', 'Only for a whole order', { words: 'but only for this week.' })),
  'irreversible-no-lead': own((around) => answered(around, 'money', 'Only for a whole order', { held: { why: 'no-thread', on: null, since: NOW } })),
  'irreversible-changed': own((around) => { const page = since(answered(around, 'money', 'Only for a whole order', { at: clock('10:12') }), clock('10:31')); page.press('Change'); page.press('Always'); page.finger(); page.pass(TEN_SECONDS); return page; }),
  'irreversible-taken-back': own((around) => { const page = answered(around, 'money', 'Only for a whole order'); page.press('Take the answer back'); return page; }),
  'irreversible-going': own((around) => says('money', { begun: clock('10:33') })(answered(around, 'money', 'Only for a whole order'))),
  'irreversible-too-late': own((around) => { const page = answered(around, 'money', 'Only for a whole order'); page.desk.says(ROW.money, { done: clock('10:36') }); page.press('Take the answer back'); return page; }),
  'irreversible-done': own((around) => says('money', { begun: clock('10:33'), done: clock('10:36') })(answered(around, 'money', 'Only for a whole order'))),
  'irreversible-unknown': own((around) => says('money', { lost: true })(answered(around, 'money', 'Only for a whole order'))),
  'answer-new-key': own((around) => { const change = (given: Given) => notKnown(given, around); return says('returns', { at: NOW })(answered(around, 'returns', '30 days', { change })); }),
  'consent-new-key': own((around) => signed(around, { change: (given) => notKnown(given, around), at: clock('10:31') }), H),

  'answered-by-other': own((around) => { const page = asked('returns')(around); page.answer('Two weeks would be'); return settled(page, ({ desk }) => desk.ends(ROW.returns, { why: 'answered', person: other(around), device: null, pick: 1, at: clock('10:41') })); }),
  'answered-elsewhere': own((around) => settled(asked('returns')(around), ({ desk }) => desk.ends(ROW.returns, { why: 'answered', device: around.device === 'phone' ? 'computer' : 'phone', pick: 1, at: clock('10:41') }))),
  stranger: own((around) => ends(keys(second)(around), `key of ${around.device}`)),

  'no-network': own((around) => lastHeard(around, clock('10:38'), (page) => { page.network(false); if (hanna(around)) { page.write('say', 'The label can wait until Monday.'); page.press('Send'); } })),
  'no-network-question': own((around) => lastHeard(around, clock('10:38'), (page) => { go(page, ROW.returns); page.network(false); })),
  'page-silent': own((around) => lastHeard(around, clock('10:38'), (page) => page.silence())),
  'answer-no-network': own((around) => { const page = since(asked('returns', () => {}, clock('8:41'))(around), NOW); page.press('30 days'); page.network(false); page.finger(); return page; }),
  'answer-back-late': own((around) => {
    const page = asked('returns', () => {}, clock('10:41'))(around);
    page.press('30 days');
    page.desk.says(ROW.returns, { at: clock('10:41') });
    page.press('Take back');
    return since(page, NOW);
  }),
  'no-network-keys': own((around) => lastHeard(around, clock('10:38'), (page) => { page.press('go'); page.press('Your keys'); page.network(false); }, (given) => second(given, around))),
  'back-no-network': own((around) => { const page = answered(around, 'money', 'Only for a whole order'); page.network(false); page.press('Take the answer back'); return page; }),
  'answer-computer-silent': own((around) => answered(around, 'returns', '30 days', { held: silent(around) })),
  'answer-unknown': own((around) => settled(answered(around, 'returns', '30 days'), ({ desk }) => desk.is(ROW.returns, 'unsure'))),
  'answer-bad-signature': own((around) => settled(answered(around, 'returns', '30 days'), ({ desk }) => desk.refuses(ROW.returns, 'bad-signature'))),
  'answer-wrong-hour': own((around) => settled(answered(around, 'returns', '30 days'), ({ desk }) => desk.refuses(ROW.returns, 'wrong-hour'))),
  'answer-older': own((around) => settled(answered(around, 'returns', '30 days'), ({ desk }) => desk.refuses(ROW.returns, 'wrong-hour', null, NOW))),
  'answer-older-ahead': own((around) => settled(answered(around, 'returns', '30 days'), ({ desk }) => desk.refuses(ROW.returns, 'wrong-hour', null, clock('10:52')))),
  'answer-page-fault': own((around) => settled(answered(around, 'returns', '30 days'), ({ desk }) => desk.refuses(ROW.returns, 'bad-call'))),
  ...Object.fromEntries([['calls-off', 'ready'], ['calls-blocked', 'blocked'], ['calls-iphone', 'iphone'], ['calls-none', 'none']].map(([name, is]) => [name, own((around) => { const page = open(around, earlier); page.event({ what: 'notice', is, sum: null }); page.press('go'); return page; })])),
  more: own(underMore(), H), answers: own(underMore('Your answers'), H),
  'answers-none': own((around) => { const page = underMore('Your answers')(around); page.write('find', 'christmas'); return page; }, H),
  'first-open': own((around) => open(around, () => {}, { door: { kind: 'stranger' }, homeFirst: around.device !== 'computer' }), H),
  'first-open-key': own((around) => open(around, () => {}, { door: { kind: 'stranger' } }), H),
  'first-open-early': own((around) => { const page = open(around, () => {}, { door: { kind: 'stranger' } }); page.press('Add this device'); page.finger(); page.event({ what: 'key-made', key: null }); return page; }, H),
  'first-open-no-site': own((around) => { const page = open(around, () => {}, { door: { kind: 'stranger' } }); page.press('Open with my key'); page.event({ what: 'finger', given: false, broke: 'SecurityError' }); return page; }, H),
  'first-open-no-key': own((around) => { const page = open(around, () => {}, { door: { kind: 'stranger' } }); page.event({ what: 'makes', is: 'none' }); return page; }, H),
  'first-open-in': own((around) => open(around, () => {}, NOT_CALLED), H),
  'fault-home': own(broken(BROKEN.copy), H), 'faults-many': own(broken(BROKEN.form, BROKEN.signin, BROKEN.copy), H), 'fault-over-home': own(broken({ ...BROKEN.copy, ...OVER }), H),
  fault: own(opensBroken(BROKEN.copy), H), 'fault-over': own(opensBroken({ ...BROKEN.copy, ...OVER }), H), 'area-fault': own(opensBroken(BROKEN.lists), H),
  'faults-list': own(underMore('Messages', (given) => { given.alarms = [BROKEN.form, { ...BROKEN.signin, opened: clock('10:12') }, { ...BROKEN.copy, ...OVER, opened: clock('10:36') }, { ...BROKEN.photos, opened: clock('14:30', -3) }]; }), H),
  'answer-not-checked': own((around) => says('returns', { at: NOW })(answered(around, 'returns', '30 days', { change: NOCHECK(around) }))),
  'irreversible-not-checked': own((around) => answered(around, 'money', 'Only for a whole order', { change: NOCHECK(around) })),
  'consent-not-checked': own((around) => signed(around, { change: NOCHECK(around) }), H),
  'page-differs': own((around) => says('returns', { at: NOW })(answered(around, 'returns', '30 days', { change: DIFFERS(around) }))),
  'irreversible-page-differed': own((around) => settled(since(answered(around, 'money', 'Only for a whole order', { at: clock('8:05') }), NOW), ({ desk }) => { desk.asksAnew(ROW.money, { why: 'page-differs', on: named(around, 'Studio'), since: clock('7:50'), at: clock('8:05') }); })),
  'page-differs-question': own((around) => asked('money', (_item, given) => DIFFERS(around)(given))(around)),
  'device-removed': own(removed),
  'first-phone': own((around) => atDigits(around), H),
  'first-phone-wrong': own((around) => atDigits(around, 3), H),
  'first-phone-right': own((around) => { const page = atDigits(around); page.press('first-digits'); page.event({ what: 'digits-came', came: { person: 'Hanna Wilk' } }); return page; }, H),
  'first-phone-own-key': own((around) => { const page = atDigits(around); page.press('has-key'); return page; }, H),
  'first-phone-ended': own((around) => atDigits(around, 0), H),
  'keys-taken-away': own((around) => { const page = open(around); page.event({ what: 'door', door: { kind: 'taken', at: clock('10:44'), from: null } }); return page; }, H),

  keys: own(keys()),
  'second-key': own((around) => settled(says('returns', { at: clock('10:41') })(answered(around, 'returns', '30 days', { change: (given) => { given.keys.length = 1; } })), ({ desk }) => { desk.given.log.push({ kind: 'second-key', id: 'second', at: NOW }); })),
  'keys-one': own(keys((given) => { for (const one of given.keys) one.keeper = 'Apple'; })),
  'keys-remove': own((around) => { const page = keys((given) => (hanna(around) ? letIn : second)(given, around))(around); return asks(page, hanna(around) ? secondId(page) : `key of ${around.device}`); }),
  'keys-last': own(keys((given) => { given.keys.length = 1; })),
  'key-ended': own((around) => ended(hanna(around) ? 1 : 0)(around)),
  'key-end-late': own(keys((given, around) => { second(given, around); given.keys[1]!.ended = { at: clock('10:31'), left: [hanna(around) ? { on: 'Studio', project: null } : { on: null, project: PROJECTS.returns }], confirmed: [] }; })),
  'keys-let-in': own(keys((given, around) => { letIn(given, around); const old = around.device === 'phone' ? 'computer' : 'phone'; given.keys.at(-1)!.vouched!.whose = { name: null, device: old }; if (hanna(around)) given.keys.splice(1, 1); })),
  'keys-add': own((around) => { const page = keys()(around); page.press('add-device'); return page; }),
  'keys-add-new': own((around) => { const page = open(around, () => {}, { door: { kind: 'stranger' } }); page.press('Add this device'); page.finger(); page.event({ what: 'key-made', key: 'a new key', digits: DIGITS }); return page; }),
  ...Object.fromEntries(([['', 5], ['-wrong', 4], ['-ended', 0]] as const).map(([name, left]) => [`keys-compare${name}`, own((around) => { const page = keys((given, on) => { asksToJoin(given, on); given.keys.at(-1)!.tries = left; })(around); page.press('Type its digits'); return page; })])),
  'key-added': own((around) => open(around, (given) => { given.keys.push(key(NEW(around), 'Google', { since: NOW })); given.news.push({ id: 'news', code: 'new-key', at: NOW, key: { name: null, device: NEW(around) } }); })),
  'key-not-known': own(keys(notKnown)),
  'keys-full': own(keys((given) => { [null, 'Old phone', 'Browser in the kitchen', 'Work laptop with a very long name'].forEach((name, n) => given.keys.push(key(['tablet', 'phone', 'computer', 'computer'][n] as string, null, { id: `more ${n}`, name, used: clock('12:00', n - 21) }))); }), H),

  'area-open': own((around) => asked('halden', (_item, given) => add(given, 'halden2'))(around), H),
  'area-answered': own((around) => answered(around, 'halden', 'The one from May'), H),
  'area-no-thread': own((around) => answered(around, 'halden', 'The one from May', { held: CLOSED }), H),
  'area-took-consent': own((around) => says('mail', { begun: clock('10:33'), by_area: 'Halden' })(signed(around)), H),
  'area-words': own((around) => { const page = open(around); page.write('say', 'Does Returns portal have to wait for Halden?'); return page; }, H),
  ...COMPUTERS,
};
/** The page in one of these states. */
export function reach(name: string, device: Device = 'phone', who: Who = 'hanna'): Page {
  const state = STATES[name];
  if (!state) throw new Error(`no state is called ${name}`);
  return state.reach({ who, device });
}
