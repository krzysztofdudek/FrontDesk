import type { CallOf } from '../../questions/offers.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import { isTyped, projectOf, type Said, isFromMaya } from './turn.ts';

/** A thread as the program that runs the agents keeps it. `isStarted`: another thread, a board or a computer started it, or it is a side talk. */
export type Facts = {
  id: string; title: string; projectId: string; project: string | null; since: string; group: { id: string; name: string } | null;
  isStarted: boolean; isSettled: boolean; snoozedUntil: string | null; isArchived: boolean; isDeleted: boolean; isProjectGone: boolean;
  /** The computer and the thread that it went to, for one that was moved away. */
  moved: { on: string; thread: string } | null;
  /** Since when a turn goes on in it, or null. */
  working: string | null;
  asks: boolean;
};
/** A message that was written into a thread, with the turn that it came into. */
export type Message = Said & { run: string | null; id: string; at: string };
export type Row = CallOf<'threads'>['rows'][number];

/** So many rows go to the desk. */
export const ROWS_MOST = 300;

export const isOpen = (one: Facts, now: string) => !(one.isSettled || (one.snoozedUntil !== null && one.snoozedUntil > now) || one.isArchived || one.isDeleted || one.isProjectGone || one.moved !== null);
/**
 * How a thread stands for words, beside what the list says of it: `newer` with the thread that took its place, which is the newest of its
 * title and project that nobody else started, `archived`, or `open` for one that a message goes into.
 */
export function standingFor(all: readonly Facts[], id: string, lasting: string | null, now: string): { is: 'open' | 'archived' } | { is: 'newer'; thread: Facts } {
  const asked = all.find((one) => one.id === id);
  if (!asked || isOpen(asked, now)) return { is: 'open' };
  const newer = projectOf(asked.title, lasting) === null ? [] : all.filter((one) => !one.isStarted && one.title === asked.title && one.projectId === asked.projectId && one.since > asked.since && !(one.isArchived || one.isDeleted || one.isProjectGone || one.moved !== null));
  const [thread] = newer.toSorted((one, other) => other.since.localeCompare(one.since));
  return thread ? { is: 'newer', thread } : { is: asked.isArchived ? 'archived' : 'open' };
}
/** Who stands in the list: nobody else started it, and it is open. */
export const listable = (all: readonly Facts[], now: string) => all.filter((one) => !one.isStarted && isOpen(one, now) && one.id.length <= 200);

/** When the person last talked there: by what they typed or spoke there, and by the hour of their words from the page. */
export function talkedAt(messages: readonly Message[], fromPage: string | null): string | null {
  return messages.reduce<string | null>((last, one) => (isTyped(one) || isFromMaya(one)) && (last === null || one.at > last) ? one.at : last, fromPage);
}

const cut = (text: string) => text.length <= 200 ? text : `${text.slice(0, 199)}\u2026`.toWellFormed();
const later = (one: string | null, other: string | null) => (other ?? '').localeCompare(one ?? '');
/**
 * The rows of the list in their order: the groups by the latest talk of any member and those without a group last, in a group the leads
 * first, then the latest talked with, then by name. Of more than fit, the leads and those talked with last stay.
 */
export function rowsOf(listed: readonly Facts[], talked: ReadonlyMap<string, string | null>, lasting: string | null): Row[] {
  const all = listed.map((one): Row => ({
    id: one.id, title: cut(one.title.trim() === '' ? one.id : one.title), group: one.group && { id: cut(one.group.id), name: cut(one.group.name.trim() === '' ? one.group.id : one.group.name) },
    project: one.project === null || one.project.trim() === '' ? null : cut(one.project), lead: projectOf(one.title, lasting) !== null, child: false, closed: false,
    working: one.working, asks: one.asks, talked: talked.get(one.id) ?? null,
  }));
  const before = (one: Row, other: Row) => Number(other.lead) - Number(one.lead) || later(one.talked, other.talked) || one.title.localeCompare(other.title) || one.id.localeCompare(other.id);
  const some = all.toSorted(before).slice(0, ROWS_MOST);
  const latest = new Map<string, string>();
  for (const { group, talked: at } of some) if (group && at !== null && at > (latest.get(group.id) ?? '')) latest.set(group.id, at);
  const sorted = some.toSorted((one, other) => Number(one.group === null) - Number(other.group === null)
    || later(latest.get(one.group?.id ?? '') ?? null, latest.get(other.group?.id ?? '') ?? null) || (one.group?.id ?? '').localeCompare(other.group?.id ?? '') || before(one, other));
  /** Of one title the newest stands first: it is the one that takes the words to the coordinator. */
  const since = new Map(listed.map((one) => [one.id, one.since]));
  const newest = new Map<string, Row[]>();
  for (const one of sorted) newest.set(one.title, [...newest.get(one.title) ?? [], one]);
  for (const same of newest.values()) same.sort((one, other) => (since.get(other.id) ?? '').localeCompare(since.get(one.id) ?? ''));
  return sorted.map((one) => newest.get(one.title)!.shift()!);
}
export const sumOfRows = (rows: readonly Row[]) => sumOf(JSON.stringify(rows));
