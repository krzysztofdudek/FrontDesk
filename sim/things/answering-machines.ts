import { present } from '../../src/computers/domain/present.ts';
import { aboutOf, PROGRAM_HOLDS, type Act } from '../../src/computers/domain/standing.ts';
import { readStatus } from '../../src/computers/forms/status.ts';
import { happens, type Written } from './engine-room.ts';

type Asked = { do?: string; group?: string; until?: string; day?: string; computer?: string; project?: string };
/** What the desk says of the computers, as the page hears it, and what becomes of whatever the page asks for. */
export function makeMachines(written: Written, now: () => string, zone: string) {
  const machines = {
    written, zone, said: 'standing', code: null as string | null,
    /** The hour of the last answer, when it was not a moment ago. Then Engine Room is silent. */
    since: null as string | null,
    orders: [] as { do: string; group: string | null; computer?: string; project?: string; until?: string; day?: string; became: string; code: string | null }[],
    /** What becomes of the next thing that somebody asks for. Without a word for it, it happens. */
    becomes: null as { became: string; code?: string } | null,
    /** Everything that the page asked for. */
    asked: [] as Asked[],
    /** What the page asks for, and what it hears then. Null when nothing is there. */
    take(what: Asked) {
      machines.asked.push(what);
      if (what.do === 'seen') return null;
      if (what.do) {
        const group = what.group ?? null;
        const about = aboutOf({ ...what, ...group === null ? {} : { group } } as Act);
        machines.orders = machines.orders.filter(({ group: its, ...one }) => aboutOf({ ...one, ...its === null ? {} : { group: its } } as unknown as Act) !== about);
        const holds = what.do === 'resume' && machines.written.groups.some(({ name, held }) => name === group && held?.some(({ by }) => by === 'program'));
        const becomes = machines.becomes ?? (holds ? { became: 'turned-down', code: PROGRAM_HOLDS } : null);
        if (becomes) machines.orders.push({ do: what.do, group, ...what.computer !== undefined && { computer: what.computer }, ...what.project !== undefined && { project: what.project }, ...what.until !== undefined && { until: what.until }, ...what.day !== undefined && { day: what.day }, code: null, ...becomes });
        else happens(machines.written, what as Act);
      }
      const told = readStatus(JSON.stringify({ ...machines.written, at: `${(machines.since ?? now()).slice(0, 19)}Z` }));
      if (told?.kind !== 'standing') throw new Error('the invented Engine Room writes what nobody can read');
      /** A desk of an earlier version says none. */
      const where: { zone?: string } = { zone: machines.zone };
      return { at: now(), ...where, said: machines.said, code: machines.code, standing: machines.said === 'standing' ? present(told.standing) : null, silent: machines.since !== null, orders: machines.orders };
    },
  };
  return machines;
}
export type Machines = ReturnType<typeof makeMachines>;
