import type { Seer } from '../../people/offers.ts';
import type { Computers } from '../domain/heard.ts';

/** What the computers say against the page: one doubt that lasts goes before one that is over, and the oldest first. Whoever does not run the page hears of no computer. */
export function doubtFor(who: Seer, computers: Computers) {
  const doubts = [...computers.values()].flatMap(({ on, said }) => said?.doubt ? [{ ...said.doubt, on: who.runsThePage ? on : null }] : []).toSorted((one, other) => one.since.localeCompare(other.since));
  return who.name === null ? null : doubts.find(({ until }) => until === null) ?? doubts.at(-1) ?? null;
}
