import { own } from '../../shared/both/own.js';
import { aboutOf, centsOf, changeOf, daysOf, FIELDS, firstTimesOf, MONEY_BOUNDS, NUMBER_BOUNDS, rowOfFirst, timesOf } from './computers.js';
import { deskHour, draftOf, isAlive } from './step.js';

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

/** A project is called without what stands before its last "/", unless two of them would then be called the same. */
function shortNames({ groups, waiting, rented, still, today, first, avoids }) {
  const all = new Set([...first ? [first] : [], ...avoids ?? [], ...groups.flatMap(({ runs }) => runs), ...waiting, ...rented?.runs ?? [], ...still ?? [], ...today?.byProject ?? []].flatMap(({ project }) => project ?? []));
  const shortOf = (name) => name.slice(name.lastIndexOf('/') + 1).trim() || name;
  const times = Map.groupBy(all, shortOf);
  return (name) => name === null || times.get(shortOf(name))?.length !== 1 ? name : shortOf(name);
}
function withShortNames(standing) {
  const short = shortNames(standing);
  /** What is sent back to Engine Room is the name as it gave it. */
  const named = (list) => list.map((one) => ({ ...one, project: short(one.project), full: one.project }));
  const { groups, waiting, rented, still, today, first, avoids } = standing;
  return { ...standing, groups: groups.map((one) => ({ ...one, runs: named(one.runs) })), waiting: named(waiting), rented: rented && { ...rented, runs: named(rented.runs) }, still: still ? named(still) : null, today: today ? { ...today, byProject: named(today.byProject) } : null, ...first && { first: named([first])[0] }, ...avoids && { avoids: named(avoids) } };
}

