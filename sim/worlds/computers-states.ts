import type { Setting } from '../things/engine-settings.ts';
import type { Page } from '../page.ts';
import { odd, settingsOfHanna } from './computers-settings.ts';
import type { Written } from '../things/engine-room.ts';
import { EARLIER } from './hanna-behind.ts';
import { clock, NOW } from './hanna-asks.ts';
import { byPerson, byProgram, computers, group, job, run } from './hanna-computers.ts';
import { open, type Around, type Who } from './hanna-page.ts';

type Group = Written['groups'][number];
const HANNA: Who[] = ['hanna'];
const first = (written: Written) => written.groups[0] as Group;
/** Goes there as a person does. */
export function toComputers(page: Page): Page {
  for (const room of ['more', 'computers']) { const door = page.buttons().find((one) => one.act === 'go' && one.value === room); if (!door) throw new Error(`no way leads to ${room}`); page.after(800); page.pressNow(door); }
  return page;
}
/** The room of the computers, with what is different this morning. */
export const room = (change: (written: Written) => void = () => {}, before: (page: Page) => void = () => {}) => (around: Around): Page => {
  const written = computers();
  change(written);
  const page = open(around, () => {}, { written });
  before(page);
  return toComputers(page);
};
/** Renting of an Engine Room that says how many it may have, with two of them there, and that has settings. */
const settable = (change: Record<string, unknown> = {}) => (written: Written) => { Object.assign(written.rented as object, { wanted: 2, computers: 2, price_hour: 0.4, renews_at: clock('0:00', 30), mends: [], ...change.computers === 0 && { price_hour: 0 }, ...change }); };
const machinesOf = (page: Page) => { if (!page.machines) throw new Error('this page has no computers'); return page.machines; };
/** The room with the settings of Hanna's computers behind it. */
const listed = (change: (list: Setting[]) => Setting[] | null = (list) => list, card: Record<string, unknown> = {}) => (around: Around): Page => {
  const page = room(settable(card))(around);
  machinesOf(page).room.settings = change(settingsOfHanna());
  return page;
};
const setting = (then: (page: Page) => void = () => {}, change?: (list: Setting[]) => Setting[], card: Record<string, unknown> = {}) => (around: Around): Page => { const page = listed(change, card)(around); page.press('Change'); then(page); return page; };
const ask = (field: string, text: string) => (page: Page) => { page.write(field, text); page.press('Save'); page.after(800); };
export const fieldOf = (id: string, name: string | null = null, kind = name === null ? 'rented' : 'computer') => `set ${JSON.stringify([kind, name, id])}`;
/** The answer to the order that went out last comes now. */
export const answers = (page: Page) => {
  const machines = machinesOf(page);
  const of = machines.asked.findLast((one) => one.do === 'set')!;
  machines.slow = false;
  page.event({ what: 'computers', of, given: machines.take(of) });
};
const sayingNo = (code: string, then: (page: Page) => void = (page) => { page.press('One more'); page.press('Save'); }) => setting((page) => { machinesOf(page).room.refusesSet['rent.most'] = code; then(page); });
const toComputer = (name: string, then: (page: Page) => void = () => {}) => (around: Around): Page => { const page = listed()(around); page.pressNow(page.buttons().find((one) => one.act === 'settings-open' && one.value?.includes(name))!); then(page); return page; };
const rent = (change: Record<string, unknown>) => (written: Written) => { Object.assign(written.rented as object, change); };
/** Somebody has touched "Pause both", and this became of it. */
const asked = (became: string) => (around: Around) => { const page = room()(around); machinesOf(page).becomes = { became }; page.press('Pause both'); return page; };
const said = (what: string, code: string | null = null) => room(() => {}, (page) => { Object.assign(machinesOf(page), { said: what, code }); });
const unusual = (what: string, more: Record<string, unknown> = {}) => ({ what, computer: null, since: null, ends: 'by-itself', who: null, why: null, ...more });

