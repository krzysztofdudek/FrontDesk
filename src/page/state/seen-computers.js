import { own } from '../../shared/both/own.js';
import { aboutOf } from './computers.js';
import { deskHour, isAlive } from './step.js';

const MINUTE = 60_000;
const ENDED = 'connection-ended';
const [SILENT, ASLEEP, WORKS, FREE] = ['silent', 'asleep', 'works', 'free'];
const minutesTo = (since, at) => since === null ? null : Math.max(0, Math.floor((Date.parse(at) - Date.parse(since)) / MINUTE));
const sum = (all, of) => all.reduce((so, one) => so + of(one), 0);
/** What this page can say of a job. Any other word stands there as it came. */
const JOB_STATES = ['starts', 'runs', 'drags'];
/** One that has not been heard for a minute says nothing of now, unless the desk is silent too and the page says so. */
const isOld = (state) => isAlive(state) && state.at - state.computers.heard > MINUTE;
/** What stands there is no answer of now, so nothing can be asked that rests on it. */
const rests = (state) => state.computers.silent === true || isOld(state);
const hasName = ({ project, title }) => project !== null || title !== null;

/** Jobs with the minutes that they had run at the hour of the answer. One without any name is only counted. */
function jobsSeen(all, at, unseen) {
  const runs = all.filter(hasName).map(({ project, title, on, since, usual, state }) => ({ project, title, on, starts: state === 'starts', minutes: minutesTo(since, at), usual: usual === null ? null : Math.max(1, Math.round(usual / 60)), late: state === 'drags', odd: state === null || JOB_STATES.includes(state) ? null : state }));
  return { runs, unseen: unseen + all.length - runs.length };
}

/** How several computers stand that share one processor: as those of them that do something. The others are named apart, but not a free one: beside one that works that would sound like room for more. */
function standsOf(machines, unseen) {
  if (machines.length === 0) return { is: unseen > 0 ? 'unseen' : 'unsaid', since: null, apart: [] };
  const states = machines.map(({ state }) => state);
  const is = states.every((one) => one === states[0]) ? states[0] : [WORKS, FREE, SILENT, ASLEEP].find((one) => states.includes(one)) ?? states[0];
  const mine = machines.filter(({ state }) => state === is);
  const hours = mine.map(({ since }) => since);
  return { is: is ?? 'unsaid', since: hours.includes(null) ? null : hours.toSorted().at(-1), apart: machines.filter(({ state }) => state !== is && state !== FREE).map(({ name, state }) => ({ name, is: state })) };
}
/** What became of the last thing that somebody asked for here. What this page has just sent is on its way, whatever the desk said before. */
function orderSeen({ steering, computers: { orders } }, group) {
  const mine = own(steering, aboutOf(group));
  const said = orders.find((one) => one.group === group);
  return mine ? { is: 'under-way', code: null, do: mine } : said ? { is: said.became, code: said.code, do: said.do } : null;
}

/** The command would read such a name as an option. */
const isOption = (name) => name.startsWith('-');
const isPerson = ({ by }) => by === 'person';
const isWhole = ({ on }) => (on ?? null) === null;
/** What holds only some that share a processor, one line for each. Those that may not be named are one of another area. */
const partsOf = (held) => held.filter((one) => !isWhole(one)).flatMap((one) => (one.on.length ? one.on : [null]).map((name) => ({ name, paused: isPerson(one), why: one.why, until: one.until })));
/** Nothing where either number was not said, for a state that was saved before may not have them. */
function coresSeen({ processors, usedCores }) {
  if (!Number.isFinite(usedCores) || !(processors > 0)) return null;
  return { used: Math.min(processors, Math.round(usedCores)), all: processors, part: Math.min(100, Math.round(usedCores / processors * 100)) };
}
function cardSeen(state, { name, held, limits, ownJobs, processors, usedCores, machines, runs, unseen }) {
  const { computers: { standing } } = state;
  /** Nobody said whether something holds it, so no button can say what it would do. */
  const isUnsaid = held === null && name !== null;
  const [stands, paused, order] = [standsOf(machines, unseen.machines), held?.some((one) => isPerson(one) && isWhole(one)) === true, name === null ? null : orderSeen(state, name)];
  const isAway = [SILENT, ASLEEP].includes(stands.is);
  const all = machines.length + unseen.machines;
  const parts = partsOf(held ?? []);
  /** Each of them is held by a word of its own, so new work starts on none. */
  const isFull = parts.length > 0 && unseen.machines === 0 && machines.every((one) => parts.some(({ name: of }) => of !== null && of === one.name));
  return {
    names: machines.length ? machines.map((one) => one.name) : [name], ...stands, paused, holds: (held ?? []).filter((one) => !isPerson(one) && isWhole(one)), parts, isFull, isUnsaid, limits, ownJobs: ownJobs === true, cores: isAway ? null : coresSeen({ processors, usedCores }), shares: machines.length, others: unseen.machines,
    /** Without an exact yes nobody may steer. */
    act: standing.maySteer === true && name !== null && !isUnsaid && !isOption(name) && !isAway ? { do: paused ? 'resume' : 'pause', group: name, of: all, off: rests(state) || order?.is === 'under-way' } : null,
    order: order && { ...order, group: name, off: rests(state) || standing.maySteer !== true }, ...jobsSeen(runs, standing.at, unseen.jobs),
  };
}

