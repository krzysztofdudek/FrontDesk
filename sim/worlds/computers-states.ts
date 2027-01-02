import type { Page } from '../page.ts';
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
/** Renting of an Engine Room that says how many it may have, with two of them there. */
const settable = (change: Record<string, unknown> = {}) => (written: Written) => { Object.assign(written.rented as object, { wanted: 2, computers: 2, price_hour: 0.4, renews_at: clock('0:00', 30), ...change }); };
const setting = (then: (page: Page) => void = () => {}) => (around: Around): Page => { const page = room(settable())(around); page.press('Change'); then(page); return page; };
const machinesOf = (page: Page) => { if (!page.machines) throw new Error('this page has no computers'); return page.machines; };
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
  'computers-memory': room((written) => { written.waiting[2]!.why = 'no-free-memory'; }),
  'computers-rent-limits': room(settable()),
  'computers-rent-form': setting(),
  'computers-rent-wrong': setting((page) => { page.write('limit-day', 'ten'); page.write('limit-month', '40'); page.press('One fewer'); }),
  'computers-rent-ask-month': setting((page) => { page.write('limit-month', '100'); page.press('Save'); page.after(800); }),
  'computers-rent-ask-day': setting((page) => { page.write('limit-day', '12,50'); page.press('Save'); page.after(800); }),
  'computers-rent-under-way': (around) => { const page = setting()(around); machinesOf(page).becomes = { became: 'under-way' }; page.press('One fewer'); page.press('Save'); return page; },
  'computers-rent-refused': (around) => { const page = setting()(around); machinesOf(page).becomes = { became: 'turned-down', code: 'needs-key' }; page.write('limit-day', '6'); page.press('Save'); return page; },
  'computers-rent-half': (around) => { const page = setting()(around); machinesOf(page).becomes = { became: 'turned-down', code: 'the order could not be kept' }; Object.assign(machinesOf(page).written.rented as object, { limit_day: 6 }); page.press('One fewer'); page.write('limit-day', '6'); page.press('Save'); return page; },
  'computers-rent-changed': (around) => { const page = setting()(around); Object.assign(machinesOf(page).written.rented as object, { limit_month: 80 }); page.write('limit-day', '6'); page.press('Save'); return page; },
  'computers-rent-none-wanted': room(settable({ wanted: 0, computers: 0, works: 0, runs: [], ends_at: null, why_not_more: 'most-at-once' })),
  'computers-rent-no-limit': room(settable({ computers: 0, works: 0, runs: [], ends_at: null, limit_day: null, limit_month: null })),
  'computers-rent-none-yet': room((written) => { settable({ computers: 0, works: 0, runs: [], ends_at: null })(written); Object.assign(written, { waiting: [], waiting_hidden: 0 }); }),
  'computers-rent-unnamed': room(settable({ computers: 0, works: 0, runs: [], ends_at: null })),
  'computers-rent-over-limit': room(settable({ computers: 0, works: 0, runs: [], ends_at: null, why_not_more: 'over-the-limit' })),
  'computers-rent-unknown-money': room(settable({ computers: 0, works: 0, runs: [], ends_at: null, why_not_more: 'unknown-money' })),
  'computers-rent-pauses': room(settable({ computers: 0, works: 0, runs: [], ends_at: null, why_not_more: 'service-pauses' })),
  'computers-rent-set-aside': room(settable({ computers: 0, works: 0, runs: [], ends_at: null, why_not_more: 'money-set-aside' })),
  'computers-rent-most': room(settable({ why_not_more: 'most-at-once' })),
  'computers-rent-starts': room(settable({ computers: 0, works: 0, runs: [], ends_at: null, why_not_more: 'starts-of-the-day' })),
  /** An Engine Room that says no number of rented computers has none to change. */
  'computers-rent-older': (around) => { const page = room()(around); page.press('Change'); return page; },
  'computers-rent-off': (around) => { const page = room()(around); page.press('Rent computers'); return page; },
  'computers-rent-stopped': room(rent({ spent_today: 8, spent_month: 49.1, ends_at: null, why_not_more: 'money-of-the-day' })),
  'computers-money': room(rent({ works: 0, runs: [], spent_month: 60, ends_at: null, why_not_more: 'money-of-the-month' })),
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
