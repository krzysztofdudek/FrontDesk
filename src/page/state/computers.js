import { own } from '../../shared/both/own.js';
import { has, isMoment, isText, listOf, may } from './shape.js';
import { draftOf, fill, focus, put, toast, want } from './step.js';
import { readValue, stepped, writtenOf } from './setting.js';
import { isTooSoon } from './opening.js';
import { isSecondTime, momentAt, wallOf, weekdayOf } from '../../shared/both/hours.js';
import { hoursOf } from './waits.js';

/** What the desk says of the computers has a way of its own, for it is asked only while somebody looks at them. */
const isCount = (value) => Number.isInteger(value) && value >= 0;
const [TEXT, NUMBER, AT, RUNS] = [may(isText), may(Number.isFinite), may(isMoment), listOf(has({ project: may(isText), title: may(isText), on: may(isText), since: may(isMoment), usual: may(Number.isFinite), expected: may(Number.isFinite), state: may(isText), shares: may(has({ of: isCount, done: isCount, red: isCount, waits: isCount, running: listOf(may(isText)) })) }))];
const IS = may((value) => typeof value === 'boolean');
const WORD = { project: TEXT, since: AT, until: isMoment };
const SAW = may(has(WORD));
/** What a desk of a version before this one does not say. */
const LATER = {
  whole: may(has({ is: isText, why: TEXT, since: AT, doneAbout: AT, ends: TEXT, waitingSince: may(isMoment), paused: may(has({ until: AT })) })), unseenStill: may(isCount),
  still: may(listOf(has({ project: TEXT, count: isCount, why: TEXT, since: AT, ends: TEXT, on: TEXT, needs: NUMBER, free: NUMBER, ceiling: NUMBER }))),
  today: may(has({ since: AT, jobs: isCount, byProject: listOf(has({ project: TEXT, jobs: isCount })), unseen: isCount, usual: NUMBER })),
  pause: may(has({ on: IS, by: TEXT, since: AT, until: AT, running: NUMBER, stops: isCount })),
  first: SAW, avoids: may(listOf(has({ ...WORD, on: isText, why: TEXT }))), avoidsHidden: may(isCount),
};
const USAGE = may(has({ cores: NUMBER, used: NUMBER, byJobs: NUMBER, ceiling: NUMBER }));
const MODE = may(has({ is: isText, by: isText, since: AT, until: AT, cores: has({ full: Number.isFinite, shared: Number.isFinite }) }));
const STANDING = has({
  ...LATER,
  at: isMoment, unseenWaiting: isCount,
  groups: listOf(has({ name: TEXT, held: may(listOf(has({ by: TEXT, why: TEXT, until: AT, on: may(listOf(isText)) }))), limits: listOf(isText), ownJobs: IS, machines: listOf(has({ name: TEXT, state: TEXT, since: AT, noCores: may(has({ until: AT })) })), runs: RUNS, unseen: has({ jobs: isCount, machines: isCount }), usage: USAGE, mode: MODE })),
  waiting: listOf(has({ project: TEXT, title: TEXT, since: AT, system: TEXT, why: TEXT, on: TEXT, ahead: NUMBER, notRented: TEXT, neverRented: may(isText), startsAbout: AT, reasons: listOf(has({ on: TEXT, why: TEXT, program: TEXT, needs: NUMBER, free: NUMBER, until: AT, because: TEXT })), shares: may(has({ of: isCount, done: isCount, red: isCount, waits: isCount, running: listOf(may(isText)) })) })),
  rented: may(has({ on: IS, works: NUMBER, today: NUMBER, ofDay: NUMBER, month: NUMBER, ofMonth: NUMBER, currency: TEXT, endsAt: AT, renewsAt: AT, wanted: may(Number.isFinite), whyNotMore: TEXT, runs: RUNS, unseen: has({ jobs: isCount }), there: NUMBER, priceHour: NUMBER, switched: may(has({ on: IS, by: TEXT, since: AT })) })),
  unusual: listOf(has({ what: TEXT, computer: TEXT, since: AT, ends: TEXT, why: TEXT })),
});
const SAID = has({ zone: may(isText), said: isText, code: TEXT, standing: may(STANDING), orders: listOf(has({ do: isText, group: TEXT, project: may(isText), computer: may(isText), until: may(isMoment), day: may(isText), became: isText, code: TEXT, size: may(Number.isInteger), money: may(has({ day: isCount, month: isCount })), saw: may(has({ size: may(isCount), day: may(isCount), month: may(isCount) })) })) });

