import type { Written } from '../things/engine-room.ts';
import { clock, NOW } from './hanna-asks.ts';

type Group = Written['groups'][number];
type Run = Group['runs'][number];
const ago = (minutes: number) => new Date(Date.parse(NOW) - minutes * 60_000).toISOString();

/** A job that has run for so many minutes, with how long it usually takes. */
export const run = (on: string, project: string, title: string, minutes: number, usual: number | null, state = 'runs'): Run => ({ on, project, title, since: ago(minutes), usual_seconds: usual && usual * 60, state });
/** `cores`: how many are in use, and how many the processor has. Null where Engine Room does not say. */
export const group = (names: readonly string[], state: string, cores: readonly [number, number] | null, more: Partial<Group> = {}): Group => ({
  ...cores ? { used_cores: cores[0], processors: cores[1] } : {},
  name: names[0] ?? null, held: [], limits: [], runs: [], hidden: { jobs: 0, cores: 0, computers: 0 },
  computers: names.map((name) => ({ name, state, since: null })), ...more,
});
export const job = (project: string, title: string, why: string, ahead: number, more: Record<string, unknown> = {}) => ({ project, title, since: null, system: 'any', why, ahead, on: null, not_rented: null, starts_about: null, reasons: [], ...more });

/** Something else keeps the computers from new work. */
export const byProgram = (why: string, until: string | null) => [{ by: 'program', why, until }];
export const byPerson = () => [{ by: 'person', why: null, until: null }];

/** What Engine Room says of Hanna's computers on Wednesday morning. */
export const computers = (): Written => ({
  form: 1, at: NOW, may_steer: true,
  groups: [
    group(['Studio', 'Attic'], 'works', [10.1, 14], { limits: ['short-memory'], hidden: { jobs: 1, cores: 2, computers: 0 }, runs: [run('Attic', 'Returns portal', 'all tests', 12, 14), run('Studio', 'Garden planner', 'pictures for the page', 31, 9, 'drags')] }),
    group(['Cellar'], 'free', [0.3, 4]),
    group(['Porch'], 'silent', [0, 8], { computers: [{ name: 'Porch', state: 'silent', since: clock('9:50') }] }),
  ],
  waiting: [
    job('Carrier rates', 'full build', 'no-free-mac', 0, { since: clock('9:41'), system: 'macos', not_rented: 'needs-a-mac', starts_about: clock('10:50') }),
    job('Till reports', 'all tests', 'no-free-cores', 1, { since: clock('9:58'), not_rented: 'project-says-no' }),
    job('Returns portal', 'pictures for the form', 'one-computer-only', 2, { since: clock('10:08'), on: 'Studio' }),
  ],
  waiting_hidden: 1,
  rented: {
    on: true, works: 2, spent_today: 3.1, limit_day: 8, spent_month: 41.2, limit_month: 60, currency: 'USD', ends_at: clock('16:30'), why_not_more: null,
    runs: [run('Rented 1', 'Carrier rates', 'price tables', 6, 11), run('Rented 2', 'Garden planner', 'all tests', 2, 7)], hidden: { jobs: 0 },
  },
  unusual: [],
});

/** The queue of today, which answers in the same form until the new one stands. It knows single computers and none asleep, and writes null for whatever it does not know. */
export const today = (): Written => {
  const bare = { given_at: null, tree: null, command_sum: null, stays: null };
  const alone = (name: string, state: string, more: Partial<Group> = {}) => {
    const { computers: [one], ...whole } = group([name], state, null, more);
    return { ...whole, computers: [{ ...one!, memory_free_mb: null }], runs: whole.runs.map((job) => ({ ...job, ...bare })) };
  };
  return {
    ...computers(), wrong_tuning: [],
    groups: [
      alone('Studio', 'works', { held: [...byPerson(), ...byProgram('the pictures of the shop are being made', clock('11:15'))], runs: [run('Studio', 'Garden planner', 'pictures for the page', 31, 9, 'drags')] }),
      alone('Attic', 'works', { runs: [run('Attic', 'Returns portal', 'all tests', 12, null)] }), alone('Porch', 'silent'),
    ],
    waiting: [
      { ...job('Till reports', 'all tests', 'nobody-takes-work', 0, { reasons: [{ on: 'Attic', why: null, program: null }, { on: 'Studio', why: 'out', program: null }] }), ...bare },
      { ...job('Carrier rates', 'full build', 'no-free-cores', 1), ...bare, why: null },
    ],
    waiting_hidden: 0, rented: { ...computers().rented!, ends_at: null },
  } as Written;
};
