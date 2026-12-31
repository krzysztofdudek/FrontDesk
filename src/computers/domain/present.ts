import { isOut, type Group, type Held, type Machine, type Standing } from './standing.ts';

/** A computer that sleeps answers no more than one that is off. */
const NO_ANSWER: readonly (string | null)[] = ['silent', 'asleep'];
const isGone = ({ held }: Group, { name, state }: Machine) => held !== null && isOut(held, name) && NO_ANSWER.includes(state);

/** What a person took out and what does not answer is not there, for they know it and want to hear nothing of it. It is back with its first answer. A group goes with the last of its computers that can be seen. */
export function present(standing: Standing): Standing {
  /** While everything is paused each group is held by a person, so nobody can tell which of them they took out by itself. */
  if (standing.pause?.on === true || standing.whole?.paused) return standing;
  const names = new Set(standing.groups.flatMap((group) => group.machines.filter((one) => isGone(group, one)).map(({ name }) => name)));
  const isNamed = (name: string | null) => name !== null && names.has(name);
  /** A word about one of a group goes with that one. */
  const rest = (held: Held): Held[] => { const on = held.on?.filter((name) => !isNamed(name)) ?? null; return on?.length === 0 && held.on?.length !== 0 ? [] : [{ ...held, on }]; };
  return {
    ...standing,
    groups: standing.groups.flatMap((group) => {
      const machines = group.machines.filter((one) => !isGone(group, one));
      if (machines.length === group.machines.length) return [group];
      return machines.length === 0 ? [] : [{ ...group, held: group.held?.flatMap(rest) ?? null, machines, runs: group.runs.filter(({ on }) => !isNamed(on)) }];
    }),
    /** A job that can run only there can run nowhere now. */
    waiting: standing.waiting.map((one) => ({ ...one, ...isNamed(one.on) ? { why: 'nobody-takes-work', on: null } : {}, reasons: one.reasons.filter(({ on }) => !isNamed(on)) })),
    still: standing.still?.map((one) => isNamed(one.on) ? { ...one, on: null } : one) ?? null,
    unusual: standing.unusual.filter(({ computer }) => !isNamed(computer)),
  };
}