const MINUTE = 60_000;
const MODES = ['full', 'shared', 'full-end', 'shared-end'];
/** One project goes first at a time, and each word that keeps one off is about one computer and one project. */
export const aboutOf = (what, group = null, { computer = null, project = null } = {}) => what.startsWith('first') ? 'first' : what === 'avoid-end' ? `avoid ${computer} ${project}` : what === 'rent-set' ? 'limits' : group !== null ? `${MODES.includes(what) ? 'mode' : 'group'} ${group}` : what.endsWith('-all') ? 'everything' : 'renting';
/** The rooms that show something of the computers. */
const SHOWN_IN = ['more', 'computers'];
export const isWatched = ({ place, given, homeFirst }) => !homeFirst && given?.computers === true && SHOWN_IN.includes(place);

/** Where nothing knows how the computers stand there is no such room. */
export const isThere = ({ given }, place) => place !== 'computers' || given?.computers === true;

/** Asks the desk now, and not only in its next round. */
export const asks = (state) => isWatched(state) ? want(state, { want: 'computers', what: {} }) : state;
const order = (state, what, group = null, more = {}) => {
  const about = aboutOf(what, group, more);
  return own(state.steering, about) ? state : want({ ...state, steering: { ...state.steering, [about]: what } }, { want: 'computers', what: { do: what, ...group === null ? {} : { group }, ...more } });
};
/** The days that can be chosen beside the three times: from the day after tomorrow to the sixth one. Engine Room takes the name of a day as its beginning by the clock of the desk, so a day is offered only where that is the very moment at which it begins here. */
export function daysOf({ at, zone, computers }) {
  const theirs = computers?.zone;
  if (!theirs) return [];
  return [2, 3, 4, 5, 6].map((days) => momentAt(at, zone, days, 0)).filter((moment, n) => moment === momentAt(at, theirs, n + 2, 0) && wallOf(moment, zone).hour === 0 && !isSecondTime(moment, theirs));
}
/** The three times, without one that the computer which keeps the queue would take for an earlier one. */
export function timesOf(state) {
  const theirs = state.computers?.zone;
  return Object.fromEntries(Object.entries(hoursOf(state)).filter(([, moment]) => !theirs || !isSecondTime(moment, theirs)));
}
const modeOf = (state, group) => state.computers?.standing?.groups.find((one) => one.name === group)?.mode;
/** With the word that the card shows, so that no other one is ended or replaced. */
function steer(state, what, group, more = {}) {
  const mode = modeOf(state, group);
  return mode ? order(state, what, group, { ...more, saw: { is: mode.is, since: mode.since ?? null, until: mode.until ?? null } }) : state;
}
/** The other mode than the one that holds there, until the chosen time. */
function asked(state, until, day = null) {
  const group = state.asksMode;
  const is = modeOf(state, group)?.is;
  return is ? steer(shut(state), is === 'full' ? 'shared' : 'full', group, { until, ...day && { day } }) : state;
}
const shut = (state) => ({ ...state, asksMode: null, asksDays: false });
function chosen(state, name) {
  const until = own(timesOf(state), name);
  if (name === 'evening' && !(Date.parse(until) - state.at >= MINUTE)) return toast(shut(state), 'timeOver');
  return until ? asked(state, until) : state;
}
const chosenDay = (state, moment) => daysOf(state).includes(moment) ? asked(state, moment, weekdayOf(moment, state.zone)) : state;
/** "Try again" asks for the same end as before. */
function again(state, what, group) {
  const { until, day } = state.computers?.orders.find((one) => one.do === what && one.group === group) ?? {};
  return until ? steer(state, what, group, { until, ...day && { day } }) : state;
}
/** How long a project goes first, without a time that the computer which keeps the queue would take for an earlier one. */
export function firstTimesOf(state) {
  const { hour: _, ...hours } = timesOf(state);
  const two = new Date(state.at + 2 * 60 * MINUTE).toISOString();
  const theirs = state.computers?.zone;
  return { ...!theirs || !isSecondTime(two, theirs) ? { two } : {}, ...hours };
}
const firstSaw = (state) => { const first = state.computers?.standing?.first; return first ? { project: first.project ?? null, since: first.since ?? null, until: first.until } : first; };
/** With what the card shows of it, so that no other word is ended or replaced. */
function steerFirst(state, what, project, more = {}) {
  const saw = firstSaw(state);
  return saw === undefined ? state : order(state, what, null, { project, ...more, saw });
}
/** The name of a project as Engine Room gave it stands in the key of the row that asks. */
export const rowOfFirst = (project, why, on) => JSON.stringify([project, why, on]);
function chosenFirst(state, name) {
  const until = own(firstTimesOf(state), name);
  if (name === 'evening' && !(Date.parse(until) - state.at >= MINUTE)) return toast({ ...state, asksFirst: null }, 'timeOver');
  return until && state.asksFirst !== null ? steerFirst({ ...state, asksFirst: null }, 'first', JSON.parse(state.asksFirst)[0], { until }) : state;
}
const keptOf = (state, computer, project) => state.computers?.standing?.avoids?.find((one) => one.on === computer && one.project === project);
function endAvoid(state, value) {
  const [computer, project] = JSON.parse(value);
  const one = keptOf(state, computer, project);
  return one ? order(state, 'avoid-end', null, { computer, project, saw: { since: one.since ?? null, until: one.until } }) : state;
}
/** What Engine Room takes: at most so many computers, and so much money, to a cent. */
export const NUMBER_BOUNDS = { min: 0, max: 100, step: 1 };
export const MONEY_BOUNDS = { min: 0, max: 999_999.99, step: 0.01 };
export const FIELDS = { day: 'limit-day', month: 'limit-month' };
export const centsOf = (money) => money === null || money === undefined ? null : Math.round(money * 100);
/** The form of renting, closed, and with nothing left of what was typed there. */
export const closed = (state) => ({ ...state, setting: null, drafts: put(put(state.drafts, FIELDS.day), FIELDS.month) });
/** With what holds now in it, and with what the card showed, so that no word of somebody else is written over unseen. */
function openSetting(state, at) {
  const rented = state.computers?.standing?.rented;
  if (!rented) return state;
  const saw = { size: rented.wanted ?? null, day: centsOf(rented.ofDay), month: centsOf(rented.ofMonth) };
  const filled = fill(fill({ ...state, setting: { saw, size: saw.size, tried: false, asking: false } }, FIELDS.day, writtenOf(saw.day, MONEY_BOUNDS.step)), FIELDS.month, writtenOf(saw.month, MONEY_BOUNDS.step));
  return Object.values(FIELDS).includes(at) ? focus(filled, at) : filled;
}
/** What the form holds now, what of it differs from the card, and what of it cannot be taken. Money goes as both sums, for the command takes both. */
export function changeOf(state) {
  const { saw, size } = state.setting;
  const read = (name) => {
    const text = draftOf(state, FIELDS[name]);
    const { value = null, wrong = null } = text.trim() === '' && saw[name] === null ? { value: null } : readValue(text, MONEY_BOUNDS);
    return { value, wrong, isNew: wrong !== null || value !== saw[name] };
  };
  const [day, month] = [read('day'), read('month')];
  const isSized = size !== saw.size;
  /** Engine Room takes no number before there is a limit. */
  const isPriced = day.isNew || month.isNew || (isSized && saw.day === null && saw.month === null);
  const checked = (one) => ({ ...one, wrong: isPriced && one.value === null && one.wrong === null ? 'empty' : one.wrong });
  const [theDay, theMonth] = [checked(day), checked(month)];
  const isWrong = theDay.wrong !== null || theMonth.wrong !== null;
  const isHigher = (one, name) => one.value !== null && (saw[name] === null || one.value > saw[name]);
  const raised = { day: isPriced && isHigher(theDay, 'day'), month: isPriced && isHigher(theMonth, 'month') };
  const send = !isSized && !isPriced ? null : { ...isSized && { size }, ...isPriced && !isWrong && { money: { day: theDay.value, month: theMonth.value } }, saw };
  return { saw, size, day: theDay, month: theMonth, isWrong, raised, send };
}
const sendSet = (state, send) => order(closed(state), 'rent-set', null, send);
function save(state, isSure) {
  if (!state.setting) return state;
  const { isWrong, raised, send } = changeOf(state);
  if (isWrong) return { ...state, setting: { ...state.setting, tried: true, asking: false } };
  if (send === null) return closed(state);
  /** A higher limit of money asks once more. */
  return (raised.day || raised.month) && !(isSure && state.setting.asking) ? { ...state, setting: { ...state.setting, asking: true, askedAt: state.setting.asking ? state.setting.askedAt : state.at } } : sendSet(state, send);
}
/** The yes comes up where "Save" stood, so a second tap that was meant for that one agrees to nothing. */
const yes = (state) => state.setting?.asking && isTooSoon({ at: state.at, shownAt: state.setting.askedAt, pickedAt: -Infinity }) ? state : save(state, true);
/** A raise that was asked for once is asked about again, beside what holds now, and nothing goes before the yes. */
function tryAgain(state, send) {
  const { size, money } = send;
  const open = openSetting(state, '');
  const holds = open.setting?.saw;
  /** What is written over is what stands on the page now, and not what stood there at the first try. */
  const saw = holds ?? send.saw;
  const isRaise = money && holds && ['day', 'month'].some((name) => holds[name] === null || money[name] > holds[name]);
  if (!isRaise) return sendSet(state, { ...send, saw });
  const filled = fill(fill(open, FIELDS.day, writtenOf(money.day, MONEY_BOUNDS.step)), FIELDS.month, writtenOf(money.month, MONEY_BOUNDS.step));
  return { ...filled, setting: { ...filled.setting, size: size ?? holds.size, asking: true, askedAt: state.at } };
}
const stepSize = (state, by) => state.setting?.size === null || !state.setting ? state : { ...state, setting: { ...state.setting, size: stepped(state.setting.size, by, NUMBER_BOUNDS) } };