const NOBODY = [['Attic', 'system'], ['Cellar', 'system'], ['Loft', 'lacks'], ['Shed', 'not-named-here'], ['Barn', 'chip'], ['Porch', 'silent'], ['Garage', 'out']].map(([on, why]) => ({ on, why, program: why === 'lacks' ? 'swift' : null }));
function full(written: Written) {
  first(written).runs.push(run('Attic', 'Carrier rates', 'comparison of all price tables from the last three years', 2, 40), run('Attic', 'Till reports', 'all tests', 1, 6));
  const build = (on: string) => [run(on, 'Garden planner', 'full build', 4, 11)];
  written.groups.push(group(['Loft'], 'works', [6, 8], { limits: ['hot'], runs: build('Loft') }), group(['Shed'], 'free', null, { limits: ['only-landings'] }), group(['Barn'], 'works', [14, 14], { limits: ['one-at-a-time'], runs: build('Barn') }), group(['Garage'], 'free', [2.6, 6], { held: byProgram('the disk is being checked', null) }));
  const [large, mac] = [{ not_rented: 'too-large' }, { system: 'macos', not_rented: 'needs-a-mac' }];
  written.waiting = [job('Garden planner', 'all tests', 'starts-now', 0, { since: clock('9:39') }), ...written.waiting.map((one, n) => ({ ...one, ahead: n + 1 })),
    ...[job('Returns portal', 'all tests', 'after-other-work', 4, { starts_about: clock('11:05') }), job('Garden planner', 'how fast the pages open', 'needs-quiet', 5, { starts_about: clock('11:30') }), job('Till reports', 'all tests', 'nobody-takes-work', 6, { system: 'macos', reasons: NOBODY }),
    job('Returns portal', 'full build', 'no-free-cores', 7, large), job('Garden planner', 'all tests', 'no-free-mac', 8, mac), job('Till reports', 'full build', 'no-free-cores', 9, large), job('Returns portal', 'all tests', 'no-free-mac', 10, mac), job('Garden planner', 'full build', 'no-free-cores', 11, large)].map((one, n) => ({ ...one, since: clock(`10:${20 + n}`) }))];
}

/** The same jobs had run as long at that earlier hour. */
const asAt = (time: string) => (written: Written) => { for (const one of [...written.groups, written.rented].flatMap((of) => of?.runs ?? [])) one.since = one.since && new Date(Date.parse(one.since) - Date.parse(NOW) + Date.parse(clock(time))).toISOString(); };

