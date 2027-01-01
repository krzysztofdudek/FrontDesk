import type { Page } from '../page.ts';
import type { Written } from '../things/engine-room.ts';
import { ANSWERS } from './computers-answers.ts';
import { toComputers } from './computers-states.ts';
import { clock, NOW } from './hanna-asks.ts';
import { open, type Around, type Who } from './hanna-page.ts';

type Group = Written['groups'][number];
const HANNA: Who[] = ['hanna'];
/** The same answer as if it were given now: each hour in it lies as long ago as it did there. */
function today(answer: Written, now: string): Written {
  const by = Date.parse(now) - Date.parse(answer.at);
  const moved = JSON.parse(JSON.stringify(answer), (_name, value) => typeof value === 'string' && /^\d{4}-\d\d-\d\dT/.test(value) ? `${new Date(Date.parse(value) + by).toISOString().slice(0, 19)}Z` : value) as Written;
  if (moved.today) moved.today['since'] = clock('0:00');
  return moved;
}
/** The room of the computers with one of the answers, and what is different in it. */
export const answered = (answer: Written, change: (written: Written) => void = () => {}, before: (page: Page) => void = () => {}, now = NOW) => (around: Around): Page => {
  const written = today(answer, now);
  change(written);
  const page = open(around, () => {}, { written });
  before(page);
  return toComputers(page);
};
const { well, paused, broken, away, rentOn, rentOff, moneyUsedUp, older } = ANSWERS;
/** What its sentences say of the free cores of Anvil has to be what the card of Anvil shows. */
const slow = structuredClone(ANSWERS.slow) as Written;
Object.assign(slow.groups[0]!, { used_cores: 10.1, used_by_jobs: 6.2 });
/** Somebody touches the button for all computers, and this becomes of it. */
const pressed = (answer: Written, button: string, became: string, code?: string) => (around: Around) => { const page = answered(answer)(around); page.machines!.becomes = { became, ...code && { code } }; page.press(button); return page; };
const without = (...names: (keyof Written)[]) => (written: Written) => { for (const name of names) delete written[name]; };
const eachGroup = (change: (group: Group) => void) => (written: Written) => written.groups.forEach(change);
const eachRun = (change: (run: Group['runs'][number]) => void) => (written: Written) => [...written.groups, ...written.rented ? [written.rented] : []].flatMap(({ runs }) => runs).forEach(change);
const group = (names: string[], more: Partial<Group>): Group => ({ name: names[0]!, held: [], limits: [], only_own_jobs: false, computers: names.map((name) => ({ name, state: 'works', since: null })), runs: [], hidden: { jobs: 0, cores: 0, computers: 0 }, processors: 10, used_cores: 4, used_by_jobs: 3, ceiling: 8, used_at: clock('10:41'), ...more });
const stands = (project: string | null, count: number, why: string, more: Record<string, unknown> = {}) => ({ project, count, why, since: clock('9:20'), ends_by: 'by-itself', on: null, needs_cores: null, free_cores: null, ceiling: null, ...more });

