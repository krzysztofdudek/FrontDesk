import { anObject, isOf, isText, listOf, orNull, type Fits } from '../../shared/domain/fits.ts';
import { together, type Held, type Job, type Machine, type Mode, type Reason, type Pause, type Rented, type Standing, type Still, type Avoid, type Shares, type Word, type Today, type Told, type Unusual, type Usage, type Waiting, type Whole } from '../domain/standing.ts';

export const FORM = 1;

type Said = Readonly<Record<string, unknown>>;
const isCount: Fits = (one) => Number.isSafeInteger(one) && (one as number) >= 0;
/** Engine Room writes whole seconds, 2031-03-10T09:00:00Z. */
const isMoment: Fits = (one) => typeof one === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(one) && !Number.isNaN(Date.parse(one));
/** Without any of these nobody can say what was left out of the answer, so none of it counts. */
const isWhole = isOf({
  at: isMoment, waiting: listOf(anObject), waiting_hidden: isCount, unusual: listOf(anObject), rented: orNull(isOf({ runs: listOf(anObject), hidden: isOf({ jobs: isCount }) })),
  groups: listOf(isOf({ held: orNull(listOf(anObject)), limits: orNull(listOf(isText)), computers: listOf(anObject), runs: listOf(anObject), hidden: isOf({ jobs: isCount, computers: isCount }) })),
});

/** A longer text is no name and no title. */
const LONGEST = 300;
const text = (one: unknown) => (typeof one === 'string' && one.trim() !== '' && one.length <= LONGEST ? one : null);
const number = (one: unknown) => (typeof one === 'number' && Number.isFinite(one) && one >= 0 ? one : null);
const moment = (one: unknown) => (isMoment(one) ? new Date(one as string).toISOString() : null);
const all = <T>(read: (one: Said) => T) => (list: unknown): T[] => (Array.isArray(list) ? list.filter(anObject).map((one) => read(one as Said)) : []);

