import { MINUTE } from '../../shared/domain/moment.ts';
import type { Group, Standing } from './standing.ts';

type Sample = { at: number; used: number; byJobs: number | null };
/** What the last answers said of the cores of each group, and which of its computers answered then. */
export type Looks = ReadonlyMap<string, { answering: readonly (string | null)[]; samples: readonly Sample[] }>;

const AWAY: readonly (string | null)[] = ['silent', 'asleep'];
const middleOf = (all: readonly number[]) => { const sorted = all.toSorted((one, other) => one - other); return (sorted[Math.floor((sorted.length - 1) / 2)]! + sorted[Math.ceil((sorted.length - 1) / 2)]!) / 2; };

/** One measurement covers a few seconds and jumps, so each number is the middle of those of the last minute. `at` counts by the time that runs whatever the clock on the wall was set to. Whatever is not known now, or was measured with a computer that has gone, is forgotten. A group without a name cannot be told from another one, so it stays as it came. */
export function steadied(looks: Looks, standing: Standing, at: number): { looks: Looks; standing: Standing } {
  const next = new Map<string, { answering: readonly (string | null)[]; samples: readonly Sample[] }>();
  const groups = standing.groups.map((one): Group => {
    /** Where no job runs, jobs use nothing now, whatever the last minute says. */
    const isIdle = one.runs.length === 0 && one.unseen.jobs === 0;
    const group = isIdle && one.usage?.byJobs != null ? { ...one, usage: { ...one.usage, byJobs: 0 } } : one;
    const { name, usage, machines } = group;
    if (name === null || usage === null || usage.used === null) return group;
    const answering = machines.filter(({ state }) => !AWAY.includes(state)).map((one) => one.name);
    const before = looks.get(name);
    const kept = before && before.answering.every((one) => answering.includes(one)) ? before.samples.filter((one) => at - one.at < MINUTE) : [];
    const samples = [...usage.byJobs === null || isIdle ? kept.map((one) => ({ ...one, byJobs: null })) : kept, { at, used: usage.used, byJobs: isIdle ? null : usage.byJobs }];
    next.set(name, { answering, samples });
    const byJobs = samples.flatMap((one) => one.byJobs ?? []);
    return { ...group, usage: { ...usage, used: middleOf(samples.map((one) => one.used)), byJobs: usage.byJobs === null || isIdle ? usage.byJobs : middleOf(byJobs) } };
  });
  return { looks: next, standing: { ...standing, groups } };
}