const LONG = 'fernway/the-catalogue-of-every-garden-plant-with-pictures';
function much(written: Written) {
  const run = (on: string, project: string, title: string, minutes: number, expected: number | null) => ({ on, project, title, since: new Date(Date.parse(NOW) - minutes * 60_000).toISOString(), usual_seconds: 360, expected_seconds: expected, state: 'runs' });
  written.groups.push(
    group(['The computer under the stairs', 'Its guest'], { processors: 32, used_cores: 22.1, used_by_jobs: 20.2, ceiling: 30, runs: [...[13, 9, 9, 4].map((minutes) => run('Its guest', 'brook/tidebook', 'Tides page', minutes, 420)), run('The computer under the stairs', LONG, 'comparison of all pictures with those of the last three years', 2, 2400)] }),
    group(['Attic'], { processors: 4, used_cores: 0.2, used_by_jobs: 0, computers: [{ name: 'Attic', state: 'free', since: null }] }),
  );
  written.standing = [
    stands(LONG, 38, 'ceiling', { on: 'The computer under the stairs', needs_cores: 12, free_cores: 10, ceiling: 30 }), stands('brook/tidebook', 14, 'cores', { needs_cores: 4 }), stands('osprey/tidebook', 9, 'card-says-no', { ends_by: 'person' }), stands('brook/harbour', 7, 'kept-off', { on: 'Attic' }),
    stands('brook/letters', 5, 't3-late'), stands('brook/lantern', 3, 'short-memory', { on: 'Heron' }), stands('brook/lantern', 2, 'hot'), stands(null, 2, 'of-a-new-kind'), stands('brook/almanac', 1, 'lacks', { on: 'Anvil', since: null }),
  ];
  written.waiting = written.standing.flatMap(({ project, count, since }) => Array.from({ length: count as number }, (_, n) => ({ project, title: 'all tests', since, system: 'any', why: 'no-free-cores', on: null, ahead: n, not_rented: null, starts_about: null, reasons: [] })));
  written.today = { since: clock('0:00'), jobs: 3120, hidden: 212, usual_by_now: 1400, by_project: [[LONG, 1204], ['brook/harbour', 702], ['brook/tidebook', 455], ['osprey/tidebook', 310], ['brook/lantern', 120], ['brook/almanac', 76], ['brook/letters', 41]].map(([project, jobs]) => ({ project, jobs })) };
}
function nothing(written: Written) {
  Object.assign(written, { waiting: [], waiting_hidden: 0, standing: [], standing_hidden: 0, today: { since: clock('0:00'), jobs: 0, by_project: [], hidden: 0, usual_by_now: null } });
  for (const one of written.groups) { Object.assign(one, { runs: [], hidden: { ...one.hidden, jobs: 0 } }, one.used_cores === null ? {} : { used_cores: 0.4, used_by_jobs: 0 }); for (const machine of one.computers) machine.state = 'free'; }
  Object.assign(written.rented!, { works: 0, runs: [], ends_at: null, price_hour: 0, spent_today: 0, why_not_more: null });
}

/** The first card gets a mode, and the second the same processor's other word only when a test asks. */
export const moded = (is: 'full' | 'shared', by = 'seen', more: Record<string, unknown> = {}) => (written: Written) => {
  Object.assign(written.groups[0]!, { mode: { is, by, since: null, until: by === 'seen' ? null : clock('17:30'), cores: { full: 11, shared: 8 }, ...more }, ceiling: is === 'full' ? 11 : 8 });
};
const byMode = (answer: Written, button: string, became: string, code?: string) => (around: Around) => { const page = answered(answer, moded('shared'))(around); page.machines!.becomes = { became, ...code && { code } }; page.press('Give jobs more cores'); page.press(button); return page; };

const word = (project: string | null, until: string, more: Record<string, unknown> = {}) => ({ project, by: 'person', typed_on: 'Anvil', since: clock('9:00'), until, ...more });
/** Engine Room knows of projects that go first and keep off, and which goes first and which keeps off is changed. */
export const words = (first: string | null | undefined = null, change: (written: Written) => void = () => {}) => (written: Written) => {
  Object.assign(written, { first: first === null ? null : word(first === '' ? null : first ?? null, clock('16:00')), avoids: [], avoids_hidden: 0 });
  change(written);
};
const keeps = (written: Written) => { written.avoids = [{ ...word('brook/harbour', clock('6:00', 1)), on: written.groups[0]!.computers[0]!.name, why: 'harbour release' }]; };
const held = (written: Written) => {
  keeps(written);
  const on = written.avoids![0]!.on;
  written.standing = [stands('brook/harbour', 2, 'kept-off', { on })];
  written.waiting = [0, 1].map((ahead) => ({ project: 'brook/harbour', title: 'all tests', since: clock('9:20'), system: 'any', why: 'nobody-takes-work', on: null, ahead, not_rented: null, starts_about: null, reasons: [{ on, why: 'kept-off', program: null, needs_cores: null, free_cores: null, until: clock('6:00', 1), because: 'harbour release' }] }));
};
/** As Engine Room counts them: the done ones hold the failed ones and those without a result, and done, running and waiting are all. */
const inParts = (of: number, done: number, red: number, noResult: number, ...on: (string | null)[]) => ({ of, done, red, did_not_run: noResult, waits: of - done - on.length, running: on.map((its, n) => ({ share: done + n + 1, on: its, cores: 2, since: clock('10:00'), run: `r${n}` })) });
const shared = (parts: Record<string, unknown>) => (written: Written) => { written.groups[0]!.runs[0]!.shares = parts; };
const asksFirst = (change: (written: Written) => void, ...presses: string[]) => (around: Around): Page => { const page = answered(ANSWERS.slow, change)(around); for (const one of presses) page.press(one); return page; };
const refusedFirst = (around: Around): Page => { const page = asksFirst(words())(around); page.machines!.becomes = { became: 'turned-down', code: 'may-not-steer' }; page.press('I am waiting for this'); page.press('For two hours'); return page; };

