import type { Change, Setting, Tried, Unseen } from '../../src/computers/domain/settings.ts';
import { isModeAct, type Act, type ModeAct, type Sent } from '../../src/computers/domain/standing.ts';

type Run = { shares?: Record<string, unknown>; on: string; project: string | null; title: string | null; since: string | null; usual_seconds: number | null; expected_seconds?: number | null; state: string };
export type ModeSaid = { is: 'full' | 'shared'; by: string; since: string | null; until: string | null; cores: { full: number; shared: number } };
export type WordSaid = { project: string | null; by: string; typed_on: string | null; since: string; until: string };
/** What Engine Room writes, as far as this one changes it. It hands on whatever else stands there. */
export type Written = {
  form: number; at: string; may_steer: boolean;
  groups: { name: string | null; held: { by: string; why: string | null; until: string | null; on?: string[] | null }[] | null; only_own_jobs?: boolean | null; limits: string[] | null; computers: { name: string; state: string; since: string | null; no_cores?: { until: string | null } }[]; runs: Run[]; hidden: { jobs: number; cores: number; computers: number }; /** What the next version says as well. */ processors?: number | null; used_cores?: number | null; used_by_jobs?: number | null; ceiling?: number; used_at?: string | null; mode?: ModeSaid | null }[];
  waiting: Record<string, unknown>[]; waiting_hidden: number;
  rented: null | ({ on: boolean; runs: Run[]; hidden: { jobs: number } } & Record<string, unknown>);
  unusual: Record<string, unknown>[];
  standing?: Record<string, unknown>[]; standing_hidden?: number; in_itself?: { nothing_begins: string | null; list_incomplete: string | null }; first?: WordSaid | null; avoids?: (WordSaid & { on: string; why: string })[]; avoids_hidden?: number; state?: Record<string, unknown>; today?: Record<string, unknown>; pause?: Record<string, unknown>;
};
/** One Engine Room and the day it has. */
export type InventedRoom = {
  written: Written;
  /** It says nothing, and does nothing. */
  silent: boolean;
  /** It answers questions, and an act never gets there. */
  deaf: boolean;
  /** It does what it was asked, and its answer is lost: so many times. */
  loses: number;
  /** It takes an act and nothing comes of it. */
  idle: boolean;
  /** It refuses everything with this code, or only what somebody wants to change. */
  refuses: string | null; refusesActs: string | null;
  /** The settings that it has, as it writes them. Null: a version before 0.18.0, which has none. */
  settings: Setting[] | null;
  /** So many more are not for this reader. */
  settingsHidden: number;
  /** The same for each kind. Null: a version before 0.20.0, which does not say it and takes neither an end beside what was seen nor several at once. */
  settingsHiddenOf: Unseen | null;
  /** The list does not come, although it answers everything else. */
  noList: boolean;
  /** By the id of a setting, what becomes of a change of it: a code of a refusal, or an answer that is lost after it was done. */
  refusesSet: Record<string, string>;
  /** What it says would follow of a change. Null: no answer. */
  tried: Partial<Tried> | null;
  /** It writes a form of which nobody has heard here. */
  newer: boolean;
  /** Its clock is so far ahead of the one of the desk. */
  ahead: number;
  /** Each question and each act, in the order in which they came. */
  heard: ('ask' | 'settings' | { set: Change; tries: boolean } | { tryAll: readonly Change[] } | Sent)[];
  /** The next one that comes is held until somebody lets it go. */
  hold(): { reached: Promise<void>; go(): void };
  held: { reached(): void; go: Promise<void> } | null;
};
export function makeRoom(written: Written): InventedRoom {
  const room: InventedRoom = {
    written: structuredClone(written), silent: false, deaf: false, loses: 0, idle: false, refuses: null, refusesActs: null, settings: null, settingsHidden: 0, settingsHiddenOf: { rented: 0, computer: 0, area: 0 }, noList: false, refusesSet: {}, tried: {}, newer: false, ahead: 0, heard: [], held: null,
    hold() { const [reached, gate] = [Promise.withResolvers<void>(), Promise.withResolvers<void>()]; room.held = { reached: reached.resolve, go: gate.promise }; return { reached: reached.promise, go: gate.resolve }; },
  };
  return room;
}

/** What Engine Room does when somebody asks this of it. Says no to a group that it does not have. */
export function happens(written: Written, act: Sent | Act): boolean {
  if (act.do === 'pause-all' || act.do === 'resume-all') return pausesAll(written, act.do === 'pause-all');
  if (act.do === 'first' || act.do === 'first-end') {
    if (written.first === undefined) return false;
    written.first = act.do === 'first' ? { project: act.project, by: 'person', typed_on: null, since: written.at, until: `${act.until.slice(0, 19)}Z` } : null;
    return true;
  }
  if (act.do === 'avoid-end') { written.avoids = (written.avoids ?? []).filter((one) => one.on !== act.computer || one.project !== act.project); return true; }
  if (!('group' in act)) { if (written.rented) written.rented.on = act.do === 'rent-on'; return true; }
  const group = written.groups.find(({ name }) => name === act.group);
  if (!group) return false;
  if (isModeAct(act)) return setsMode(written, group, act);
  /** It lets a group in for everybody, whoever held it. */
  group.held = act.do === 'pause' ? [{ by: 'person', why: null, until: null }, ...(group.held ?? []).filter(({ by }) => by !== 'person')] : [];
  return true;
}

/** A word by hand, or its end, after which the settings say the other mode. */
function setsMode(written: Written, group: Written['groups'][number], act: ModeAct): boolean {
  const was = group.mode;
  if (!was) return false;
  const is = 'until' in act ? act.do : act.do === 'full-end' ? 'shared' : 'full';
  group.mode = { is, by: 'until' in act ? 'person' : 'seen', since: 'until' in act ? written.at : null, until: 'until' in act ? `${act.until.slice(0, 19)}Z` : null, cores: was.cores };
  if (group.ceiling !== undefined) group.ceiling = was.cores[is];
  return true;
}

/** `whole` marks what this pause alone holds, so that "go on" ends it and no other. The page passes over it. */
type Holds = { by: string; why: string | null; until: string | null; whole?: true };
/** A pause of everything. An Engine Room that says nothing of a pause knows no such command. */
function pausesAll(written: Written, on: boolean): boolean {
  const { pause } = written;
  if (!pause) return false;
  /** One more pause without an hour leaves the end of the one that runs. */
  if ((pause['on'] === true) === on) return true;
  const reaches = pause['reaches'];
  const running = written.groups.reduce((all, { runs, hidden }) => all + runs.length + hidden.jobs, 0);
  written.pause = on ? { on, by: 'person', since: written.at, until: null, running, reaches } : { on, reaches };
  for (const group of written.groups) {
    const others = (group.held as Holds[] | null ?? []).filter(({ whole }) => !whole);
    group.held = on ? [...others, { by: 'person', why: null, until: null, whole: true } as Holds] : others;
  }
  if (written.state) written.state = on ? { ...written.state, is: 'paused', why: 'paused', since: written.at, likely_done_at: null, ends_by: 'person' } : { ...written.state, is: 'well', why: null, since: null, likely_done_at: null, ends_by: null };
  return true;
}
