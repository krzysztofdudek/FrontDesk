import { between, MINUTE } from '../../shared/domain/moment.ts';
/** What Engine Room said of the computers at one moment, and no more of it than the page draws. A word that this version does not know stays the word that came; null is what was not said. */
export type Machine = { name: string | null; state: string | null; since: string | null; /** Its settings give jobs no cores there until then, or without a set end. */ noCores?: { until: string | null } };
/** A job that was cut into parts. `running` names the computer of each part that runs, and null where it may not be named. */
export type Shares = { of: number; done: number; red: number; /** So many of the done ones ended without a result. */ didNotRun: number; waits: number; running: readonly (string | null)[] };
export type Job = { shares?: Shares; project: string | null; title: string | null; on: string | null; since: string | null; usual: number | null; /** How long this very run will probably take: null when nobody can tell, and missing where Engine Room does not say it yet. */ expected?: number | null; state: string | null };
/** `needs`, `free`: how many cores the job needs there and how many are free, where only they are missing. */
export type Reason = { on: string | null; why: string | null; program: string | null; needs: number | null; free: number | null; /** With `kept-off`: until when, and why. */ until?: string | null; because?: string | null };
/** `since` is when the job was handed in, and not when what it waits for began. */
export type Waiting = { shares?: Shares; project: string | null; title: string | null; since: string | null; system: string | null; why: string | null; on: string | null; ahead: number | null; notRented: string | null; /** Why it goes to no rented computer where `notRented` has no code for it. */ neverRented: string | null; startsAbout: string | null; reasons: readonly Reason[] };
/** `on`: only these of a group, none where they may not be named, and null for all of it. */
export type Held = { by: string | null; why: string | null; until: string | null; on: readonly string[] | null };
/** How many cores there are and what uses them. `used` is null when nobody knows it, and then no part of it is known either. */
export type Usage = { cores: number | null; used: number | null; byJobs: number | null; /** So many of them jobs may have there at most. */ ceiling: number | null };
/** How many cores jobs may have on the processor, in each of two modes. `by`: `seen` when nobody has said a word, else who has, until `until`. */
export type Mode = { is: 'full' | 'shared'; by: string; /** Since when somebody's word holds, and null where nobody has said one. */ since: string | null; until: string | null; cores: { full: number; shared: number } };
/** Computers that share one processor, and stand still together. What may not be seen comes as a count. Without a word about what holds them `held` is null. */
export type Group = { name: string | null; held: readonly Held[] | null; limits: readonly string[]; /** Its disk is getting full, so it takes no work from other computers. */ ownJobs: boolean; machines: readonly Machine[]; runs: readonly Job[]; unseen: { jobs: number; machines: number }; /** Null where Engine Room does not say it yet. */ usage: Usage | null; /** Missing or null where nobody knows it. */ mode?: Mode | null };
/** By whom and since when renting was switched as it is now. */
export type Switched = { on: boolean; by: string | null; since: string | null };
/** `renewsAt`: when the renting service begins to count its month anew. */
export type Rented = { on: boolean | null; works: number | null; today: number | null; ofDay: number | null; month: number | null; ofMonth: number | null; currency: string | null; endsAt: string | null; renewsAt: string | null; /** So many at once are wanted. Null where Engine Room does not say it, and then no number can be set. */ wanted: number | null; whyNotMore: string | null; runs: readonly Job[]; unseen: { jobs: number }; /** How many rented computers are there, busy or not. Null where Engine Room does not say it. */ there: number | null; priceHour: number | null; switched: Switched | null };
export type Unusual = { what: string | null; computer: string | null; since: string | null; ends: string | null; why: string | null };
/** What a person has said of a project for a while. `project` is null for one that may not be named here. */
export type Word = { project: string | null; since: string | null; until: string };
/** A project that keeps off the computer `on`, and why. */
export type Avoid = Word & { on: string; why: string | null };
/** Jobs that wait for the same reason. `on` is null when it is no single computer. */
export type Still = { project: string | null; count: number; why: string | null; since: string | null; ends: string | null; on: string | null; needs: number | null; free: number | null; ceiling: number | null };
/** How all of it stands, in one word, and why. */
export type Whole = { is: string; why: string | null; since: string | null; doneAbout: string | null; ends: string | null; /** Since when the oldest of all that waits has waited, hidden ones too. */ waitingSince: string | null; /** All work is paused until then, whatever else holds. */ paused?: { until: string | null } };
export type Today = { since: string | null; jobs: number; byProject: readonly { project: string | null; jobs: number }[]; unseen: number; usual: number | null };
/** The pause of everything. `stops`: how many computers it stops that may not be named here. */
export type Pause = { on: boolean; by: string | null; since: string | null; until: string | null; running: number | null; stops: number };
/** The last four are null where Engine Room does not say them yet. */
export type Standing = { at: string; maySteer: boolean; groups: readonly Group[]; waiting: readonly Waiting[]; unseenWaiting: number; rented: Rented | null; unusual: readonly Unusual[]; whole: Whole | null; still: readonly Still[] | null; unseenStill: number; today: Today | null; pause: Pause | null; /** The project whose jobs go first. Null while none does, missing where Engine Room knows of no such thing. */ first?: Word | null; avoids?: readonly Avoid[]; /** So many more keep off, of which nothing may be said here. */ avoidsHidden?: number };