/** What can pass by itself stands first, each in the order in which it came. */
const PASSES = ['out', SILENT, 'docker', 'old-version', 'on-battery', 'hot', 'short-disk', 'group-waits', 'short-memory', 'others-can', 'cores', 'gpu-busy', 'just-back', 'only-own-jobs', 'went-silent', 'busy-beside', 'no-tools', 'one-at-a-time', 'enough-of-others', 'enough-copies', 'only-landings', 'needs-quiet', 'kept-for-another', 'looks-for-program', 'looks-for-card', 'code-on-its-way', 'not-heard-yet', 'with-its-pair'];
const CAUSES_MOST = 3;
function causesOf({ why, reasons, system }) {
  if (why !== 'nobody-takes-work') return null;
  const all = [...reasons.filter((one) => PASSES.includes(one.why)), ...reasons.filter((one) => !PASSES.includes(one.why))];
  return all.length ? { first: all.slice(0, CAUSES_MOST).map((one) => ({ ...one, system })), more: Math.max(0, all.length - CAUSES_MOST) } : null;
}
/** Where the least is missing, of those that lack only free cores. */
function roomSeen({ why, reasons }) {
  if (!['no-free-cores', 'one-computer-only'].includes(why)) return null;
  const [least] = reasons.filter(({ why: code, needs, free }) => ['cores', 'busy-beside'].includes(code) && Number.isFinite(needs) && Number.isFinite(free) && free < needs).toSorted((one, other) => one.needs - one.free - (other.needs - other.free));
  return least ? { on: least.on, needs: least.needs, free: least.free } : null;
}
function rentSeen(state, now) {
  const { computers: { standing: { rented, at, maySteer } } } = state;
  if (rented === null) return null;
  const { on, works, today, ofDay, month, ofMonth, currency, endsAt, whyNotMore, runs, unseen } = rented;
  const [isOn, order] = [on === true, orderSeen(state, null)];
  const isMonth = whyNotMore === 'money-of-the-month';
  return {
    on, works, spent: [today, month].includes(null) ? null : { today, ofDay, month, ofMonth, currency }, isMonth: isOn && isMonth, noMore: isOn && !isMonth ? whyNotMore : null, lasts: isOn && endsAt !== null && Date.parse(endsAt) > now ? endsAt : null,
    control: maySteer === true && typeof on === 'boolean' ? { to: isOn ? 'off' : 'on', off: rests(state) || order?.is === 'under-way' } : null, order: order && { ...order, group: null, off: rests(state) || maySteer !== true }, ...jobsSeen(runs, at, unseen.jobs),
  };
}

/** Its card says already that it is silent. That it needs a person stands on no card. */
const isOnItsCard = ({ what, computer, ends }, groups) => what === 'computer-silent' && computer !== null && ends !== 'needs-a-person' && groups.some(({ machines }) => machines.some(({ name, state }) => name === computer && state === SILENT));
const isSeen = ({ name, machines }) => name !== null || machines.length > 0;
/** What stands instead of the computers when nobody can say how they stand. */
function insteadOf(state) {
  const { computers } = state;
  if (computers === null || (isOld(state) && computers.standing === null)) return { is: 'asking' };
  if (computers.said === 'refused') return { is: computers.code === ENDED ? 'ended' : 'refused', code: computers.code };
  if (['newer', 'strange'].includes(computers.said)) return { is: computers.said };
  return computers.standing === null ? { is: 'never' } : null;
}
export function computersSeen(state) {
  const instead = insteadOf(state);
  if (instead) return { instead };
  const { computers: { standing, silent, orders } } = state;
  const { at, groups, waiting, unseenWaiting, unusual } = standing;
  const [now, cards, named] = [deskHour(state), groups.filter(isSeen).map((one) => cardSeen(state, one)), waiting.filter(hasName)];
  const rent = rentSeen(state, now);
  return {
    instead: null, at, silent: silent === true, old: silent !== true && isOld(state), unusual: unusual.filter((one) => !isOnItsCard(one, groups)), cards, unseen: sum(groups.filter((one) => !isSeen(one)), (one) => one.unseen.machines), rent,
    /** Something was asked for, and what it was about stands here no more. */
    lost: orders.filter(({ group }) => group === null ? rent === null : !groups.some(({ name }) => name === group)).map((one) => ({ is: one.became, code: one.code, do: one.do, group: one.group, off: true })),
    waiting: named.map((one) => ({ ...one, causes: causesOf(one), room: roomSeen(one), startsAbout: one.startsAbout !== null && Date.parse(one.startsAbout) > now ? one.startsAbout : null })), unseenWaiting: unseenWaiting + waiting.length - named.length,
  };
}
/** What stands under Computers in the room behind More, or null when there are none. */
export function briefOf(state) {
  if (state.given.computers !== true) return null;
  const instead = insteadOf(state);
  if (instead) return instead;
  const { groups } = state.computers.standing;
  return { is: 'names', names: groups.flatMap(({ machines }) => machines.flatMap(({ name }) => name ?? [])), unseen: sum(groups, ({ unseen }) => unseen.machines) };
}
