import type { Page } from '../page.ts';
import type { AgentRow, Agents, Given, TalkEntry, Talked, Way } from '../things/given.ts';
import { ASKS, clock, FILES, sumOf } from './hanna-asks.ts';
import { open, type Around } from './hanna-page.ts';

/** The same words of an agent in the talk and beside an answer. */
export const MARKS = '## Where it stands\n\nThe form is **finished**, as in [the plan](https://plan.example/returns).\nTwo things wait for you:\n\n- how long a customer can send things back\n- the text messages at the provider\n\n| Carrier | Price per parcel |\n|---|---|\n| North | 4.20 |\n| South | 3.90 |\n\n```\nnpm test\n```';

/** The agents of docs/prototype.html, by the short names that it gives them. The area of Halden has no row. */
const THREADS = {
  returns: ['Attic', 'Returns portal • Lead', 'Shop', true, clock('10:21')],
  rates: ['Studio', 'Carrier rates • Lead', 'Shop', true, clock('9:05')],
  label: ['Studio', 'Returns portal: the label for parcel machines', 'Shop', false, clock('10:00', -1)],
  garden: ['Attic', 'Orchard • Lead', 'At home', true, clock('10:00', -2)],
  recipes: ['Attic', 'Rezepte: die Einkaufsliste', 'At home', false, clock('10:00', -9)],
  halden: ['Mill', 'Depots • Lead', null, true, clock('10:00', -1)],
  till: ['Attic', 'Which till report do we need?', null, false, clock('10:00', -19)],
  old: ['Attic', 'Returns portal: the label, first try', 'Shop', false, clock('10:00', -33)],
  rates2: ['Attic', 'Carrier rates • Lead', 'Shop', true, clock('10:00', -2)],
} as const;
export type Thread = keyof typeof THREADS;
const idOf = (name: Thread) => `thread-${name}`;
export const named = (name: Thread) => JSON.stringify([THREADS[name][0], idOf(name)]);
const LISTED: Thread[] = ['returns', 'rates', 'label', 'garden', 'recipes', 'halden', 'till'];
/** What a row says of a thread beside what the list above does. */
const APART: Partial<Record<Thread, Partial<AgentRow>>> = { halden: { area: 'Halden' } };

const rowOf = (name: Thread, more: Partial<AgentRow> = {}): AgentRow => {
  const [on, title, , lead, talked] = THREADS[name];
  return { on, thread: idOf(name), title, lead, works: name === 'rates' ? clock('10:31') : null, talked, answered: null, closed: false, twin: false, ...APART[name], ...more };
};
export type More = Partial<Record<Thread, Partial<AgentRow>>>;
export function agentsOf(names: Thread[] = LISTED, { silent = [], more = {} }: { silent?: Agents['silent']; more?: More } = {}): Agents {
  const groups = [...new Set(names.map((name) => THREADS[name][2]))];
  return { read: clock('10:42'), silent, groups: groups.map((group) => ({ name: group, rows: names.filter((name) => THREADS[name][2] === group).map((name) => rowOf(name, more[name])) })) };
}

type With = { agents?: Agents; change?: (given: Given) => void };
/** The page of someone whose computers let it talk with their agents. */
export const withAgents = (around: Around, { agents = agentsOf(), change = () => {} }: With = {}): Page => open(around, (given) => { given.log = []; given.agents = agents; change(given); });

const mine = (text: string, at: string, way: Way | null = { state: 'in', since: at, on: 'Attic' }, by = 'page'): TalkEntry => ({ kind: 'mine', id: `words ${text}`, at, text, by, way });
const answer = (text: string, at: string, kind: 'answer' | 'before' = 'answer', isCut = false): TalkEntry => ({ kind, id: `answer ${text.slice(0, 20)}`, at, text, isCut, to: null });
const BASE = [mine('Can the label say until which day it can be sent?', clock('10:21')), answer('Yes. It will stand under the address, as “Send it by 12 January”. I put it in now, and you see it on the next label.', clock('10:21'))];
const BOLD = 'Please put the day in bold.';
const bold = (state: string, at = clock('10:30'), since = at, on = 'Attic') => mine(BOLD, at, { state, since, on });

type Talk = { name?: Thread; entries?: TalkEntry[]; agents?: Agents; more?: Partial<Talked>; change?: (given: Given) => void };
/** One talk open on the page, as the person opens it. */
export const talking = ({ name = 'returns', entries = BASE, agents, more = {}, change = () => {} }: Talk = {}) => (around: Around): Page => {
  const page = withAgents(around, {
    agents, change: (given) => {
      given.agent = { on: THREADS[name][0], thread: idOf(name), title: THREADS[name][1], state: 'open', movedTo: null, replaced: null, asOf: null, entries: structuredClone(entries), ...more };
      change(given);
    },
  });
  page.event({ what: 'press', act: 'agent', value: named(name) });
  return page;
};

