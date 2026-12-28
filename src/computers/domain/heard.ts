import type { Says } from '../../people/offers.ts';
import { later, MINUTE } from '../../shared/domain/moment.ts';

/** What a computer says of itself each time that it comes for its letters: which keys its own checker counts, what it thinks of the page, and whether the coordinator works there now. */
export type Round = { counts: readonly { key: string; why: string | null }[]; doubt: { why: string; since: string; until: string | null } | null; working: boolean | null };
/** `seen`: when it last came, or since when somebody has waited for it. `said` is null until it has come once. */
export type Heard = { on: string; seen: string; said: Round | null; /** Since when the coordinator works there without a break, as far as it says. */ works: string | null };
export type Computers = ReadonlyMap<string, Heard>;

/** A computer comes every few seconds, so one that has not come for this long is asleep or out of reach. */
const SILENT_MS = MINUTE;
export const awaited = (computers: readonly string[], now: string): Computers => new Map(computers.map((on) => [on, { on, seen: now, said: null, works: null }]));
export const heardFrom = (computers: Computers, on: string, said: Round, now: string): Computers => new Map(computers).set(on, { on, seen: now, said, works: said.working === true ? computers.get(on)?.works ?? now : null });
/** Since when it says nothing, or null while it comes. */
export function silentSince(computers: Computers, on: string, now: string): string | null {
  const one = computers.get(on);
  return one && later(one.seen, SILENT_MS) > now ? null : one?.seen ?? now;
}
/** What every computer says of each of these keys. */
export const saysOf = (computers: Computers, keys: readonly string[]): Says[] => [...computers.values()].flatMap(({ on, said }) => keys.map((key) => {
  const known = said?.counts.find((one) => one.key === key);
  return { key, on, spoken: said !== null, why: known ? known.why : 'unknown-key' };
}));
/** Whether this key counts there now, as far as that computer has said. */
export const countsOn = (computers: Computers, on: string, key: string): boolean => computers.get(on)?.said?.counts.some((one) => one.key === key && one.why === null) === true;
/** Since when the coordinator works on what the person wrote, as the computer says where they do. Null also while that computer is silent, for then nobody knows. */
export const worksSince = (computers: Computers, on: string, now: string): string | null => silentSince(computers, on, now) === null ? computers.get(on)?.works ?? null : null;
/** The computers of which nobody has heard since the start. */
export const unheardOf = (computers: Computers) => [...computers.values()].filter(({ said }) => said === null).map(({ on }) => on);