/** What Engine Room answers to a question or an act: how the computers stand, a refusal by its code, or a form that this version cannot read. */
export type Told = { kind: 'standing'; standing: Standing } | { kind: 'refused'; code: string } | { kind: 'newer' };

/** The word that the card showed as this was asked. Another one that holds now is neither ended nor replaced unseen. */
export type Saw = { is: string; since: string | null; until: string | null };
export type ModeAct = { do: 'full' | 'shared'; group: string; /** When it ends, a moment less than a day ahead. */ until: string; /** The English name of the day at whose beginning it ends, where a day and no hour was chosen. */ day?: string; /** The zone of the computer on which it is typed, set as it goes out. */ zone?: string; saw: Saw } | { do: 'full-end' | 'shared-end'; group: string; saw: Saw };
export type FirstAct = ({ do: 'first'; until: string; zone?: string; day?: undefined } | { do: 'first-end' }) & { project: string; saw: Word | null };
export type AvoidEnd = { do: 'avoid-end'; computer: string; project: string; saw: { since: string | null; until: string } };
export type Act = FirstAct | AvoidEnd | { do: 'pause' | 'resume'; group: string } | ModeAct | { do: 'pause-all' } | /** `since`: the pause that the person saw, and no other one is ended. */ { do: 'resume-all'; since: string | null } | { do: 'rent-on' | 'rent-off' } | SetAct;
/** What a person sets of renting: the number, the money, or both. Money is in whole cents. `saw` is what the card showed of each. */
export type SetAct = { do: 'rent-set'; size?: number; money?: { day: number; month: number }; saw: { size: number | null; day: number | null; month: number | null } };
/** One command of Engine Room for a part of it. `rent limit` takes both sums. */
export type RentStep = { do: 'rent-size'; size: number } | { do: 'rent-limit'; day: number; month: number };
/** What a program of Engine Room is asked to do. */
export type Sent = Exclude<Act, SetAct> | RentStep;
const cents = (money: number | null | undefined): number | null => (money == null ? null : Math.round(money * 100));
/** Each part that is to be set, with what the card showed, what is wanted and what holds now. */
function partsOf({ rented }: Standing, { size, money, saw }: SetAct) {
  const [day, month] = [cents(rented?.ofDay), cents(rented?.ofMonth)];
  return [
    ...money ? [{ saw: saw.day, want: money.day, holds: day, of: 'money' as const }, { saw: saw.month, want: money.month, holds: month, of: 'money' as const }] : [],
    ...size === undefined ? [] : [{ saw: saw.size, want: size, holds: rented?.wanted ?? null, of: 'size' as const }],
  ];
}
/** The commands that are still owed, the money first. Null when a part holds neither what the card showed nor what is wanted, for then somebody else changed it. */
export function stepsOf(standing: Standing, act: SetAct): RentStep[] | null {
  const parts = partsOf(standing, act);
  if (parts.some(({ saw, want, holds }) => holds !== saw && holds !== want)) return null;
  const owes = (of: string) => parts.some((one) => one.of === of && one.holds !== one.want);
  return [...owes('money') ? [{ do: 'rent-limit' as const, ...act.money! }] : [], ...owes('size') ? [{ do: 'rent-size' as const, size: act.size! }] : []];
}
/** The money went through and the number is still to go. */
export const isHalf = (standing: Standing, act: SetAct) => act.money !== undefined && act.size !== undefined && partsOf(standing, act).every(({ of, want, holds }) => (of === 'money') === (holds === want));
/** Two acts about the same thing: the later one takes the place of the earlier. */
export const isModeAct = (act: Act): act is ModeAct => 'group' in act && act.do !== 'pause' && act.do !== 'resume';
const isFirstAct = (act: Act): act is FirstAct => act.do === 'first' || act.do === 'first-end';
/** These carry what the page showed, and no other word is ended or replaced. */
export const isWordAct = (act: Act): act is ModeAct | FirstAct | AvoidEnd => isModeAct(act) || isFirstAct(act) || act.do === 'avoid-end';
/** About one group or one project, and so nothing that is done during a pause of everything. */
export const isAboutOne = (act: Act) => 'group' in act || 'project' in act;
export const aboutOf = (act: Act) => (isFirstAct(act) ? 'first' : act.do === 'avoid-end' ? `avoid ${act.computer} ${act.project}` : 'group' in act ? `${isModeAct(act) ? 'mode' : 'group'} ${act.group}` : act.do === 'pause-all' || act.do === 'resume-all' ? 'everything' : act.do === 'rent-set' ? 'limits' : 'renting');

