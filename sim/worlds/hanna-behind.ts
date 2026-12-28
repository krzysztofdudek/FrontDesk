import type { Answer, Given, Item } from '../things/given.ts';
import { ask, clock, option, type Project } from './hanna-asks.ts';

/** What Hanna has behind her: the answers she gave earlier, and what was broken. As docs/prototype.html has them. */

/** An answer that was given earlier, and what its computer has said of it since. */
export const answeredAt = (question: Item, at: string, more: Partial<Answer>): Answer =>
  ({ kind: 'answer', id: `earlier ${question.item}`, project: question.project, item: question.item, question, pick: null, words: null, files: [], about: null, at, state: 'arrived', until: null, code: null, said: { at, thread: true }, held: null, signed: true, not_signed: null, replies: [], before: null, key: null, ...more } as Answer);
type Before = { on: Project; at: string; title: string; options?: string[]; pick?: number | null; words?: string | null; consent?: boolean };
function before(n: number, { on, at, title, options = [], pick = null, words = null, consent = false }: Before): Answer {
  const question = ask(on, `${90 + n}`, consent ? 'consent' : 'decision', { since: at, text: title, context: 'It was asked earlier.', options: options.map((one) => option(one, 'As it says.')), ...consent ? { agree: { to: 'Fern Cargo', place: 'By mail', text: 'The list of depots' } } : {} });
  return answeredAt(question, at, { pick, words, said: { at, begun: at, done: at } });
}
export const EARLIER: Answer[] = [
  before(1, { on: 'returns', at: clock('10:20'), title: 'Should the form ask why something comes back?', options: ['Yes, in one line', 'No'], pick: 1 }),
  before(2, { on: 'rates', at: clock('16:10', -1), title: 'Can the list of depots go to Fern Cargo?', consent: true, pick: 2 }),
  before(3, { on: 'till', at: clock('9:30', -4), title: 'Should the till report count gift cards as sales?', options: ['Yes', 'No'], words: 'Only when somebody pays with one.' }),
  before(4, { on: 'halden', at: clock('11:00', -8), title: 'May a carrier see the addresses of all depots?', options: ['Yes', 'Only its own'], pick: 2 }),
  before(5, { on: 'returns', at: clock('15:45', -11), title: 'How long can a customer send sale items back?', options: ['30 days', '14 days'], pick: 1, words: 'also for sale items.' }),
  before(6, { on: 'returns', at: clock('8:50', -19), title: 'Five working days for the money, or three?', options: ['Five', 'Three'], pick: 1, words: 'The bank does nothing at weekends.' }),
].reverse();

type Alarm = Given['alarms'][number];
const broken = (id: string, from: string, since: string, text: string[], more: Partial<Alarm> = {}): Alarm => ({ id, area: 'Home', own: true, from, since, at: since, text: text.join('\n'), over: null, opened: null, ...more });
export const BROKEN = {
  copy: broken('nightly-copy', 'Attic, the nightly copy', clock('8:52'), ['The nightly copy stopped', 'The disk for the copies is full. The copy of yesterday is whole.', '', 'Everything else works.']),
  signin: broken('parcel-statistics', 'Studio, the parcel statistics', clock('10:05'), ['Studio is signed out of the parcel statistics', 'The numbers of today are missing. Those of yesterday are whole.']),
  form: broken('returns-form', 'Attic, the returns form', clock('10:39'), ['Customers cannot open the returns form', 'It has answered nobody since 10:39. The shop itself works.']),
  lists: broken('lists-of-carriers', 'Mill, the lists of carriers', clock('10:31'), ['The list from May cannot be opened', 'The file came broken by mail. The one from March is whole.'], { area: 'Halden', own: false }),
  photos: broken('photographs', 'Studio, the photographs', clock('14:05', -3), ['New photographs are not saved', 'The folder for them is not there any more.']),
} as const;
export const OVER = { over: clock('10:36') };