/** Every state of the page that the new fields bring, for the gallery. */
export const ANEW: Record<string, { who: Who[]; reach: (around: Around) => Page }> = Object.fromEntries(Object.entries<(around: Around) => Page>({
  'computers-well': answered(well),
  'computers-slow': answered(slow),
  'computers-without-questions': (around) => toComputers(open(around, (given) => { given.waits = []; }, { written: today(slow, NOW) })),
  'computers-each-job': (around) => { const page = answered(slow)(around); page.press('one-by-one'); return page; },
  'computers-all-paused': answered(paused),
  'computers-pause-all': (around) => { const page = answered(slow)(around); page.press('Pause all'); return page; },
  'computers-pause-all-under-way': pressed(slow, 'Pause all', 'under-way'),
  'computers-pause-all-unknown': pressed(slow, 'Pause all', 'nobody-knows'),
  'computers-pause-all-lapsed': pressed(slow, 'Pause all', 'lapsed'),
  'computers-pause-all-taken': pressed(slow, 'Pause all', 'taken'),
  'computers-pause-all-refused': pressed(slow, 'Pause all', 'turned-down', 'may-not-steer'),
  'computers-resume-all-under-way': pressed(paused, 'Resume all', 'under-way'),
  'computers-all-paused-by-program': answered(paused, (written) => { Object.assign(written.pause!, { by: 'program', until: null, running: 0 }); for (const one of written.groups) { one.runs = []; one.hidden.jobs = 0; if (one.used_cores !== null) Object.assign(one, { used_cores: 0.8, used_by_jobs: 0 }); for (const machine of one.computers) machine.state = 'free'; } }),
  'computers-broken': answered(broken),
  'computers-broken-otherwise': answered(broken, (written) => { Object.assign(written.state!, { why: 'of-a-new-kind', ends_by: 'project' }); written.unusual = [{ what: 'of-a-new-kind', computer: 'Anvil', since: null, ends: null, who: null, why: null }]; }),
  'computers-broken-paused': answered(paused, (written) => { written.state = { ...broken.state, since: clock('10:19'), waiting_since: written.state!.waiting_since }; written.unusual = [{ ...broken.unusual[0], since: clock('10:19') }]; }),
  'computers-away': answered(away),
  'computers-no-jobs': answered(well, (written) => {
    Object.assign(written.groups[0]!, { ceiling: 0, used_by_jobs: 0, used_cores: 1.4, runs: [] });
    for (const machine of written.groups[0]!.computers) machine.no_cores = { until: clock('18:00') };
    written.groups.push(group(['Attic'], { computers: [{ name: 'Attic', state: 'free', since: null, no_cores: { until: null } }], processors: 4, used_cores: 0.4, used_by_jobs: 0, ceiling: 0 }), group(['Mill', 'Weir'], { computers: [{ name: 'Mill', state: 'works', since: null, no_cores: { until: clock('18:00') } }, { name: 'Weir', state: 'works', since: null }] }));
  }),
  'computers-cores-unknown': answered(well, eachGroup((one) => { one.used_cores = null; one.used_by_jobs = null; })),
  'computers-pause-reaches-none': answered(well, (written) => { written.pause = { on: false, reaches: { computers: 6, hidden: 0 } }; }),
  'computers-pause-reaches-one': answered(well, (written) => { written.pause = { on: false, reaches: { computers: 7, hidden: 1 } }; }),
  'computers-rented-on': answered(rentOn),
  'computers-rented-off': answered(rentOff),
  'computers-money-used-up': answered(moneyUsedUp),
  'computers-much': answered(slow, much),
  'computers-nothing': answered(well, nothing),
  'computers-anew-silent': answered(slow, () => {}, (page) => { page.machines!.since = clock('10:14'); }, clock('10:14')),
  'computers-anew-looks-only': answered(slow, (written) => { written.may_steer = false; delete written.pause; }),
  'computers-engine-before': answered(older),
  'computers-without-state': answered(slow, without('state')),
  'computers-without-standing': answered(slow, without('standing', 'standing_hidden')),
  'computers-without-today': answered(slow, without('today')),
  'computers-without-usual': answered(slow, (written) => { written.today!['usual_by_now'] = null; }),
  'computers-without-pause': answered(slow, without('pause')),
  'computers-without-cores': answered(slow, eachGroup((one) => { delete one.used_cores; })),
  'computers-without-processors': answered(slow, eachGroup((one) => { delete one.processors; })),
  'computers-without-cores-of-jobs': answered(slow, eachGroup((one) => { delete one.used_by_jobs; })),
  'computers-without-ceiling': answered(slow, eachGroup((one) => { delete one.ceiling; })),
  'computers-without-expected': answered(slow, eachRun((one) => { delete one.expected_seconds; })),
  'computers-without-price': answered(slow, (written) => { delete written.rented!['price_hour']; }),
  'computers-mode-more': answered(well, moded('shared')),
  'computers-mode-fewer': answered(well, moded('full')),
  'computers-mode-choice': (around) => { const page = answered(well, moded('shared'))(around); page.press('Give jobs more cores'); return page; },
  'computers-mode-days': (around) => { const page = answered(well, moded('shared'))(around); page.press('Give jobs more cores'); page.press('Until another day…'); return page; },
  'computers-mode-day': (around) => { const page = answered(well, moded('shared'))(around); page.press('Give jobs more cores'); page.press('Until another day…'); page.press('Saturday'); return page; },
  'computers-mode-not-now': (around) => { const page = answered(well, moded('shared'))(around); page.press('Give jobs more cores'); page.press('Not now'); return page; },
  'computers-mode-full': answered(well, moded('full', 'person')),
  'computers-mode-shared': answered(well, moded('shared', 'person', { until: clock('5:30', 1) })),
  'computers-mode-under-way': byMode(well, 'Until tomorrow morning', 'under-way'),
  'computers-mode-refused': byMode(well, 'For an hour', 'turned-down', 'may-not-steer'),
  'computers-without-switched': answered(slow, (written) => { delete written.rented!['switched']; }),
  'computers-first-button': asksFirst(words()),
  'computers-first-choice': asksFirst(words(), 'I am waiting for this'),
  'computers-first-choice-instead': asksFirst(words('brook/letters'), 'I am waiting for this'),
  'computers-first-set': asksFirst(words('brook/harbour')),
  'computers-first-nameless': asksFirst(words('')),
  'computers-first-refused': refusedFirst,
  'computers-kept-off': answered(well, words(null, (written) => { keeps(written); written.avoids_hidden = 1; })),
  'computers-kept-off-group': answered(slow, words(null, held)),
  'computers-shares-no-result': answered(well, shared(inParts(8, 8, 1, 1))),
  'computers-kept-away': answered(well, words(null, (written) => { written.avoids = [{ ...word('brook/harbour', clock('6:00', 1)), on: 'Attic', why: 'harbour release' }]; })),
  'computers-kept-off-jobs': (around) => { const page = answered(slow, words(null, held))(around); page.press('one-by-one'); return page; },
  'computers-shares': answered(well, shared(inParts(8, 3, 0, 0, 'Anvil', 'Anvil'))),
  'computers-shares-failed': answered(well, shared(inParts(8, 3, 1, 0))),
  'computers-shares-elsewhere': answered(well, shared(inParts(8, 4, 1, 0, 'Anvil', 'Heron', 'Mill'))),
  'computers-first-much': answered(slow, (written) => { much(written); words(LONG, (one) => { one.avoids = [{ ...word(LONG, clock('6:00', 1)), on: 'The computer under the stairs', why: 'the yearly comparison of all pictures has to be finished first' }]; one.avoids_hidden = 3; one.groups.find(({ name }) => name === 'The computer under the stairs')!.runs.at(-1)!.shares = inParts(24, 11, 2, 0, 'Its guest', 'Anvil', 'Heron'); })(written); }),
}).map(([name, reach]) => [name, { who: HANNA, reach }]));