/** How long a run has taken, and how long it probably takes as long as it is not over that. What is said of this very run counts before what is usual. */
function timeOf({ since, usual, expected }, at) {
  const minutes = minutesTo(since, at);
  const probably = expected === undefined ? usual : expected;
  return { minutes, of: probably === null || minutes === null || minutes * 60 > probably ? null : Math.max(1, Math.round(probably / 60)) };
}
/** Jobs that would read the same are one line, with how long the oldest of them has run. */
/** A job in parts says of itself how far it is, so it is a line of its own. */
function together(runs, isOneOfMany) {
  const alike = Map.groupBy(runs, ({ project, title, on, starts, odd, parts }, n) => JSON.stringify([project, title, isOneOfMany ? on : null, starts, odd, parts ? n : null]));
  return [...alike.values()].map((all) => ({ ...all.reduce((oldest, one) => (one.minutes ?? -1) > (oldest.minutes ?? -1) ? one : oldest), late: all.some(({ late }) => late), n: all.length }));
}
/** How far a job in parts is, and on which other computers than its card parts of it run. */
function partsOfJob(shares, here) {
  if (!shares) return null;
  const { of, done, red, didNotRun, waits, running } = shares;
  return { of, done, red, didNotRun, waits, running: running.length, elsewhere: [...new Set(running.filter((on) => on !== null && !here.includes(on)))] };
}
/** Jobs with the minutes that they had run at the hour of the answer. One without any name is only counted. */
function jobsSeen(all, at, unseen, isOneOfMany = false, here = []) {
  const runs = all.filter(hasName).map(({ project, title, on, since, usual, expected, state, shares }) => ({ parts: partsOfJob(shares, [...here, on]), project, title, on, starts: state === 'starts', ...timeOf({ since, usual, expected }, at), late: state === 'drags', odd: state === null || JOB_STATES.includes(state) ? null : state }));
  return { runs: together(runs, isOneOfMany), unseen: unseen + all.length - runs.length };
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
function orderSeen({ steering, computers: { orders } }, about) {
  const mine = own(steering, about);
  const said = orders.find((one) => aboutOf(one.do, one.group, one) === about);
  return mine ? { is: 'under-way', code: null, do: mine } : said ? { is: said.became, code: said.code, do: said.do } : null;
}

/** The command would read such a name as an option. */
const isOption = (name) => name.startsWith('-');
const isPerson = ({ by }) => by === 'person';
const isWhole = ({ on }) => (on ?? null) === null;
/** What holds only some that share a processor, one line for each. Those that may not be named are one of another area. */
const partsOf = (held) => held.filter((one) => !isWhole(one)).flatMap((one) => (one.on.length ? one.on : [null]).map((name) => ({ name, paused: isPerson(one), why: one.why, until: one.until })));
/** In whole cores, and so that the parts are never more or fewer than the whole. Without how many there are nobody knows how many are free. */
function coresSeen(usage, isNoneForJobs, hasJobs) {
  if (!usage) return null;
  const { cores, used, byJobs, ceiling } = usage;
  if (used === null) return { of: cores, used: null, jobs: null, other: null, free: null, most: null };
  const [of, all] = [cores === null ? null : Math.round(cores), Math.min(Math.round(used), cores === null ? Infinity : Math.round(cores))];
  /** Jobs have no cores here by the settings, so no part of the bar is theirs and "at most 0" would read as a fault. */
  if (isNoneForJobs) return { of, most: null, used: all, jobs: null, other: null, free: of === null ? null : of - all };
  const jobs = byJobs === null ? null : Math.min(all, Math.round(byJobs));
  /** Without it nobody would know why jobs wait while cores are free. */
  const most = Number.isFinite(ceiling) && of !== null && ceiling < of && !(hasJobs && Math.round(ceiling) === 0) ? Math.round(ceiling) : null;
  return { of, most, used: all, jobs, other: jobs === null ? null : all - jobs, free: of === null ? null : of - all };
}
function cardSeen(state, standing, now, { name, held: heldBy, limits, ownJobs, machines, runs, unseen, usage = null, mode = null }) {
  const isAllPaused = standing.pause?.on === true;
  /** A pause of everything holds each of them, stands above them all and ends there. */
  const held = isAllPaused ? heldBy?.filter((one) => !isPerson(one)) ?? null : heldBy;
  /** Nobody said whether something holds it, so no button can say what it would do. */
  const isUnsaid = held === null && name !== null;
  const [stands, paused, order] = [standsOf(machines, unseen.machines), held?.some((one) => isPerson(one) && isWhole(one)) === true, name === null || isAllPaused ? null : orderSeen(state, aboutOf('pause', name))];
  const isAway = [SILENT, ASLEEP].includes(stands.is);
  const all = machines.length + unseen.machines;
  const noJobs = noJobsSeen(machines, unseen.machines, now);
  const parts = partsOf(held ?? []);
  /** Each of them is held by a word of its own, so new work starts on none. */
  const isFull = parts.length > 0 && unseen.machines === 0 && machines.every((one) => parts.some(({ name: of }) => of !== null && of === one.name));
  return {
    names: machines.length ? machines.map((one) => one.name) : [name], ...stands, paused, holds: (held ?? []).filter((one) => !isPerson(one) && isWhole(one)), parts, isFull, isUnsaid, isAllPaused, isSteered: standing.maySteer === true, cores: coresSeen(usage, noJobs.isAll, runs.length + unseen.jobs > 0), mode: isAway ? null : modeSeen(state, standing, now, name, mode), noJobs: noJobs.lines, limits, ownJobs: ownJobs === true, shares: machines.length, others: unseen.machines,
    /** Without an exact yes nobody may steer. */
    act: standing.maySteer === true && !isAllPaused && name !== null && !isUnsaid && !isOption(name) && !isAway ? { do: paused ? 'resume' : 'pause', group: name, of: all, isBesideAll: Boolean(standing.pause), off: rests(state) || order?.is === 'under-way' || orderSeen(state, 'everything')?.is === 'under-way' } : null,
    order: order && { ...order, group: name, off: rests(state) || standing.maySteer !== true }, ...jobsSeen(runs, standing.at, unseen.jobs, machines.length > 1, machines.map((one) => one.name)), kept: keptSeen(state, standing, now, (on) => machines.some((one) => one.name === on), { isNamed: machines.length > 1, runs }),
  };
}
const DAY = 24 * 60 * MINUTE;
/** The three times, or the days once they were asked for. */
function choicesOf(state) {
  const days = daysOf(state);
  if (state.asksDays && days.length) return { times: [], days, other: false };
  return { times: Object.entries(timesOf(state)).filter(([, moment]) => Date.parse(moment) - state.at < DAY).map(([chip]) => chip), days: [], other: days.length > 0 };
}
/** Which projects keep off a computer. Their word can be ended, and not set here. */
function keptSeen(state, standing, now, isHere, { isNamed, runs }) {
  const offers = standing.maySteer === true && standing.pause?.on !== true;
  return (standing.avoids ?? []).filter((one) => isHere(one.on) && later(one.until, now) !== null).map(({ project, full, on, until, why }) => {
    const order = full === null ? null : orderSeen(state, aboutOf('avoid-end', null, { computer: on, project: full }));
    return {
      project, on: isNamed ? on : null, until, why, runs: full !== null && runs.some((one) => one.full === full), value: offers && full !== null && !isOption(full) && !isOption(on) ? JSON.stringify([on, full]) : null,
      off: rests(state) || order?.is === 'under-way' || orderSeen(state, 'everything')?.is === 'under-way', order: order && { ...order, group: JSON.stringify([on, full]), off: rests(state) || standing.maySteer !== true },
    };
  });
}
/** How many cores jobs may take here, and what a person can change about it. Null where a word would change nothing. */
function modeSeen(state, standing, now, name, mode) {
  const [full, shared] = mode ? [Math.round(mode.cores.full), Math.round(mode.cores.shared)] : [0, 0];
  if (!mode || full <= shared) return null;
  const set = mode.by !== 'seen';
  if (set && later(mode.until, now) === null) return null;
  const [is, to] = mode.is === 'full' ? ['full', 'shared'] : ['shared', 'full'];
  const offers = standing.maySteer === true && standing.pause?.on !== true && name !== null && !isOption(name);
  const order = name === null ? null : orderSeen(state, aboutOf('full', name));
  return {
    set, is, to, until: set ? mode.until : null, cores: is === 'full' ? full : shared, then: to === 'full' ? full : shared, group: name,
    offers, off: rests(state) || order?.is === 'under-way' || orderSeen(state, 'everything')?.is === 'under-way',
    /** An hour that Engine Room could not be told is not offered. */
    choices: offers && !set && state.asksMode === name ? choicesOf(state) : null,
    order: order && { ...order, group: name, off: rests(state) || standing.maySteer !== true },
  };
}
/** One line for all of a group, with the first hour at which one of them runs jobs again, or one for each to which it happens. */
function noJobsSeen(machines, unseen, now) {
  const its = machines.filter(({ state, noCores }) => noCores && ![SILENT, ASLEEP].includes(state)).map(({ name, noCores }) => ({ name, until: later(noCores.until, now) }));
  const isAll = its.length > 0 && its.length === machines.length && unseen === 0;
  return { isAll, lines: isAll ? [{ name: null, until: its.flatMap(({ until }) => until ?? []).toSorted((one, other) => Date.parse(one) - Date.parse(other))[0] ?? null }] : its };
}
/** One that is away and of which nothing else is to be said is one quiet line. An Engine Room that says nothing of its cores has a card for it, as before. */
const isQuiet = ({ is, cores, order, runs, unseen, holds, parts, apart, kept }) => [SILENT, ASLEEP].includes(is) && cores !== null && !order && !runs.length && !unseen && !holds.length && !parts.length && !apart.length && !kept.length;

/** What can pass by itself stands first, each in the order in which it came. */
const PASSES = ['out', 'kept-off', SILENT, 'docker', 'old-version', 'on-battery', 'hot', 'short-disk', 'group-waits', 'short-memory', 'others-can', 'cores', 'gpu-busy', 'just-back', 'only-own-jobs', 'went-silent', 'busy-beside', 'no-tools', 'one-at-a-time', 'enough-of-others', 'enough-copies', 'only-landings', 'needs-quiet', 'kept-for-another', 'looks-for-program', 'looks-for-card', 'code-on-its-way', 'not-heard-yet', 'with-its-pair'];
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
const MONTH_USED_UP = 'money-of-the-month';
/** Where each reason that keeps every computer away is mended: a field of the form, the form as a whole (''), or nowhere (null). */
const MENDED_IN = { 'money-of-the-month': FIELDS.month, 'money-of-the-day': FIELDS.day, 'money-set-aside': '', 'over-the-limit': '' };
/** The reasons that say why none comes, and so are said only while none is there. */
const OF_NONE = ['over-the-limit', 'unknown-money', 'service-pauses'];
/** Every reason that this page has words for. Another one counts as none, and is no reason to promise a computer. */
const NAMED = [...OF_NONE, 'starts-of-the-day', 'money-set-aside', 'money-of-the-day', 'money-of-the-month'];
const mayGo = ({ neverRented, notRented }) => neverRented === null && notRented === null;
/**
 * Why nothing comes while renting is on. Without a reason a job that could go there waits for one that none is named for, and with no job at
 * all one comes with work. While everything is paused nothing is expected to come.
 */
function haltOf({ on, wanted = null, ofDay, ofMonth, whyNotMore, there = null, works }, isStopped, { waiting, unseenWaiting, pause = null, whole = null }) {
  if (on !== true || isStopped) return null;
  if (wanted === 0) return { is: 'noneWanted', mend: '' };
  if (ofDay === null && ofMonth === null) return { is: 'noLimit', mend: FIELDS.day };
  const isNone = (there ?? works) === 0;
  /** As many as may be here is nothing wrong, and the number says it. Only where that number is not said and none is here does it mean none. */
  if (whyNotMore === 'most-at-once') return isNone && wanted === null ? { is: 'noneWanted', mend: null } : null;
  const isAllPaused = pause?.on === true || whole?.is === 'paused' || Boolean(whole?.paused);
  /** That the next try comes by itself is a word of a computer that comes. */
  if (isAllPaused && whyNotMore === 'service-pauses') return null;
  if (NAMED.includes(whyNotMore)) return !isNone && OF_NONE.includes(whyNotMore) ? null : { is: 'code', code: whyNotMore, mend: own(MENDED_IN, whyNotMore) ?? null };
  if (!isNone || isAllPaused) return null;
  if (waiting.some(mayGo)) return { is: 'unnamed', mend: null };
  return whyNotMore === null && waiting.length + unseenWaiting === 0 ? { is: 'next', mend: null } : null;
}
/** What a smaller number does to those that are there: those with no job and those not up yet go at once. */
function leaving({ there = null, works }, size) {
  if (size === null || there === null || works === null || size >= there) return null;
  const busy = Math.max(0, there - size - (there - works));
  return { busy, idle: there - size - busy };
}
/**
 * What renting may cost after a higher limit, and for how long what is left of the month pays for those that are there. That is said only while the
 * number stays as it is and the money of the day does not stop them sooner.
 */
function askedOf({ on, today, month, there = null, priceHour = null }, { saw, size, day, month: ofMonth, raised }) {
  const [spentDay, spentMonth] = [centsOf(today), centsOf(month)];
  const rest = (limit, spent) => limit === null || spent === null ? Infinity : limit - spent;
  const [ofTheDay, left] = [rest(day.value, spentDay), rest(ofMonth.value, spentMonth)];
  const hour = Math.round((priceHour ?? 0) * 100);
  const isKnown = size === saw.size && hour > 0 && there > 0 && left > 0 && Number.isFinite(left) && ofTheDay >= left;
  return {
    day: raised.day ? { to: day.value, used: spentDay } : null, month: raised.month ? { to: ofMonth.value, used: spentMonth } : null,
    below: [['day', day.value, spentDay], ['month', ofMonth.value, spentMonth]].flatMap(([name, limit, spent]) => limit !== null && spent !== null && limit <= spent ? [{ name, spent }] : []),
    lasts: isKnown ? { n: there, hours: Math.floor(left / hour) } : null, starts: on === false && saw.day === null && saw.month === null,
  };
}
function formSeen(state, rented) {
  const change = changeOf(state);
  const { tried, asking } = state.setting;
  const field = (name, one, spent) => ({
    name, id: FIELDS[name], text: draftOf(state, FIELDS[name]), wrong: one.wrong !== null && (tried || one.wrong !== 'empty') ? one.wrong : null,
    below: one.value !== null && one.isNew && spent !== null && one.value <= spent ? spent : null,
  });
  return {
    size: change.size === null ? null : { value: change.size, ...NUMBER_BOUNDS, leaves: leaving(rented, change.size) },
    fields: [field('day', change.day, centsOf(rented.today)), field('month', change.month, centsOf(rented.month))], bounds: MONEY_BOUNDS,
    asking: asking && !change.isWrong && (change.raised.day || change.raised.month) ? { ...askedOf(rented, change), leaves: leaving(rented, change.size) } : null,
  };
}
/** The codes that say nothing of whether the number was refused. */
const OF_NO_NUMBER = ['changed-meanwhile', 'changed-since', 'cannot-tell'];
/** The money that this set holds now, and the number was refused. */
function isHalfSet({ size, money, saw }, { ofDay, ofMonth, wanted = null }) {
  if (size === null || size === undefined || !money || size === wanted) return false;
  const [day, month] = [centsOf(ofDay), centsOf(ofMonth)];
  return money.day === day && money.month === month && (money.day !== saw.day || money.month !== saw.month);
}
/** What became of what was set, with what it takes to ask for it once more. */
function setSeen(state, rented, off) {
  const order = orderSeen(state, 'limits');
  const said = state.computers.orders.find((one) => one.do === 'rent-set');
  if (!order) return null;
  const again = said?.saw && JSON.stringify({ ...said.size !== null && { size: said.size }, ...said.money && { money: said.money }, saw: said.saw });
  const half = order.is === 'turned-down' && !OF_NO_NUMBER.includes(order.code) && said !== undefined && isHalfSet(said, rented);
  return { ...order, half, group: again ?? null, off };
}
function rentSeen(state, { rented, at, maySteer, unusual, ...queue }, now) {
  if (rented === null) return null;
  const { on, works, today, ofDay, month, ofMonth, currency, endsAt, renewsAt = null, whyNotMore, runs, unseen, there = null, priceHour = null, switched = null, wanted = null } = rented;
  const [isOn, order] = [on === true, orderSeen(state, 'renting')];
  const stopped = unusual.find(({ what }) => what === 'renting-stopped') ?? null;
  const isMonth = whyNotMore === MONTH_USED_UP;
  const renews = renewsAt !== null && Date.parse(renewsAt) > now ? renewsAt : null;
  const halt = haltOf(rented, stopped !== null, queue);
  const set = orderSeen(state, 'limits');
  const off = rests(state) || set?.is === 'under-way';
  const isOpen = maySteer === true && state.setting !== null;
  return {
    on, stopped: stopped && { since: stopped.since }, works, there, currency, halt: halt && { ...halt, renews }, wanted: halt?.is === 'noneWanted' ? null : wanted,
    spent: [today, month].includes(null) ? null : { today, ofDay, month, ofMonth, currency, renews: isOn && isMonth ? null : renews, everyMonth: renews === null }, isMonth: isOn && isMonth ? { renews } : null,
    change: maySteer === true && !isOpen ? { at: halt?.mend ?? '', isMending: halt !== null && halt.mend !== null, off } : null, form: isOpen ? { ...formSeen(state, rented), renews, off } : null,
    set: setSeen(state, rented, rests(state) || maySteer !== true), price: priceHour !== null && priceHour > 0 ? { hour: priceHour, currency } : null, switched: switched && switched.on === on ? switched : null, lasts: isOn && endsAt !== null && Date.parse(endsAt) > now ? endsAt : null,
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
/** The first of what waits, as far as this page may see it. */
const firstOf = (all) => all.flatMap(({ since }) => since ?? []).toSorted((one, other) => Date.parse(one) - Date.parse(other))[0] ?? null;
const later = (moment, now) => moment !== null && Date.parse(moment) > now ? moment : null;
const WHOLES = ['well', 'slow', 'paused', 'broken'];
/** What this page has words for, of all that can be broken. */
const TOLD = ['computer-silent', 'held-without-need', 'money-ends', 'renting-stopped'];
/** The first line of the page, and the pause of everything beside it. Null where Engine Room says neither. */
function wholeSeen(state, { whole = null, pause = null, waiting, unseenWaiting, still, maySteer, unusual }, now) {
  /** Whoever may not pause hears nothing of the pause but its end. */
  const all = pause ?? (whole?.paused ? { on: true, by: null, since: null, until: whole.paused.until, running: null, isToldByEnd: true } : null);
  const is = WHOLES.includes(whole?.is) ? whole.is : all?.on === true ? 'paused' : null;
  if (is === null && pause === null) return null;
  const [isOld_, order] = [rests(state), orderSeen(state, 'everything')];
  return {
    order: order && { ...order, group: null, off: isOld_ || maySteer !== true, since: pause?.since ?? null },
    is, old: isOld_, why: whole?.why ?? null, since: is === 'paused' ? pause?.since ?? whole?.since ?? null : whole?.since ?? null, ends: whole?.ends ?? null, doneAbout: later(whole?.doneAbout ?? null, now),
    /** The hour of the oldest of all says it for those without a name here too. */
    waits: { n: waiting.length + unseenWaiting, first: whole?.waitingSince ?? firstOf([...waiting, ...still ?? []]), hasUnseen: unseenWaiting > 0 && !whole?.waitingSince },
    /** It passes by itself only when nothing on the page needs somebody. */
    isOwed: (still ?? []).some(({ ends }) => ends === 'person' || ends === 'project'),
    /** What no words of this page tell is told by the note below. */
    isUntold: !TOLD.includes(whole?.why) && unusual.length > 0,
    /** The note about it stands right below, and has the words for an agent. */
    isTold: unusual.some(({ what, ends }) => what === whole?.why || ends === 'needs-a-person'),
    paused: all?.on === true ? { by: all.by, since: all.since, until: later(all.until, now), ended: all.until === null || later(all.until, now) ? null : all.until, running: all.running, isToldByEnd: all.isToldByEnd === true } : null,
    act: maySteer === true && pause !== null ? { do: pause.on === true ? 'resume-all' : 'pause-all', since: pause.on === true ? pause.since : null, stops: pause.on === true ? 0 : pause.stops, off: isOld_ || order?.is === 'under-way' } : null,
  };
}
const FOR_A_DAY = (moment, at) => Date.parse(moment) - at < DAY;
/** The project that goes first, and the road to say it of another one. Null where Engine Room knows of no such thing. */
function firstSeen(state, { first, maySteer, pause, whole }, now) {
  if (first === undefined) return null;
  const holds = first !== null && later(first.until, now) !== null ? first : null;
  const offers = maySteer === true && pause?.on !== true && !whole?.paused;
  const order = orderSeen(state, 'first');
  const off = rests(state) || order?.is === 'under-way' || orderSeen(state, 'everything')?.is === 'under-way';
  return {
    offers, off, holds: holds && { project: holds.project, full: holds.full, until: holds.until, end: offers && holds.full !== null && !isOption(holds.full) },
    /** "Try again" is about the project that was asked for. */
    order: order && { ...order, group: state.computers.orders.find((one) => aboutOf(one.do, one.group, one) === 'first')?.project ?? null, off: rests(state) || maySteer !== true },
  };
}
/** What a person reads of a project that keeps off a computer, where the reason of a job brings it. */
function keptOffOf(waiting, { full, on }, now) {
  const all = waiting.filter((one) => one.full === full).flatMap(({ reasons }) => reasons).filter((one) => one.why === 'kept-off' && one.on !== null && (on === null || one.on === on) && later(one.until ?? null, now) !== null && (one.because ?? null) !== null);
  const alike = new Set(all.map((one) => JSON.stringify([one.on, one.until, one.because])));
  return alike.size === 1 ? { on: all[0].on, until: all[0].until, because: all[0].because } : null;
}
/** Each group of a named project can be said to be waited for, unless its project goes first already. */
function groupSeen(state, first, waiting, one, now, isFirstOfProject) {
  const { project, full, why, on } = one;
  const row = isFirstOfProject && full !== null && first?.offers && first.holds?.full !== full && !isOption(full) ? rowOfFirst(full, why, on) : null;
  const other = first?.holds && first.holds.full !== full ? first.holds : null;
  const asked = row !== null && state.asksFirst === row;
  return {
    ...one, keptOff: why === 'kept-off' ? keptOffOf(waiting, one, now) : null,
    first: row === null ? null : { row, off: first.off, choices: asked ? Object.entries(firstTimesOf(state)).filter(([, moment]) => FOR_A_DAY(moment, state.at)).map(([chip]) => chip) : null, project, instead: other && { project: other.project } },
  };
}
const PROJECTS_MOST = 5;
/** Within a tenth of the usual number is as many as usual. */
const NEAR = 0.1;
function todaySeen(today) {
  if (!today) return null;
  const { since, jobs, byProject, unseen, usual } = today;
  const named = byProject.filter(({ project, jobs: n }) => project !== null && n > 0).toSorted((one, other) => other.jobs - one.jobs);
  const rest = named.slice(PROJECTS_MOST);
  return {
    since, jobs, projects: named.slice(0, PROJECTS_MOST), others: sum(rest, ({ jobs: n }) => n), unseen: unseen + sum(byProject.filter(({ project }) => project === null), ({ jobs: n }) => n),
    usual: usual === null ? null : Math.round(usual), than: usual === null ? null : Math.abs(jobs - usual) <= usual * NEAR ? 'same' : jobs > usual ? 'more' : 'fewer',
  };
}
/** Whether what an order was about still has its place, where what became of it stands. */
function isOnThePage({ do: what, group, computer, project }, { groups, cards, keptAway, still, first, whole, rent }) {
  if (group !== null) return groups.some(({ name }) => name === group);
  const about = aboutOf(what, group, { computer, project });
  if (about === 'first') return first !== null && still !== null && still !== undefined;
  if (what === 'avoid-end') return [...cards.flatMap(({ kept }) => kept), ...keptAway].some((one) => one.order?.do === what);
  return about === 'everything' ? whole !== null : rent !== null;
}
export function computersSeen(state) {
  const instead = insteadOf(state);
  if (instead) return { instead };
  const { computers: { silent, orders } } = state;
  const told = withShortNames(state.computers.standing);
  /** What is used up does not end soon. */
  const standing = told.rented?.whyNotMore === MONTH_USED_UP ? { ...told, unusual: told.unusual.filter(({ what }) => what !== 'money-ends') } : told;
  const { at, groups, waiting, unseenWaiting, unusual, still, unseenStill } = standing;
  const now = deskHour(state);
  const [cards, named] = [groups.filter(isSeen).map((one) => cardSeen(state, standing, now, one)), waiting.filter(hasName)];
  const first = firstSeen(state, standing, now);
  const [rent, whole] = [rentSeen(state, standing, now), wholeSeen(state, standing, now)];
  const machines = groups.flatMap((one) => one.machines);
  const only = machines.length === 1 && sum(groups, (one) => one.unseen.machines) === 0 ? machines[0].name : null;
  /** A word on a computer that no card stands for can still be seen and ended. */
  const keptAway = keptSeen(state, standing, now, (on) => machines.every((one) => one.name !== on), { isNamed: true, runs: [] });
  return {
    instead: null, at, maySteer: standing.maySteer === true, silent: silent === true, old: silent !== true && isOld(state), unusual: unusual.filter((one) => !isOnItsCard(one, groups)), whole, today: todaySeen(standing.today), first, keptAway, avoidsHidden: standing.avoidsHidden ?? 0, still: still && { groups: still.map((one, n) => groupSeen(state, first, waiting, one, now, still.findIndex(({ full }) => full === one.full) === n)), unseen: unseenStill ?? 0, isOpen: state.oneByOne === true },
    only, cards: cards.filter((one) => !isQuiet(one)), quiet: cards.filter(isQuiet).map(({ names, is, since }) => ({ names, is, since })), unseen: sum(groups.filter((one) => !isSeen(one)), (one) => one.unseen.machines), rent,
    /** Something was asked for, and what it was about stands here no more. */
    lost: orders.filter((one) => !isOnThePage(one, { groups, cards, keptAway, still, first, whole, rent })).map((one) => ({ is: one.became, code: one.code, do: one.do, group: one.group ?? one.project ?? null, off: true })),
    waiting: named.map((one) => ({ ...one, causes: causesOf(one), room: roomSeen(one), parts: partsOfJob(one.shares, []), startsAbout: one.startsAbout !== null && Date.parse(one.startsAbout) > now ? one.startsAbout : null })), unseenWaiting: unseenWaiting + waiting.length - named.length,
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