export const acts = {
  'setting-open': openSetting, 'setting-less': (state) => stepSize(state, -1), 'setting-more': (state) => stepSize(state, 1), 'setting-not-now': closed,
  'setting-save': (state) => save(state, false), 'setting-yes': yes,
  'setting-again': (state, value) => tryAgain(state, JSON.parse(value)),
  'first-ask': (state, row) => ({ ...state, asksFirst: row }), 'first-until': chosenFirst, 'first-not-now': (state) => ({ ...state, asksFirst: null }),
  first: (state, project) => { const until = state.computers?.orders.find((one) => one.do === 'first' && one.project === project)?.until; return until ? steerFirst(state, 'first', project, { until }) : state; },
  'first-end': (state, project) => steerFirst(state, 'first-end', project), 'avoid-end': endAvoid,
  'mode-ask': (state, group) => ({ ...state, asksMode: group, asksDays: false }), 'mode-until': chosen, 'mode-days': (state) => ({ ...state, asksDays: true }), 'mode-day': chosenDay, 'mode-not-now': shut,
  full: (state, group) => again(state, 'full', group), shared: (state, group) => again(state, 'shared', group),
  'full-end': (state, group) => steer(state, 'full-end', group), 'shared-end': (state, group) => steer(state, 'shared-end', group),
  pause: (state, group) => order(state, 'pause', group), resume: (state, group) => order(state, 'resume', group),
  'pause-all': (state) => order(state, 'pause-all'), 'resume-all': (state, since) => order(state, 'resume-all', null, isText(since) ? { since } : {}),
  rent: (state, to) => ['on', 'off'].includes(to) ? order(state, `rent-${to}`) : state,
  'one-by-one': (state) => ({ ...state, oneByOne: state.oneByOne !== true }),
  'computers-seen': (state) => want(gone(state), { want: 'computers', what: { do: 'seen' } }),
};
/** Nothing here knows how the computers stand, so nothing of the page speaks of them. */
export const gone = (state) => ({ ...closed(state), computers: null, steering: {}, asksMode: null, asksDays: false, asksFirst: null, place: state.place === 'computers' ? 'more' : state.place, given: state.given && { ...state.given, computers: false } });
const ended = (state, { do: what, group = null, computer, project }) => what === undefined ? state : { ...state, steering: put(state.steering, aboutOf(what, group, { computer, project })) };
export const events = {
  /** The desk has answered. Whatever became of an order stands in what it says. */
  computers: (state, { given, of }) => given === null ? gone(state) : { ...ended(state, of), computers: { ...SAID(given) ? given : { said: 'strange', code: null, standing: null, orders: [], silent: false }, heard: state.at } },
  'computers-cut': (state, { of }) => of.do === undefined || of.do === 'seen' ? state : toast(ended(state, of), 'cannotTell'),
};
