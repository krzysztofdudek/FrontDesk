import type { Setting } from '../things/engine-settings.ts';
import { clock } from './hanna-asks.ts';

type More = Partial<Setting>;
const setting = (id: string, kind: string, name: string | null, label: string, says: string, value: Setting['value'], more: More = {}): Setting => ({
  id, of: { kind, name }, label, says, value, default: null, kind: typeof value === 'boolean' ? 'switch' : 'number', used: null, spends: false, daily: true, can: true, why_not: null, why_says: null, set: null, until: null, then: null, ...more,
});
const money = (id: string, label: string, says: string, value: number, used: number, more: More = {}) => setting(id, 'rented', null, label, says, value, { min: 0, max: 1000, step: 0.5, unit: 'money', currency: 'USD', decimals: 2, used, spends: true, ...more });
const count = { min: 0, max: 100, step: 1, unit: 'computers' };
const share = { min: 10, max: 100, step: 5, unit: 'percent', default: 70 };
const after = { min: 0, max: 1440, step: 5, unit: 'minutes', default: 10, daily: false };
const ONLY_CARD = 'The card of the area does not allow it, and only the card can change that.';

const computer = (name: string, gives: number, more: More = {}): Setting[] => [
  setting('in_queue', 'computer', name, 'Takes new jobs', 'When it is off, no new job begins there, and those that run go on to their end.', true, { default: true }),
  setting('gives.shared', 'computer', name, 'Share of cores while you work there', 'Jobs may use so much of its processor while somebody is there.', gives, { ...share, ...more }),
  setting('person', 'computer', name, 'Nobody is there after', 'So long after the last touch jobs may use more of it. 0 means that nobody ever sits there.', 10, after),
];
const area = (name: string, value: boolean, why: string, says: string) => setting('rented', 'area', name, 'May use rented computers', 'Whether work of this area may go to rented computers.', value, { default: false, daily: false, can: false, why_not: why, why_says: says });

/** What the invented Engine Room of Hanna's computers can be told. It is the same as the card of rented computers shows. */
export const settingsOfHanna = (): Setting[] => [
  setting('rent.on', 'rented', null, 'Rent computers', 'When it is off, no new computer is rented, and those that are there finish their jobs.', true),
  setting('rent.most', 'rented', null, 'Rented computers at once', 'No more than so many are there at the same time.', 2, { ...count, default: 3 }),
  money('rent.day', 'Money for rented computers in a day', 'No other computer is rented once this is used up, until midnight.', 8, 3.1, { set: { by: 'person', on: 'Studio', since: clock('18:04', -1), from: 'page' } }),
  money('rent.month', 'Money for rented computers in a month', 'No other computer is rented once this is used up, until the month of the bill ends.', 60, 41.2, { set: { by: 'person', on: 'Studio', since: clock('9:00', -1), from: null }, until: clock('18:00', 2), then: 40 }),
  setting('rent.stays', 'rented', null, 'Keep an empty rented computer', 'It stays and costs money until a job needs its place or its money.', false, { default: false, daily: false }),
  ...computer('Studio', 50, { set: { by: null, on: null, since: clock('9:00', -1), from: null } }),
  ...computer('Attic', 70),
  ...computer('Cellar', 70, { can: false, why_not: 'no-effect-now', why_says: 'It counts only where cores are given by use.' }),
  ...computer('Porch', 70, { set: { by: 'program', on: 'Porch', since: clock('8:10'), from: null } }),
  area('Osprey Ferries', false, 'card-says-no', ONLY_CARD),
  area('Own work', true, 'no-effect-now', 'The card of the area allows it, and only the card can change that.'),
];

/** One that the page never heard of, one of a kind that it does not know, one with a choice, and words that are too long for a line. */
export const odd = (): Setting[] => [
  setting('rent.region', 'rented', null, 'Where computers are rented', 'A rented computer is placed there.', 'north', { kind: 'choice', default: 'north', choices: [{ value: 'north', label: 'North' }, { value: 'south', label: 'South' }, { value: 'far', label: 'Far away' }] }),
  setting('rent.sky', 'rented', null, 'The sky above them', 'A kind of setting that this page does not know.', 'blue', { kind: 'colour' }),
  setting('rent.warm', 'rented', null, 'Warm up before work', 'A setting that the page never heard of.', 4, { min: 0, max: 20, step: 1 }),
  setting('rent.note', 'rented', null, `A very long name of a setting that goes on ${'and on '.repeat(3)}`.trim(), `It says a great deal about itself, ${'more than anybody reads, '.repeat(6)}and then stops.`, true),
];