/** The states of the computers. */
export const COMPUTERS: Record<string, { who: Who[]; reach: (around: Around) => Page }> = Object.fromEntries(Object.entries<(around: Around) => Page>({
  computers: room(),
  'computers-paused': (around) => { const page = room()(around); page.press('Pause both'); return page; },
  'computers-one-works': room((written) => {
    const pair = first(written);
    Object.assign(pair.computers[1]!, { state: 'free' });
    Object.assign(pair, { hidden: { jobs: 0, cores: 0, computers: 0 }, runs: pair.runs.filter(({ on }) => on === 'Studio') });
  }),
  'computers-other-area': room((written) => { first(written).hidden.computers = 1; written.unusual = [unusual('held-without-need')]; }),
  'computers-held': room((written) => { first(written).held = byProgram('a recording is being transcribed', clock('11:15')); }),
  'computers-nobody': room((written) => {
    first(written).held = byPerson();
    written.waiting = [job('Garden planner', 'pictures for the phone', 'nobody-takes-work', 0, { since: clock('9:32'), reasons: [['Cellar', 'memory'], ['Studio', 'out'], ['Attic', 'out'], ['Porch', 'silent']].map(([on, why]) => ({ on, why, program: null })) }), { ...written.waiting[0], ahead: 1 }];
    written.waiting_hidden = 0;
  }),
  'computers-set-aside': room((written) => {
    written.waiting[1] = job('Till reports', 'all tests', null as unknown as string, 1, { since: clock('9:58'), set_aside: true });
    written.standing = written.waiting.map((one) => ({ project: one['project'], count: 1, why: one['why'] && 'no-free-mac', since: one['since'], ends_by: 'by-itself', on: null, needs_cores: null, free_cores: null, ceiling: null }));
    Object.assign(written, { standing_hidden: 1, first: null });
  }),
  'computers-no-job-begins': room((written) => {
    written.in_itself = { nothing_begins: clock('10:40'), list_incomplete: null };
    written.waiting = written.waiting.map(({ starts_about: _, ...job }) => job as typeof written.waiting[number]);
    written.state = { is: 'broken', why: null, since: clock('10:40'), likely_done_at: null, ends_by: 'person', waiting_since: clock('9:41') };
  }),
  'computers-list-incomplete': room((written) => { written.in_itself = { nothing_begins: null, list_incomplete: clock('10:40') }; }),
  'computers-memory': room((written) => { written.waiting[2]!.why = 'no-free-memory'; }),
  'computers-rent-limits': listed(),
  'computers-rent-form': setting(),
  'computers-rent-more': setting((page) => page.press('More settings')),
  'computers-rent-wrong': setting((page) => { page.write(fieldOf('rent.day'), 'ten'); page.write(fieldOf('rent.month'), '40'); page.press('One fewer'); page.press('Save'); }),
  'computers-rent-ask-month': setting(ask(fieldOf('rent.month'), '100'), (list) => list, {}),
  'computers-rent-ask-day': setting(ask(fieldOf('rent.day'), '12,50')),
  'computers-rent-ask-tried': setting((page) => { machinesOf(page).room.tried = { costs_at_most: 88.4, ends_at: clock('16:30') }; ask(fieldOf('rent.day'), '12')(page); }),
  'computers-rent-under-way': setting((page) => { machinesOf(page).slow = true; page.press('One fewer'); page.press('Save'); }),
  'computers-rent-set': setting((page) => { page.press('One more'); page.press('Save'); }),
  'computers-rent-half': setting((page) => { machinesOf(page).room.refusesSet['rent.day'] = 'not-kept'; page.press('One fewer'); page.write(fieldOf('rent.day'), '6'); page.press('Save'); }),
  'computers-rent-changed': setting((page) => { machinesOf(page).room.settings![3]!.value = 80; ask(fieldOf('rent.month'), '50')(page); page.press('Yes, up to $50 a month'); }),
  'computers-rent-ends': setting(ask(fieldOf('rent.month'), '50')),
  'computers-rent-ask-two': setting((page) => { machinesOf(page).room.tried = { costs_at_most: 88.4, ends_at: clock('16:30') }; page.write(fieldOf('rent.day'), '12'); page.press('One more'); ask(fieldOf('rent.month'), '100')(page); }),
  'computers-rent-ask-asking': setting((page) => { machinesOf(page).slow = true; ask(fieldOf('rent.day'), '12')(page); }),
  'computers-rent-question-gone': setting((page) => { ask(fieldOf('rent.day'), '12')(page); machinesOf(page).room.settings!.find((one) => one.id === 'rent.day')!.value = 20; page.event({ what: 'woke' }); page.speaks(); }),
  'computers-rent-closed-on-its-way': setting((page) => { machinesOf(page).slow = true; page.press('One fewer'); page.press('Save'); page.press('Close'); }),
  'computers-rent-result-on-card': setting((page) => { machinesOf(page).room.refusesSet['rent.most'] = 'not-kept'; machinesOf(page).slow = true; page.press('One fewer'); page.press('Save'); page.press('Close'); answers(page); }),
  'computers-rent-refused': sayingNo('out-of-bounds'),
  'computers-rent-not-steering': sayingNo('may-not-steer'),
  'computers-rent-card-says-no': sayingNo('card-says-no'),
  'computers-rent-no-effect': sayingNo('no-effect-now'),
  'computers-rent-unknown-setting': sayingNo('unknown-setting'),
  'computers-rent-not-kept': sayingNo('not-kept'),
  'computers-rent-may-hold': sayingNo('may-still-hold'),
  'computers-rent-too-old': sayingNo('too-old'),
  'computers-rent-connection-ended': sayingNo('connection-ended'),
  'computers-rent-new-code': sayingNo('a-new-reason'),
  'computers-rent-lost': sayingNo('lost'),
  'computers-settings-odd': setting(() => {}, (list) => [...list, ...odd()]),
  'computers-settings-hidden': setting((page) => { machinesOf(page).room.settingsHidden = 2; machinesOf(page).room.settingsHiddenOf = { rented: 2, computer: 0, area: 0 }; page.press('Close'); page.press('Change'); }),
  'computers-settings-on-the-way': setting((page) => { machinesOf(page).slow = true; page.press('Close'); page.press('Change'); }),
  'computers-settings-not-come': (around) => { const page = listed()(around); machinesOf(page).room.noList = true; page.press('Change'); return page; },
  'computers-settings-old-queue': (around) => { const page = listed(() => null)(around); page.press('Change'); return page; },
  'computers-settings-computer': toComputer('Studio'),
  'computers-settings-computer-more': toComputer('Studio', (page) => page.press('More settings')),
  'computers-settings-fixed': toComputer('Cellar'),
  'computers-settings-areas': (around) => { const page = listed()(around); page.press('Areas'); return page; },
  'computers-rent-mends': setting(() => {}, (list) => list, { works: 0, computers: 0, runs: [], ends_at: null, why_not_more: 'money-of-the-month', spent_month: 60, mends: [{ id: 'rent.month', why: 'money-of-the-month', at_least: 65.5 }, { id: 'rent.most', why: 'most-at-once', at_least: 3 }] }),
  'computers-rent-none-wanted': room(settable({ wanted: 0, computers: 0, works: 0, runs: [], ends_at: null, why_not_more: 'most-at-once', mends: [{ id: 'rent.most', why: 'most-at-once', at_least: 1 }] })),
  'computers-rent-no-limit': room(settable({ computers: 0, works: 0, runs: [], ends_at: null, limit_day: null, limit_month: null, mends: [{ id: 'rent.day', why: 'needs-a-limit', at_least: 0.5 }, { id: 'rent.month', why: 'needs-a-limit', at_least: 0.5 }] })),
  'computers-rent-none-yet': room((written) => { settable({ computers: 0, works: 0, runs: [], ends_at: null })(written); Object.assign(written, { waiting: [], waiting_hidden: 0 }); }),
  'computers-rent-unnamed': room(settable({ computers: 0, works: 0, runs: [], ends_at: null })),
  'computers-rent-over-limit': room(settable({ computers: 0, works: 0, runs: [], ends_at: null, why_not_more: 'over-the-limit', mends: [{ id: 'rent.day', why: 'over-the-limit', at_least: 9.5 }] })),
  'computers-rent-unknown-money': room(settable({ computers: 0, works: 0, runs: [], ends_at: null, why_not_more: 'unknown-money' })),
  'computers-rent-pauses': room(settable({ computers: 0, works: 0, runs: [], ends_at: null, why_not_more: 'service-pauses' })),
  'computers-rent-set-aside': room(settable({ why_not_more: 'money-set-aside' })),
  'computers-rent-most': room(settable({ why_not_more: 'most-at-once' })),
  'computers-rent-starts': room(settable({ computers: 0, works: 0, runs: [], ends_at: null, why_not_more: 'starts-of-the-day' })),
  /** An Engine Room before 0.18.0 names nothing that would mend it, and has no settings. */
  'computers-rent-older': room((written) => { Object.assign(written.rented as object, { wanted: 2, computers: 2 }); }),
  'computers-rent-off': (around) => { const page = room()(around); page.press('Rent computers'); return page; },
  'computers-rent-stopped': room(rent({ spent_today: 8, spent_month: 49.1, ends_at: null, why_not_more: 'money-of-the-day', mends: [{ id: 'rent.day', why: 'money-of-the-day', at_least: 8.4 }] })),
  'computers-money': room(rent({ works: 0, runs: [], spent_month: 60, ends_at: null, why_not_more: 'money-of-the-month', mends: [{ id: 'rent.month', why: 'money-of-the-month', at_least: 60.4 }] })),
  'computers-money-renews': room((written) => { rent({ works: 0, runs: [], spent_month: 60, ends_at: null, why_not_more: 'money-of-the-month', renews_at: clock('0:00', 30) })(written); written.unusual = [unusual('money-ends')]; }),
  'computers-rent-renews': room(rent({ renews_at: clock('0:00', 30) })),
  'computers-unusual': room((written) => { rent({ works: 0, runs: [], ends_at: null })(written); written.unusual = [unusual('renting-stopped', { since: clock('9:05'), ends: 'needs-a-person' }), unusual('of-a-new-kind', { computer: 'Attic', ends: 'needs-a-person' })]; }),
  'computers-passing': room((written) => { rent({ spent_month: 55.1 })(written); first(written).hidden.computers = 1; written.unusual = [unusual('computer-silent', { since: clock('9:50') }), unusual('held-without-need', { computer: 'Studio' }), unusual('money-ends')]; }),
  'computers-silent': room(asAt('10:14'), (page) => { machinesOf(page).since = clock('10:14'); }),
  'computers-act-unknown': asked('nobody-knows'),
  'computers-act-lapsed': asked('lapsed'),
  'computers-ended': said('refused', 'connection-ended'),
  'computers-newer': said('newer'),
  'computers-none': (around) => { const page = open(around, (given) => { given.computers = false; given.log.unshift(...EARLIER.map((one) => structuredClone(one))); }); page.press('More'); return page; },
  'computers-first': room((written) => { written.groups = [group(['Cellar'], 'free', [0.3, 4])]; written.waiting = []; written.waiting_hidden = 0; written.rented = null; }),
  'computers-full': room(full),
}).map(([name, reach]) => [name, { who: HANNA, reach }]));