export const TALKS: Record<string, (around: Around) => Page> = {
  'agent-talk': talking(),
  'agent-first': talking({ name: 'garden', entries: [] }),
  'agent-working': talking({ entries: [...BASE, bold('in', clock('10:41')), { kind: 'working', at: clock('10:41') }] }),
  'agent-next': talking({ entries: [...BASE, bold('next', clock('10:41'))] }),
  'agent-asks': talking({
    entries: [...BASE, mine('Can the money go back by itself?', clock('10:36')), answer('It can, once I know what to do with the price of the delivery.', clock('10:36')), { kind: 'asks', item: ASKS.money().item }],
    change: (given) => { given.waits.push(ASKS.money()); },
  }),
  'agent-marks': talking({
    entries: [...BASE, mine('Use the larger letters.', clock('10:22'), null, 'typed'), answer('They are 14 points now.', clock('10:23')), mine('And is the line still where it was?', clock('10:24'), null, 'spoken'), answer('Yes, it has not moved.', clock('10:25')), mine('Then leave it there.', clock('10:26'), null, 'maya'), answer('It stays.', clock('10:27'))],
  }),
  'agent-shared': talking({ entries: [...BASE, mine('Which day should the label show?', clock('10:30')), answer('The last day on which it can be sent. The other one, the day of arrival, nobody can promise.', clock('10:35'), 'before'), answer('The pictures are done, and there is room on the disk again.', clock('10:36'))] }),
  'agent-late': talking({
    entries: [...BASE, mine('Print it on all three printers and tell me which is best.', clock('10:22')), answer('It runs now and takes about ten minutes. I tell you here.', clock('10:23')),
      { kind: 'later', id: 'later', at: clock('10:39'), text: 'The second printer is best. On the first one the line is too pale to find.', isCut: false, to: 'Print it on all three printers and tell me which is best.' }],
  }),
  'agent-wrote-nothing': talking({ entries: [...BASE, bold('in'), { kind: 'nothing', at: clock('10:37') }] }),
  'agent-stopped': talking({ entries: [...BASE, bold('in'), { kind: 'stopped', at: clock('10:33') }] }),
  'agent-computer-silent': talking({
    name: 'rates', entries: [mine('Which carrier is the cheapest so far?', clock('10:41'), { state: 'silent', since: clock('9:15'), on: 'Studio' })],
    agents: agentsOf(undefined, { silent: [{ on: 'Studio', since: clock('9:15') }] }), more: { asOf: clock('9:15') },
  }),
  'agent-own-window': talking({ entries: [...BASE, bold('asks')] }),
  'agent-held': talking({ entries: [...BASE, bold('held', clock('10:41'))] }),
  'agent-dropped': talking({ entries: [...BASE, bold('dropped')] }),
  'agent-choice': talking({ entries: [...BASE, bold('answered-there', clock('10:41'))] }),
  'agent-moved': talking({
    name: 'rates2', entries: [mine('Which carrier is the cheapest so far?', clock('10:41'), { state: 'moved', since: clock('10:41'), on: 'Studio' })],
    more: { state: 'moved', movedTo: { on: 'Studio', thread: idOf('rates') } },
  }),
  'agent-closed': talking({ name: 'old', entries: [mine('Leave it, we begin anew.', clock('10:00'), null), answer('It stays as it is.', clock('10:00'))], more: { state: 'closed', reopens: true } }),
  'agent-files': talking({
    entries: [...BASE, { ...mine('It should look like this one.', clock('10:30')), files: [{ name: 'Old label.jpg', sha256: sumOf('Old label.jpg'), bytes: 74_000, type: 'image/jpeg', says: null }] } as TalkEntry,
      { kind: 'later', id: 'new label', at: clock('10:38'), text: 'Here is the new one.', isCut: false, to: 'It should look like this one.', files: [FILES.label] }],
  }),
  'agent-replaced': talking({ entries: [], more: { replaced: clock('10:00', 4), older: { on: 'Attic', thread: idOf('old') } } }),
  'agent-gone': talking({ name: 'till', entries: [mine('Take the short one.', clock('10:41'), { state: 'gone', since: clock('10:41'), on: 'Attic' })], more: { state: 'gone' } }),
  'agent-area': talking({ name: 'halden', entries: [mine('Is the list from May complete?', clock('10:02')), answer('All but two addresses.', clock('10:02'))], more: { area: 'Halden' } }),
  'agent-too-long': talking({ entries: [...BASE, mine('Show me the whole text for the shop.', clock('10:30')), answer(MARKS, clock('10:31'), 'answer', true)] }),
};
