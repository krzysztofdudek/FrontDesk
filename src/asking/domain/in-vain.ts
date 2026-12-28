import { isWhole, KINDS, type Asked, type ReplyTo } from '../../questions/offers.ts';
import { earliest, latest, MINUTE } from '../../shared/domain/moment.ts';
import { askedAs, askedSince, type Line, type Worded } from './asked.ts';
import type { Own } from './judged.ts';

/** A question that nobody has decided, as the desk lists it. */
export type Open = ReplyTo<'list'>['questions'][number];
/** An answer can be taken back, and then its question waits again. */
export const LOOKS_AGAIN = 10 * MINUTE;
/** From when to when the pages were other ones while a question was open. `leaves`: the addresses of those that were changed, which a phone may still have. */
export type Vain = { since: string; until: string; leaves: readonly string[] };
/** A question that this computer asked, as it was worded last: since when these words are asked here, since when under this number, and from which thread. */
export type Out = { item: string; print: string; at: string; reads: string; thread: { id: string; title: string } | null };

/** Every question that went out from here to this desk. */
export function allOut(lines: readonly Line[], worded: readonly Worded[], desk: string): readonly Out[] {
  const all = new Map<string, Out>();
  for (const line of lines) {
    if (line.kind !== 'asked' || line.desk !== desk) continue;
    const { item, print, at, thread } = line;
    all.set(item, { item, print, at: askedSince(lines, worded, { desk, item }, print) ?? at, reads: at, thread });
  }
  return [...all.values()];
}
/** Whether a question out of the list of the desk reads as this computer asked it last, or null when it did not ask it. The list does not name the kind, and there are few. */
export function isAsAsked(lines: readonly Line[], { item, asks, for: whom, project, since, shown }: Pick<Asked, 'asks' | 'for' | 'project' | 'since' | 'shown'> & { item: number }, { desk, area }: Pick<Own, 'desk' | 'area'>): boolean | null {
  const its = { desk: String(desk), item: String(item) };
  const print = askedAs(lines, its);
  return print === null ? null : area !== null && KINDS.some((kind) => isWhole({ ...its, area, project, kind, print, since, asks, for: whom, shown }));
}
/**
 * Why no answer can count any more to a question that was asked at this moment and still waits, or null when one can. It says so only once an answer would count again to a question that is asked now:
 * before that nobody would gain by asking anew.
 */
export function inVain(asked: string, { pages, doubt, now }: Pick<Own, 'pages' | 'doubt' | 'now'>): Vain | null {
  if (pages.some((page) => doubt(page, { moments: [now], asked: null, isBetween: true }) !== null)) return null;
  const all = pages.flatMap((page) => { const one = doubt(page, { moments: [now], asked, isBetween: true }); return one?.since && one.until ? [{ ...one, since: one.since, until: one.until }] : []; });
  /** On an address that was right all the time an answer counts. */
  return all.length === 0 || all.length < pages.length ? null : { since: all.map(({ since }) => since).reduce(earliest), until: all.map(({ until }) => until).reduce(latest), leaves: all.flatMap(({ leaves }) => leaves ?? []) };
}