const PERSON = 'person';
const NOBODY_SAID = 'seen';
const NO_ANSWER: readonly (string | null)[] = ['silent', 'asleep'];
/** Several people may take out one computer each. Then the whole group stands still, though no single pause holds it. Where a computer may not be named nobody can tell, and each word stays about the ones it names. */
export function together(held: readonly Held[], machines: readonly Machine[], unseen: number): Held[] {
  const isAll = (names: readonly string[]) => unseen === 0 && machines.length > 0 && machines.every(({ name }) => name !== null && names.includes(name));
  const each = held.map((one) => one.on !== null && isAll(one.on) ? { ...one, on: null } : one);
  const isApart = ({ by, on }: Held) => by === PERSON && on !== null;
  return isAll(each.filter(isApart).flatMap(({ on }) => on ?? [])) ? [{ by: PERSON, why: null, until: null, on: null }, ...each.filter((one) => !isApart(one))] : each;
}
export const isPaused = (held: readonly Held[]) => held.some(({ by, on }) => by === PERSON && on === null);
/** Whether a person took this one of a group out, alone or with all of it. */
export const isOut = (held: readonly Held[], name: string | null) => held.some(({ by, on }) => by === PERSON && (on === null || (name !== null && on.includes(name))));
const named = ({ groups }: Standing, name: string) => groups.filter((one) => one.name === name);
/** Engine Room is told an hour and a minute, so the end that it says may lack the seconds of the one that was asked for. */
function isEnd(said: string | null, asked: string): boolean {
  const cut = said === null ? -1 : between(said, asked);
  return cut >= 0 && cut < MINUTE;
}
const avoidOf = ({ avoids }: Standing, { computer, project }: { computer: string; project: string }) => avoids?.find((one) => one.on === computer && one.project === project);
export function isSameWord(standing: Standing, act: ModeAct | FirstAct | AvoidEnd): boolean {
  if (isFirstAct(act)) { const { first } = standing; return first === null ? act.saw === null : first !== undefined && act.saw !== null && first.project === act.saw.project && first.since === act.saw.since && first.until === act.saw.until; }
  if (act.do === 'avoid-end') { const one = avoidOf(standing, act); return one !== undefined && one.since === act.saw.since && one.until === act.saw.until; }
  const { group, saw } = act;
  const mine = named(standing, group);
  return mine.length > 0 && mine.every(({ mode }) => mode != null && mode.is === saw.is && mode.since === saw.since && mode.until === saw.until);
}
/** Whether this answer shows that the act has happened. Renting that nobody speaks of is off. */
export function isShown(standing: Standing, act: Act): boolean {
  if (act.do === 'pause-all' || act.do === 'resume-all') return standing.pause?.on === (act.do === 'pause-all');
  if (act.do === 'first') return standing.first?.project === act.project && isEnd(standing.first.until, act.until);
  if (act.do === 'first-end') return standing.first !== undefined && standing.first?.project !== act.project;
  if (act.do === 'avoid-end') return standing.avoids !== undefined && avoidOf(standing, act) === undefined;
  if (act.do === 'rent-set') return partsOf(standing, act).every(({ want, holds }) => holds === want);
  if (!('group' in act)) return (standing.rented === null ? false : standing.rented.on) === (act.do === 'rent-on');
  const mine = named(standing, act.group);
  if (isModeAct(act)) return mine.length > 0 && mine.every(({ mode }) => mode != null && ('until' in act ? mode.is === act.do && mode.by !== NOBODY_SAID && isEnd(mode.until, act.until) : mode.by === NOBODY_SAID));
  return mine.length > 0 && mine.every(({ held }) => held !== null && (act.do === 'pause' ? isPaused(held) : !held.some(({ by }) => by === PERSON)));
}
/** A name that begins like this would be read as an option of the command, and not as a name. */
export const isOption = (name: string): boolean => name.startsWith('-');
/** Engine Room lets a group in for everybody, so a "Resume" would end what a program holds too, and spoil what that protects. */
export const PROGRAM_HOLDS = 'program-holds';
/** A mode that changes nothing is not offered, nor one of computers that do not answer, nor the end of a word that nobody has said. */
function isModeOffered({ mode, machines }: Group, act: ModeAct): boolean {
  if (mode == null || mode.cores.full <= mode.cores.shared || (machines.length > 0 && machines.every(({ state }) => NO_ANSWER.includes(state)))) return false;
  return 'until' in act || (mode.by !== NOBODY_SAID && act.do === `${mode.is}-end`);
}
/** Why a person cannot ask for this now, by the last thing that Engine Room said, or null when they can. */
export function whyNotNow(standing: Standing, act: Act): 'may-not-steer' | 'unknown-group' | 'not-offered' | typeof PROGRAM_HOLDS | null {
  if (standing.maySteer !== true) return 'may-not-steer';
  if (act.do === 'pause-all' || act.do === 'resume-all') return standing.pause === null ? 'not-offered' : null;
  if (isFirstAct(act) || act.do === 'avoid-end') {
    if (standing.pause?.on === true || isOption(act.project) || (act.do === 'avoid-end' && isOption(act.computer))) return 'not-offered';
    if (act.do === 'first') return standing.first === undefined ? 'not-offered' : null;
    return (act.do === 'first-end' ? standing.first?.project === act.project : avoidOf(standing, act) !== undefined) ? null : 'not-offered';
  }
  if (act.do === 'rent-set') return standing.rented === null || (act.size !== undefined && standing.rented.wanted === null) ? 'not-offered' : null;
  if (!('group' in act)) return typeof standing.rented?.on === 'boolean' ? null : 'not-offered';
  const mine = named(standing, act.group);
  if (mine.length === 0) return 'unknown-group';
  /** While everything is paused one pause cannot be told from another. */
  if (standing.pause?.on === true || isOption(act.group)) return 'not-offered';
  if (isModeAct(act)) return mine.every((one) => isModeOffered(one, act)) ? null : 'not-offered';
  if (mine.some(({ held }) => held === null)) return 'not-offered';
  return act.do === 'resume' && mine.some(({ held }) => held?.some(({ by }) => by !== PERSON)) ? PROGRAM_HOLDS : null;
}