const count = (one: unknown) => (isCount(one) ? one as number : null);
const untilOf = (one: unknown) => (anObject(one) ? { until: moment((one as Said)['until']) } : null);
const machines = all((one): Machine => { const noCores = untilOf(one['no_cores']); return { name: text(one['name']), state: text(one['state']), since: moment(one['since']), ...noCores && { noCores } }; });
function shares(one: unknown): Shares | null {
  if (!anObject(one)) return null;
  const said = one as Said;
  const [of, done, red, waits] = [count(said['of']), count(said['done']), count(said['red']), count(said['waits'])];
  return of === null || of === 0 || done === null || red === null || waits === null || !Array.isArray(said['running']) ? null : { of, done, red, didNotRun: count(said['did_not_run']) ?? 0, waits, running: said['running'].filter(anObject).map((its) => text((its as Said)['on'])) };
}
const inParts = (one: Said) => { const its = shares(one['shares']); return its ? { shares: its } : {}; };
const jobs = all((one): Job => ({ ...inParts(one), project: text(one['project']), title: text(one['title']), on: text(one['on']), since: moment(one['since']), usual: number(one['usual_seconds']), ...'expected_seconds' in one && { expected: number(one['expected_seconds']) }, state: text(one['state']) }));
const reasons = all((one): Reason => ({ on: text(one['on']), why: text(one['why']), program: text(one['program']), needs: number(one['needs_cores']), free: number(one['free_cores']), ...'until' in one && { until: moment(one['until']) }, ...'because' in one && { because: text(one['because']) } }));
const held = all((one): Held => ({ by: text(one['by']), why: text(one['why']), until: moment(one['until']), on: Array.isArray(one['on']) ? one['on'].flatMap((name) => text(name) ?? []) : null }));
const waiting = all((one): Waiting => ({ ...inParts(one), project: text(one['project']), title: text(one['title']), since: moment(one['since']), system: text(one['system']), why: text(one['why']), on: text(one['on']), ahead: number(one['ahead']), notRented: text(one['not_rented']), neverRented: text(one['never_rented']), startsAbout: moment(one['starts_about']), reasons: reasons(one['reasons']), ...one['set_aside'] === true && { aside: true } }));
const mends = all((one) => ({ id: text(one['id']) ?? '', why: text(one['why']), atLeast: number(one['at_least']) }));
const unusual = all((one): Unusual => ({ what: text(one['what']), computer: text(one['computer']), since: moment(one['since']), ends: text(one['ends']), why: text(one['why']) }));
/** Each of these came later, and an Engine Room that does not say it yet says none of it. */
const usage = (one: Said): Usage | null => (one['used_cores'] === undefined ? null : { cores: number(one['processors']) || null, used: number(one['used_cores']), byJobs: number(one['used_by_jobs']), ceiling: number(one['ceiling']) });
/** A word by hand always has its end. */
function mode(one: unknown): Mode | null {
  if (!anObject(one)) return null;
  const said = one as Said;
  const cores = anObject(said['cores']) ? said['cores'] as Said : {};
  const [is, by, until, full, shared] = [said['is'], text(said['by']), moment(said['until']), number(cores['full']), number(cores['shared'])];
  if ((is !== 'full' && is !== 'shared') || by === null || (by !== 'seen' && until === null) || full === null || shared === null) return null;
  return { is, by, since: moment(said['since']), until, cores: { full, shared } };
}
const stands = all((one): Still => ({ project: text(one['project']), count: count(one['count']) ?? 0, why: text(one['why']), since: moment(one['since']), ends: text(one['ends_by']), on: text(one['on']), needs: number(one['needs_cores']), free: number(one['free_cores']), ceiling: number(one['ceiling']) }));
const whole = (one: unknown): Whole | null => { const said = one as Said; const is = anObject(one) ? text(said['is']) : null; if (is === null) return null; const paused = untilOf(said['paused']); return { is, why: text(said['why']), since: moment(said['since']), doneAbout: moment(said['likely_done_at']), ends: text(said['ends_by']), waitingSince: moment(said['waiting_since']), ...paused && { paused } }; };
const projects = all((one) => ({ project: text(one['project']), jobs: count(one['jobs']) ?? 0 }));
const today = (one: unknown): Today | null => { const said = one as Said; const jobs = anObject(one) ? count(said['jobs']) : null; return jobs === null ? null : { since: moment(said['since']), jobs, byProject: projects(said['by_project']), unseen: count(said['hidden']) ?? 0, usual: number(said['usual_by_now']) }; };
function pause(one: unknown): Pause | null {
  if (!anObject(one) || typeof (one as Said)['on'] !== 'boolean') return null;
  const said = one as Said;
  const reaches = anObject(said['reaches']) ? said['reaches'] as Said : {};
  return { on: said['on'] === true, by: text(said['by']), since: moment(said['since']), until: moment(said['until']), running: count(said['running']), stops: count(reaches['hidden']) ?? 0 };
}
const groups = all((one) => {
  const { jobs: unseenJobs, computers } = one['hidden'] as { jobs: number; computers: number };
  const those = machines(one['computers']);
  return { name: text(one['name']), held: one['held'] === null ? null : together(held(one['held']), those, computers), limits: (one['limits'] ?? []) as string[], ownJobs: one['only_own_jobs'] === true, machines: those, runs: jobs(one['runs']), unseen: { jobs: unseenJobs, machines: computers }, usage: usage(one), ...'mode' in one && { mode: mode(one['mode']) } };
});
const switched = (one: unknown) => { const said = one as Said; return anObject(one) && typeof said['on'] === 'boolean' ? { on: said['on'], by: text(said['by']), since: moment(said['since']) } : null; };
const rented = (one: Said): Rented => ({
  on: typeof one['on'] === 'boolean' ? one['on'] : null, works: number(one['works']), today: number(one['spent_today']), ofDay: number(one['limit_day']), month: number(one['spent_month']), ofMonth: number(one['limit_month']),
  currency: text(one['currency']), endsAt: moment(one['ends_at']), renewsAt: moment(one['renews_at']), wanted: count(one['wanted']), mends: Array.isArray(one['mends']) ? mends(one['mends']) : null, whyNotMore: text(one['why_not_more']), runs: jobs(one['runs']), unseen: { jobs: (one['hidden'] as { jobs: number }).jobs },
  there: count(one['computers']), priceHour: number(one['price_hour']), switched: switched(one['switched']),
});
/** A word always has its end. */
function word(one: unknown): Word | null {
  if (!anObject(one)) return null;
  const said = one as Said;
  const until = moment(said['until']);
  return until === null ? null : { project: text(said['project']), since: moment(said['since']), until };
}
const avoids = (list: unknown): Avoid[] => all((one) => ({ word: word(one), on: text(one['on']), why: text(one['why']) }))(list).flatMap(({ word: its, on, why }) => (its && on !== null ? [{ ...its, on, why }] : []));
/** One that says something else in its place than a word or null is one that does not say it. */
function wordsByHand(one: Said) {
  const first = one['first'] === null ? null : word(one['first']);
  return {
    ...(one['first'] === null || first !== null) && { first },
    ...Array.isArray(one['avoids']) && { avoids: avoids(one['avoids']), avoidsHidden: count(one['avoids_hidden']) ?? 0 },
  };
}
/** Said only while it is so, and with neither hour it says nothing. */
function inItself(one: unknown) {
  if (!anObject(one)) return {};
  const said = one as Said;
  const [nothingBegins, listIncomplete] = [moment(said['nothing_begins']), moment(said['list_incomplete'])];
  return nothingBegins === null && listIncomplete === null ? {} : { inItself: { nothingBegins, listIncomplete } };
}
const standing = (one: Said): Standing => ({
  at: moment(one['at']) as string, maySteer: one['may_steer'] === true, groups: groups(one['groups']), waiting: waiting(one['waiting']), unseenWaiting: one['waiting_hidden'] as number,
  rented: one['rented'] === null ? null : rented(one['rented'] as Said), unusual: unusual(one['unusual']),
  whole: whole(one['state']), still: Array.isArray(one['standing']) ? stands(one['standing']).filter((still) => still.count > 0) : null, unseenStill: count(one['standing_hidden']) ?? one['waiting_hidden'] as number, today: today(one['today']), pause: pause(one['pause']), ...wordsByHand(one), ...inItself(one['in_itself']),
});

/** What Engine Room wrote, or null for something that is no answer of it. Fields that this version does not know stay behind here. */
export function readStatus(written: string): Told | null {
  let said: unknown;
  try { said = JSON.parse(written); } catch { return null; }
  if (!anObject(said)) return null;
  const { form, refused } = said as Said;
  if (form !== FORM) return Number.isSafeInteger(form) && (form as number) > FORM ? { kind: 'newer' } : null;
  if (refused !== undefined) { const code = text(refused); return code === null ? null : { kind: 'refused', code }; }
  return isWhole(said) ? { kind: 'standing', standing: standing(said as Said) } : null;
}
