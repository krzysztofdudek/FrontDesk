import type { Drawn, Page } from '../page.ts';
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
const { well, slow, paused, broken, away, rentOn, rentOff, moneyUsedUp, older } = ANSWERS;
const without = (...names: (keyof Written)[]) => (written: Written) => { for (const name of names) delete written[name]; };
const eachGroup = (change: (group: Group) => void) => (written: Written) => written.groups.forEach(change);
const eachRun = (change: (run: Group['runs'][number]) => void) => (written: Written) => [...written.groups, ...written.rented ? [written.rented] : []].flatMap(({ runs }) => runs).forEach(change);
const group = (names: string[], more: Partial<Group>): Group => ({ name: names[0]!, held: [], limits: [], only_own_jobs: false, computers: names.map((name) => ({ name, state: 'works', since: null, load_percent: null })), runs: [], hidden: { jobs: 0, cores: 0, computers: 0 }, processors: 10, used_cores: 4, used_by_jobs: 3, ceiling: 8, used_at: clock('10:41'), ...more });
const stands = (project: string | null, count: number, why: string, more: Record<string, unknown> = {}) => ({ project, count, why, since: clock('9:20'), ends_by: 'by-itself', on: null, needs_cores: null, free_cores: null, ceiling: null, ...more });

const LONG = 'fernway/the-catalogue-of-every-garden-plant-with-pictures';
function much(written: Written) {
  const run = (on: string, project: string, title: string, minutes: number, expected: number | null) => ({ on, project, title, since: new Date(Date.parse(NOW) - minutes * 60_000).toISOString(), usual_seconds: 360, expected_seconds: expected, state: 'runs' });
  written.groups.push(
    group(['The computer under the stairs', 'Its guest'], { processors: 32, used_cores: 31.7, used_by_jobs: 30.2, ceiling: 30, runs: [...[13, 9, 9, 4].map((minutes) => run('Its guest', 'brook/tidebook', 'Tides page', minutes, 420)), run('The computer under the stairs', LONG, 'comparison of all pictures with those of the last three years', 2, 2400)] }),
    group(['Attic'], { processors: 4, used_cores: 0.2, used_by_jobs: 0, computers: [{ name: 'Attic', state: 'free', since: null, load_percent: 1 }] }),
  );
  written.standing = [
    stands(LONG, 38, 'ceiling', { on: 'The computer under the stairs', needs_cores: 12, free_cores: 1, ceiling: 30 }), stands('brook/tidebook', 14, 'cores', { needs_cores: 4 }), stands('osprey/tidebook', 9, 'rent-not-named', { ends_by: 'project' }), stands('brook/harbour', 7, 'kept-off', { on: 'Attic' }),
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

/** Every state of the page that the new fields bring, for the gallery. */
export const ANEW: Record<string, { who: Who[]; reach: (around: Around) => Page; sketch?: (drawn: Drawn) => Drawn }> = {
  ...Object.fromEntries(Object.entries<(around: Around) => Page>({
    'computers-well': answered(well),
    'computers-slow': answered(slow),
    'computers-without-questions': (around) => toComputers(open(around, (given) => { given.waits = []; }, { written: today(slow, NOW) })),
    'computers-each-job': (around) => { const page = answered(slow)(around); page.press('one-by-one'); return page; },
    'computers-all-paused': answered(paused),
    'computers-all-paused-by-program': answered(paused, (written) => { Object.assign(written.pause!, { by: 'program', until: null, running: 0 }); for (const one of written.groups) { one.runs = []; one.hidden.jobs = 0; if (one.used_cores !== null) Object.assign(one, { used_cores: 0.8, used_by_jobs: 0 }); for (const machine of one.computers) machine.state = 'free'; } }),
    'computers-broken': answered(broken),
    'computers-broken-otherwise': answered(broken, (written) => { Object.assign(written.state!, { why: 'of-a-new-kind', ends_by: 'project' }); written.unusual = []; }),
    'computers-broken-paused': answered(paused, (written) => { written.state = { ...broken.state, since: clock('10:19') }; written.unusual = [{ ...broken.unusual[0], since: clock('10:19') }]; }),
    'computers-away': answered(away),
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
    'computers-without-switched': answered(slow, (written) => { delete written.rented!['switched']; }),
  }).map(([name, reach]) => [name, { who: HANNA, reach }])),
  /** No field for this exists yet, and no word of it stands in the program. */
  'sketch computer-mode': { who: HANNA, reach: answered(slow), sketch: withModes },
};

const el = (tag: string, look: string, children: (Drawn | string)[]): Drawn => ({ tag, look, children });
/** Under the cores of each computer that is there, how much of it jobs may have now, and the way to the other mode. */
function withModes(drawn: Drawn): Drawn {
  let n = 0;
  const walk = (one: Drawn | string): Drawn | string => {
    if (typeof one === 'string') return one;
    const children = one.children.map(walk);
    if (!one.look.split(' ').includes('machine')) return { ...one, children };
    const [says, turns] = n++ % 2 === 0 ? ['Full until Saturday', 'Share it'] : ['Shared', 'Make it full'];
    const after = children.findLastIndex((child) => typeof child !== 'string' && /\b(parts|top)\b/.test(child.look)) + 1;
    return { ...one, children: children.toSpliced(after, 0, el('div', 'top mode', [el('div', '', [el('p', 'small', [says!])]), el('button', 'btn sm', [turns!])])) };
  };
  return walk(drawn) as Drawn;
}
