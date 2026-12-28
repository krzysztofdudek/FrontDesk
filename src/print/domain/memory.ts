import { later } from '../../shared/domain/moment.ts';
import type { Compared } from './doubt.ts';
import { differs, missingIn, right, shown, unseen, wider, without, type IsNewer, type Known, type Range, type Unsure } from './known.ts';

/** An hour, and how long the computer had been running then. Two of them tell what the clock showed between them. */
export type Hour = { at: string; passed: number };
/** What happened, each as one line of the journal. `clock` is a look that brought nothing. `page` stands for all the lines about a page before it. */
export type Line =
  | { kind: 'first-start'; at: string; high: string }
  | ({ kind: 'clock' } & Hour)
  | { kind: 'version'; at: string; version: string; network: string; print: string }
  | ({ kind: 'right'; page: string; print: string } & Hour)
  | ({ kind: 'unsure'; page: string } & Unsure & Hour)
  | ({ kind: 'differs'; page: string; print: string; silent: boolean; held?: boolean } & Hour)
  | ({ kind: 'page'; at: string; page: string } & Known);

type Version = Extract<Line, { kind: 'version' }>;
/** `began` has the hours since the first start, which count for a page that was never right. */
export type Memory = { began: Range | null; last: Hour | null; versions: readonly Version[]; pages: ReadonlyMap<string, Known> };

export const NOTHING: Memory = { began: null, last: null, versions: [], pages: new Map() };
/** The one now and the one before. */
const KNOWN = 2;
/** With them goes what was last seen good on a page, for a desk may be behind by more than one. */
function stillKnown({ versions, pages }: Memory) {
  const good = [...pages.values()].map(({ shown }) => shown.at(-1));
  return versions.filter(({ print }, at) => at >= versions.length - KNOWN || good.includes(print));
}

const ofPage = ({ pages, began }: Memory, page: string, at = '') => pages.get(page) ?? unseen(began ?? { low: at, high: at });
const withPage = (memory: Memory, page: string, now: Known): Memory => ({ ...memory, pages: new Map([...memory.pages, [page, now]]) });
const onEach = (memory: Memory, change: (one: Known) => Known): Memory => ({ ...memory, pages: new Map([...memory.pages].map(([page, one]) => [page, change(one)])) });
const cleared = (memory: Memory, print: string) => onEach(memory, (one) => without(one, print));

/** Somebody may have set the clock at any moment between the two. So it can have gone on from the first for all that time, or have come to the second for as long. After the computer was started anew at least the time since then has passed. */
function hoursBetween(last: Hour, now: Hour): Range {
  const passed = now.passed < last.passed ? now.passed : now.passed - last.passed;
  return wider({ low: last.at, high: later(last.at, passed) }, { low: later(now.at, -passed), high: now.at });
}
function clockShows(memory: Memory, { at, passed }: Hour): Memory {
  const now = { ...memory, last: { at, passed } };
  if (memory.last === null) return now;
  const hours = hoursBetween(memory.last, now.last);
  return onEach({ ...now, began: memory.began && wider(memory.began, hours) }, (one) => shown(one, hours, at));
}

function told(before: Memory, line: Line): Memory {
  const memory = 'passed' in line ? clockShows(before, line) : before;
  switch (line.kind) {
    case 'first-start': return { ...memory, began: { low: line.at, high: line.high } };
    case 'clock': return memory;
    case 'version': return cleared({ ...memory, versions: [...memory.versions.filter((one) => !isSame(one, line)), line] }, line.print);
    case 'right': return withPage(memory, line.page, right(ofPage(memory, line.page, line.at), line.at, line.print, isNewerIn(memory)));
    case 'unsure': return withPage(memory, line.page, { ...ofPage(memory, line.page, line.at), unsure: { print: line.print, whole: line.whole } });
    case 'differs': return withPage(memory, line.page, differs(ofPage(memory, line.page, line.at), line));
    case 'page': { const { kind: _, at: __, page, ...one } = line; return withPage(memory, page, one); }
  }
}

export function after(before: Memory, line: Line): Memory {
  const memory = told(before, line);
  return { ...memory, versions: stillKnown(memory) };
}

const isSame = (one: { version: string; network: string }, other: { version: string; network: string }) => one.version === other.version && one.network === other.network;
export const versionIn = (memory: Memory, version: string, network: string) => memory.versions.find((one) => isSame(one, { version, network })) ?? null;
const isNewerIn = ({ versions }: Memory): IsNewer => { const all = versions.map(({ print }) => print); return (print, than) => all.indexOf(print) > all.indexOf(than); };
export const isKnown = (memory: Memory, print: string) => memory.versions.some((one) => one.print === print);
/** The print that this page showed when it was right last, or null. */
export const lastGood = (memory: Memory, page: string): string | null => ofPage(memory, page).shown.at(-1) ?? null;
export const unsureOf = (memory: Memory, page: string): Unsure | null => ofPage(memory, page).unsure;

/** What `doubts.json` says and the journal does not. It is made from the journal, so the journal was taken away, or could not be written. */
export const takenOver = (memory: Memory, compared: readonly Compared[], at: string): readonly Line[] => compared.flatMap(({ page, checked, differed }): Line[] => {
  const known = memory.pages.get(page);
  const one = known ?? (checked === null ? ofPage(memory, page, at) : shown({ ...unseen({ low: checked, high: checked }), checked }, { low: at, high: at }, at));
  const lost = missingIn(one, differed.filter(({ print }) => !isKnown(memory, print)));
  return known && !lost.length ? [] : [{ kind: 'page', at, page, ...one, differed: [...one.differed, ...lost] }];
});

/** What stands in `doubts.json`: the pages of the settings, and any other that something is known of. There `silent` makes an entry count for less, so it takes both. */
export const comparedIn = (memory: Memory, pages: readonly string[]): readonly Compared[] => [...new Set([...pages, ...memory.pages.keys()])].map((page) => {
  const { checked, differed } = ofPage(memory, page);
  return { page, checked, differed: differed.map(({ print, since, until, silent, held }) => ({ print, since, until, ...silent && held === true && { silent } })) };
});

/** The fewest lines that say the same. */
export const linesFor = (memory: Memory, at: string): readonly Line[] => [
  ...(memory.began === null ? [] : [{ kind: 'first-start', at: memory.began.low, high: memory.began.high } as const]),
  /** The pages first: what was last good on one of them keeps an older version known. */
  ...[...memory.pages].map(([page, one]) => ({ kind: 'page', at, page, ...one }) as const),
  ...memory.versions,
  ...(memory.last === null ? [] : [{ kind: 'clock', ...memory.last } as const]),
];
