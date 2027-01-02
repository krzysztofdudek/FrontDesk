import { common } from '../../words/sentences/common.js';
import { acts, avoid, away, because, brief, cause, computers, cores, everything, first as firstWords, jobs, limits, mode, noMore, notRented, parts as partWords, refusals, rented, renting, room, shared, stands, still, today, unusual, whole, why } from '../../words/sentences/computers.js';
import { own } from '../../shared/both/own.js';
import { block, button, b, div, el, icon, label, note, p, press, shape, span } from './parts.js';
import { inLine, plain, say } from './say.js';
import { question } from '../../words/sentences/question.js';
import { amountOf, askOf, stepperOf } from './setting.js';
import { atOf, byDayOf, dateOf, isMidnight, weekdayName } from './when.js';

/** The name of a card is its place. What may not be seen has no name, and stands there several times. */
const rowOf = (what, n) => ({ key: `computers ${what} ${n}` });
/** The words for a code, or the code itself where this page has none for it. */
const wordsOf = (sentences, code) => own(sentences, code) ?? say(computers.noWords, { code });
const nameOf = (name) => name ?? computers.unnamed;
const spaced = (all) => all.filter((one) => one !== null).flatMap((one, n) => n === 0 ? one : [' ', one].flat());
/** A name for whoever listens, and what each code of Engine Room is called here. */
const LIMITS = new Map([...Object.entries(limits), ['only-landings', stands.landings], ['one-at-a-time', stands.single]]);

const copies = (text) => button('copy-for-agent', text, [icon('copy', 's'), common.copyForAgent], 'sm');
const more = (n) => n > 0 ? el('li', 'nameless', [el('small', '', say(computers.unseenJobs, { n }))]) : null;
function tookOf({ starts, minutes, of, late, n }) {
  if (n > 1) { const all = say(starts || minutes === null ? jobs.count : jobs.oldest, { n, minutes }); return late ? [span('am', all)] : starts ? [...all, ', ', jobs.starts] : all; }
  if (starts || minutes === null) return starts ? [jobs.starts] : null;
  return late ? [span('am', say(jobs.longer, { minutes }))] : say(of === null ? jobs.minutes : jobs.ofAbout, { minutes, of });
}
/** How far a job in parts is, each part of the sentence only where it says something. */
function partsLines(one) {
  if (!one) return null;
  const { of, done, red, didNotRun, waits, running, elsewhere } = one;
  const said = [say(partWords.done, { done, n: of }), red > 0 ? say(partWords.failed, { n: red }) : null, didNotRun > 0 ? say(partWords.none, { n: didNotRun }) : null, running > 0 ? say(partWords.run, { n: running }) : waits > 0 ? say(partWords.wait, { n: waits }) : null].filter(Boolean);
  return [el('small', '', [said.flatMap((part, n) => n === 0 ? part : [', ', part].flat()), '.']), elsewhere.length ? el('small', '', say(partWords.also, { computers: inLine(elsewhere) })) : null];
}
function jobLine(one, isOneOfMany) {
  const { project, title, on, odd } = one;
  const took = tookOf(one);
  const where = isOneOfMany && on !== null ? say(jobs.on, { computer: on }) : null;
  return el('li', '', [titleOf({ project, title }), took || where ? el('small', 'when', [where, took]) : null, odd === null ? null : el('small', '', say(computers.noWords, { code: odd })), partsLines(one.parts)]);
}
const titleOf = ({ project, title }) => project !== null && title !== null ? say(jobs.named, { project, title }) : [project ?? title];
const jobList = ({ runs, unseen }, isOneOfMany, look = 'jobs') => runs.length || unseen ? el('ul', look, [runs.map((one) => jobLine(one, isOneOfMany)), more(unseen)]) : null;

const WHERE = { 'under-way': computers.asking, 'nobody-knows': acts.unknown, lapsed: acts.lapsed, taken: acts.taken, 'still-held': acts.stillHeld };
/** What became of a pause, in words that promise nothing. */
function orderNote({ is, code, do: what, group, off, since = null, half = false }, before = null) {
  const [act, value] = what === 'rent-set' ? ['setting-again', group] : what.startsWith('rent-') ? ['rent', what.slice(5)] : [what, what === 'resume-all' ? since : group];
  const ofAll = own(everything, what);
  const says = (ofAll ? own(ofAll, is) && [ofAll[is]] : own(WHERE, is)) ?? (is === 'turned-down' && code !== null ? act === 'rent' && code === 'may-not-steer' ? [acts.noRenting] : own(refusals, code) ?? say(ofAll?.refused ?? acts.refused, { code }) : say(computers.noWords, { code: is }));
  return note(is === 'under-way' ? '' : 'am', is === 'under-way' ? 'way' : 'dunno', spaced([before, half ? [renting.half] : null, says]), is === 'lapsed' && off !== true ? [button(act, value, [acts.again], 'sm')] : []);
}

const SINCE = { silent: [stands.silent, stands.silentNow], asleep: [stands.asleep, stands.asleepNow] };
const holdOf = ({ why: says, until }, now) => spaced([until === null ? [stands.held] : say(stands.heldUntil, { time: atOf(until, now) }), says === null ? null : say(stands.why, { why: says })]);
/** Whole cores. Without how many there are it says how many are in use, and no more. */
const usedOf = ({ of, used }) => used === null ? [cores.unknown] : of === null ? say(cores.used, { n: used }) : say(cores.ofAll, { used, n: of });
function linesOf({ is, since, cores: count, paused, holds, isUnsaid, isFull, isAllPaused }, now) {
  const own_ = own(SINCE, is) ? [since === null ? SINCE[is][1] : say(SINCE[is][0], { time: atOf(since, now) })] : null;
  const pause = paused ? [stands.paused] : null;
  const unsaid = isUnsaid ? [stands.heldUnsaid] : null;
  /** "Free" would say that new work starts there. */
  const use = count && !own_ ? usedOf(count) : null;
  /** The cores say more than one word about them. */
  const free = isAllPaused ? stands.nothing : isFull ? stands.held : stands.free;
  if (use && ['works', 'free'].includes(is)) return [pause ?? use, pause && use, ...holds.map((one) => holdOf(one, now)), isFull && is === 'free' ? [stands.held] : null, unsaid].filter(Boolean);
  if (own_ || pause || holds.length || (unsaid && is === 'free')) return [own_, pause, ...holds.map((one) => holdOf(one, now)), unsaid].filter(Boolean);
  if (is === 'works') return [[stands.works], unsaid].filter(Boolean);
  return [is === 'free' ? [free] : ['unseen', 'unsaid'].includes(is) ? [stands[is]] : say(computers.noWords, { code: is }), unsaid].filter(Boolean);
}
/** One line for each of a group that something holds alone. */
const partLine = ({ name, paused, why: says, until }, now) => p('small', paused ? say(stands.outOne, { computer: nameOf(name) }) : spaced([until === null ? say(stands.heldOne, { computer: nameOf(name) }) : say(stands.heldOneUntil, { computer: nameOf(name), time: atOf(until, now) }), says === null ? null : say(stands.why, { why: says })]));
/** The settings of a computer give jobs no cores there for now, which is no fault of it. */
const noJobsLine = ({ name, until }, now) => p('small', name === null
  ? until === null ? [stands.noJobsNow] : say(stands.noJobs, { time: atOf(until, now) })
  : until === null ? say(stands.noJobsOnNow, { computer: name }) : say(stands.noJobsOn, { computer: name, time: atOf(until, now) }));
const APART = { silent: stands.silentOne, asleep: stands.asleepOne };
const apartLine = ({ name, is }) => p('small', is === null || own(APART, is) ? say(is === null ? stands.unsaidOne : APART[is], { computer: nameOf(name) }) : say(computers.noWords, { code: is }));
/** What else a pause stops stands there before anybody touches the button. */
const shareOf = ({ shares, others }) => others > 0 ? say(shares === 0 ? shared.only : shares === 1 ? shared.other : shared.others, { n: others }) : shares === 2 ? [shared.two] : shares > 2 ? [shared.more] : null;
const pauseOf = ({ do: what, of, isBesideAll }) => what === 'resume' ? [acts.resume] : of === 2 ? [acts.both] : of > 2 ? isBesideAll ? say(acts.these, { n: of }) : [acts.all] : [acts.pause];

/** Each piece has a look that needs no colour, and its words beside the same look. Whoever listens hears the words. */
const PIECES = ['jobs', 'other', 'all', 'free'];
const LOOKS = { jobs: 'ours' };
const lookOf = (name) => own(LOOKS, name) ?? name;
function barOf({ of, used, jobs: byJobs, other, free, most }) {
  if (used === null || !of) return null;
  const parts = { jobs: byJobs, other, all: byJobs === null ? used : null, free };
  const known = PIECES.filter((name) => parts[name] !== null);
  return [
    div('bar', known.filter((name) => parts[name] > 0).map((name) => el('i', lookOf(name), [], { style: `--n: ${parts[name]}` }))),
    p('small parts', known.map((name) => span('', [el('i', lookOf(name)), say(name === 'jobs' && most !== null ? cores.jobsMost : cores[name], { n: parts[name], most })]))),
  ];
}

/** Until when, as the choice of putting a question off is made, and a way out. */
const choiceOf = ({ times, days, other }, then, off, now) => [
  p('hint', then),
  div('acts', [
    times.map((name) => press('mode-until', name, 'chip', [mode[name]], { off })), days.map((moment) => press('mode-day', moment, 'chip', [weekdayName(moment, now)], { off })),
    other ? press('mode-days', null, 'chip', [mode.another], { off }) : null,
  ]),
  button('mode-not-now', null, [question.notNow], 'quiet'),
];
function modeOf(one, now) {
  if (!one) return null;
  const { set, is, to, until, cores: may, then, group, offers, off, choices, order } = one;
  const says = set ? p('small', say(mode[is], { n: may, time: byDayOf(until, now) })) : null;
  const asks = set
    ? offers ? button(`${is}-end`, group, [mode.end], 'sm', { off }) : null
    : choices ? choiceOf(choices, say(mode.then, { n: then, now: may }), off, now)
      : offers ? button('mode-ask', group, [to === 'full' ? mode.more : mode.fewer], 'sm', { off }) : null;
  return [says, asks, order ? orderNote(order) : null];
}
function keptLines({ project, on, until, why: says, runs, value, off, order }, now) {
  const time = byDayOf(until, now);
  const line = project === null
    ? say(on === null ? avoid.nameless : avoid.namelessOn, { time, computer: on })
    : say(on === null ? avoid.until : avoid.untilOn, { project, time, computer: on });
  return [p('small', spaced([[line, says === null ? [] : [': ', say(stands.why, { why: says })], '.'].flat(2), runs ? [avoid.finishes] : null])), value === null ? null : button('avoid-end', value, [firstWords.end], 'sm kept', { off }), order ? orderNote(order) : null];
}
function card(one, n, now) {
  const { names, is, cores: count, act, order, shares, limits: codes, ownJobs } = one;
  const [first, ...rest] = linesOf(one, now);
  /** While everything is paused no button here could stop another one. */
  /** Whoever may only look reads nothing about what a pause does, and of one that only counts it says already that it works for another area. */
  const share = one.isAllPaused || !one.isSteered || one.shares === 0 ? null : shareOf(one);
  return div('panel cg machine', [
    div('top', [div('', [b(inLine(names.map(nameOf))), p('small', first)]), act ? button(act.do, act.group, pauseOf(act), 'sm', { off: act.off }) : ['silent', 'asleep'].includes(is) ? shape(is === 'silent' ? 'dunno' : 'way') : null]),
    rest.map((line) => p('small', line)), one.noJobs.map((line) => noJobsLine(line, now)), one.apart.map(apartLine), one.parts.map((part) => partLine(part, now)), count && !['silent', 'asleep'].includes(is) ? barOf(count) : null,
    share ? p('small share', share) : null, modeOf(one.mode, now), one.kept.map((its) => keptLines(its, now)), codes.map((code) => p('small', LIMITS.get(code) ?? say(computers.noWords, { code }))), ownJobs && !codes.includes('short-disk') ? p('small', [shares > 1 ? stands.ownJobsShared : stands.ownJobs]) : null,
    order ? orderNote(order) : null, jobList(one, shares > 1, count ? 'jobs lines' : 'jobs'),
  ], rowOf('card', n));
}

const QUIET = { silent: [away.silent, away.silentNow], asleep: [away.asleep, away.asleepNow] };
const quietLine = ({ names, is, since }, now) => p('small', say(QUIET[is][since === null ? 1 : 0], { n: names.length, computers: inLine(names.map(nameOf)), time: since === null ? '' : atOf(since, now) }));

const wayOfPause = (by) => [own(whole.pausedBySince, by) ?? whole.pausedSince, own(whole.pausedBy, by) ?? whole.paused];
const pausedLine = ({ by, since }, now) => { const [then, bare] = wayOfPause(by); return since === null ? [bare] : say(then, { time: atOf(since, now) }); };
function waitsOf({ n, first, hasUnseen }, now) {
  if (n === 0) return [whole.nothing];
  if (first === null || (hasUnseen && n === 1)) return say(whole.waits, { n });
  return say(hasUnseen ? whole.waitsSome : whole.waitsSince, { n, time: atOf(first, now) });
}
const endsOf = ({ ends, isTold, isOwed }) => ends === null || (ends === 'by-itself' && isOwed) ? null : ends === 'person' && isTold ? [whole.told] : own(whole.ends, ends) ? [own(whole.ends, ends)] : null;
/** For each state its sign, its title and what stands under it. */
const WHOLE = {
  well: () => ['ok', [whole.well], []],
  slow: (one) => [one.ends === 'person' ? 'wait' : 'way', own(because, one.why) ? say(whole.slow, { because: own(because, one.why) }) : [whole.slowOther], [endsOf(one)]],
  broken: (one, now) => ['bad', one.since === null ? [whole.broken] : say(whole.brokenSince, { time: atOf(one.since, now) }), [one.isUntold ? [whole.brokenOther] : null, endsOf(one)]],
  paused: (one, now) => ['bars', pausedLine({ by: one.paused?.by ?? null, since: one.since }, now), []],
};
function pausedMore({ until, ended, running, isToldByEnd }, now) {
  return [running === null ? null : running === 0 ? [whole.noneRuns] : say(whole.runs, { n: running }), until !== null ? say(whole.until, { time: atOf(until, now) }) : ended !== null ? say(whole.ended, { time: atOf(ended, now) }) : isToldByEnd ? null : [whole.untilYou]];
}
function wholePanel(one, at, now) {
  const { is, old, waits, doneAbout, paused, act, order } = one;
  const [sign, title, more_] = is === null ? [null, null, []] : old ? ['way', say(whole.then[is], { time: atOf(at, now) }), []] : WHOLE[is](one, now);
  const lines = is === null || old ? [] : [...more_, paused && is !== 'paused' ? pausedLine(paused, now) : null, ...paused ? pausedMore(paused, now) : [], waitsOf(waits, now), doneAbout === null ? null : say(whole.done, { time: atOf(doneAbout, now) })];
  const says = act?.do === 'pause-all' ? spaced([[whole.does], act.stops > 0 ? say(whole.stops, { n: act.stops }) : null]) : null;
  const isResume = act?.do === 'resume-all';
  return div('panel cg overall', [
    title ? div('says', [shape(sign), div('gr', [b(title), lines.some(Boolean) ? p('small', spaced(lines)) : null])]) : null,
    act ? div('does', [button(act.do, act.since, [isResume ? whole.resumeAll : whole.pauseAll], isResume ? 'go' : 'sm', { off: act.off }), says ? p('small', says) : null]) : null,
    order ? orderNote(order) : null,
  ], { key: 'whole' });
}

const CAUSES = new Map([...Object.entries(cause.passes), ...Object.entries(cause.stays), ['only-own-jobs', cause.ownJobs], ['one-at-a-time', cause.single], ['only-landings', cause.landings]]);
function causeOf({ why: code, on, program, system, until = null }, now) {
  const ends = until !== null && Date.parse(until) > new Date(now.at).getTime() ? byDayOf(until, now) : null;
  const says = code === 'kept-off' ? ends === null ? cause.keptOff : plain(cause.keptOffUntil, { time: ends }) : code === 'system' ? system === 'macos' ? cause.notMac : cause.noLinux : code === 'lacks' && program === null ? cause.other : CAUSES.get(code) ?? cause.other;
  return say(cause.one, { computer: nameOf(on), cause: plain(says, { program }) });
}
/** These may name the one computer they are about: without its name, and with it. */
const ABOUT_ONE = { 'one-computer-only': [jobs.justOne, jobs.certain], 'no-free-memory': [jobs.memory, jobs.memoryOn] };
const keptOffLine = ({ on, until, because: why }, now) => say(still.keptOffUntil, { computer: on, time: byDayOf(until, now), why });
function whyOf({ why: code, on }) {
  if (code === null) return null;
  const [nameless, named] = own(ABOUT_ONE, code) ?? [];
  return !nameless ? [wordsOf(why, code)].flat() : on === null ? [nameless] : say(named, { computer: on });
}
const roomOf = ({ on, needs, free }) => say(free === 0 ? room.none : room.some, { computer: nameOf(on), free: plain(still.free, { n: free }), needs });
/** A reason of `neverRented` that has no words here says nothing in a row. */
function notRentedOf({ neverRented: never = null, notRented: code }) {
  if (never !== null) return own(notRented, never) ? [notRented[never]] : null;
  return code === null ? null : [wordsOf(notRented, code)].flat();
}
function waitingRow(one, key, now) {
  const { since, ahead, causes, room: missing, startsAbout } = one;
  const small = spaced([since === null ? null : say(jobs.since, { time: atOf(since, now) }), ahead > 0 ? say(jobs.ahead, { n: ahead }) : null, whyOf(one), missing && roomOf(missing), notRentedOf(one)]);
  return div('row', [div('gr', [
    b(titleOf(one)), small.length ? el('small', '', small) : null,
    causes ? el('small', '', spaced([...causes.first.map((one) => causeOf(one, now)), causes.more ? say(cause.more, { n: causes.more }) : null])) : null,
    startsAbout ? el('small', '', say(jobs.startsAbout, { time: atOf(startsAbout, now) })) : null, partsLines(one.parts),
  ])], { key });
}
/** A job keeps its row when the one before it begins. Two may have the same name and the same hour. */
const keysOf = (waiting) => waiting.map(({ project, title, since }) => JSON.stringify([project, title, since])).map((name, n, all) => `waits ${name} ${all.slice(0, n).filter((one) => one === name).length}`);
/** It stands there when nothing waits too, or everything below it would move with each job. A silent Engine Room says nothing of now. */
function queue({ waiting, unseenWaiting, silent }, now) {
  const keys = keysOf(waiting);
  const isEmpty = waiting.length === 0 && unseenWaiting === 0;
  return block(jobs.waits, [
    waiting.map((one, n) => waitingRow(one, keys[n], now)), unseenWaiting ? div('row', [div('gr', [el('small', '', say(computers.unseenJobs, { n: unseenWaiting }))])]) : null,
    isEmpty ? div('row', [div('gr', [el('small', '', [silent ? jobs.nothingWaited : jobs.nothingWaits])])]) : null,
  ], 'queue', { key: 'waits' });
}

/** What Engine Room says of one reason, by the numbers that came with it. */
const roomFor = ({ on, needs, free, count: n }) => on !== null && needs !== null && free !== null ? free === 0 ? say(still.noneFree, { computer: on }) : say(still.room, { n, computer: on, free: plain(still.free, { n: free }), needs }) : needs !== null && on === null ? say(still.needs, { n, needs }) : null;
const STILL = {
  ceiling: ({ on, needs, ceiling, count: n }) => on === null ? [still.ceiling] : needs === null || ceiling === null ? say(still.ceilingOn, { computer: on }) : say(still.ceilingAll, { n, computer: on, ceiling, needs }),
  cores: (one) => roomFor(one) ?? [still.cores], 'busy-beside': roomFor, reserved: () => [still.reserved], 'kept-off': ({ on }) => on === null ? [still.keptOff] : say(still.keptOffOn, { computer: on }),
  't3-late': () => [still.t3], 'money-used-up': () => [still.moneyUsedUp], silent: ({ on }) => on === null ? null : say(still.silentOn, { computer: on }),
};
/** Without a word for which program or which system it is, for these did not come. */
const NAMELESS = { lacks: cause.lacksSome, system: cause.system };
function stillWhy(one, only, now) {
  /** What ends a pause stands above, and so does that everything is paused. */
  if (one.why === 'paused') return null;
  if (one.keptOff) return keptOffLine(one.keptOff, now);
  /** Two of these codes say something of a computer too. Why no rented one takes a job, the project can change, or for the card a person. */
  const isOfRenting = one.ends === 'project' || one.why === 'card-says-no' || one.why === 'project-says-no';
  /** A reason of renting is never one of the computers here, so it may not name one, even the only one. */
  if (isOfRenting) return own(notRented, one.why) ? [notRented[one.why]] : [still.other];
  const says = own(STILL, one.why)?.(one);
  if (says) return says;
  const known = own(NAMELESS, one.why) ?? CAUSES.get(one.why);
  if (!known) return [still.other];
  /** Where the page knows of one computer in all, it is that one. */
  const on = one.on ?? only;
  return on === null ? say(still.several, { cause: known }) : say(cause.one, { computer: on, cause: known });
}
const CHANGES = { person: still.person };
/** A sentence that says by itself what a person would be told to change, and one that stands above already. */
const SAID_ALL = ['paused', 'money-used-up'];
function firstOf({ row, off, choices, project, instead }) {
  if (!choices) return button('first-ask', row, [firstWords.ask], 'sm', { off });
  const then = !instead ? say(firstWords.then, { project }) : instead.project === null ? say(firstWords.insteadNameless, { project }) : say(firstWords.instead, { project, other: instead.project });
  return [p('hint', then), div('acts', choices.map((name) => press('first-until', name, 'chip', [firstWords[name]], { off }))), button('first-not-now', null, [question.notNow], 'quiet')];
}
/** What goes first stands above all that waits, also when nothing of it waits. */
function firstRows(first, now) {
  if (!first) return null;
  const { holds, off, order } = first;
  return [
    holds ? div('row first', [div('gr', [b(holds.project === null ? say(firstWords.holdsNameless, { time: byDayOf(holds.until, now) }) : say(firstWords.holds, { project: holds.project, time: byDayOf(holds.until, now) })), holds.end ? button('first-end', holds.full, [firstWords.end], 'sm', { off }) : null])], { key: 'first' }) : null,
    order ? div('cg', [orderNote(order)], { key: 'first order' }) : null,
  ];
}
function stillRow(one, now, only, maySteer) {
  const { project, count: n, since, ends, why: code } = one;
  const change = !maySteer || SAID_ALL.includes(code) ? undefined : own(CHANGES, ends);
  return div('row', [div('gr', [b(project === null ? say(still.nameless, { n }) : say(still.jobs, { n, project })), el('small', '', spaced([since === null ? null : say(still.since, { n, time: atOf(since, now) }), stillWhy(one, only, now), change ? [change] : null])), one.first ? firstOf(one.first) : null])]);
}
/** What stands still in groups, and under them each job by itself for whoever asks. */
function stillBlock({ first, still: { groups, unseen, isOpen }, waiting, unseenWaiting, silent, only, maySteer }, now) {
  const [keys, n] = [keysOf(waiting), waiting.length];
  const isEmpty = groups.length === 0 && unseen === 0;
  return block(still.title, [
    firstRows(first, now), groups.map((one) => stillRow(one, now, only, maySteer)), unseen ? div('row', [div('gr', [el('small', '', say(computers.unseenJobs, { n: unseen }))])]) : null,
    isEmpty ? div('row', [div('gr', [el('small', '', [silent ? jobs.nothingWaited : n || unseenWaiting ? still.none : jobs.nothingWaits])])]) : null,
    n ? press('one-by-one', null, isOpen ? 'row each open' : 'row each', [div('gr', say(isOpen ? still.hide : still.each, { n })), icon('chevD', 's')], { expanded: isOpen }) : null,
    n && isOpen ? waiting.map((one, at) => waitingRow(one, keys[at], now)) : null,
  ], 'queue still', { key: 'waits' });
}

const counts = new Intl.NumberFormat('en-US');
function todayBlock({ jobs: n, since, projects, others, unseen, usual, than }, now) {
  const all = n === 0 ? [today.none] : say(today.jobs, { n, count: counts.format(n) });
  const parts = [...projects.map(({ project, jobs: of }) => plain(today.of, { project, count: counts.format(of) })), others ? plain(today.others, { count: counts.format(others) }) : null, unseen ? plain(today.unseen, { count: counts.format(unseen) }) : null].filter(Boolean);
  return block(today.title, [div('row', [div('gr', [
    b(than === null || n === 0 ? all : say(today[than], { jobs: all })), usual === null ? null : el('small', '', say(today.usual, { count: counts.format(usual) })), parts.length ? el('small', '', [unseen && parts.length > 1 ? [parts.slice(0, -1).join(', '), say(today.lastly, { last: parts.at(-1) })].flat() : inLine(parts), '.']) : null,
    since === null || isMidnight(since, now) ? null : el('small', '', say(today.since, { time: atOf(since, now) })),
  ])])], '', { key: 'today' });
}

/** Money as it is written, with nothing behind a whole sum. */
const moneyIn = (currency) => { const isKnown = /^[A-Z]{3}$/.test(currency ?? ''); const format = new Intl.NumberFormat('en-US', { ...isKnown ? { style: 'currency', currency } : { minimumFractionDigits: 2, maximumFractionDigits: 2 }, trailingZeroDisplay: 'stripIfInteger' }); return (n) => format.format(n); };
/** The day and the month of the renting service, which is not the calendar's, each on a line of its own. */
function spentOf({ today, ofDay, month, ofMonth, currency, renews, everyMonth }, now) {
  const money = moneyIn(currency);
  return [
    say(ofDay === null ? rented.today : rented.todayOf, { today: money(today), day: ofDay === null ? '' : money(ofDay) }),
    say(rented.used[ofMonth === null ? 'alone' : 'of'][renews !== null ? 'anew' : everyMonth && ofMonth !== null ? 'monthly' : 'now'], { month: money(month), limit: ofMonth === null ? '' : money(ofMonth), day: renews === null ? '' : dateOf(renews, now) }),
  ].map((line) => el('small', '', line));
}
const switchedOf = ({ on, by, since }, now) => { const name = on ? 'on' : 'off'; return say(own(rented.sinceBy[name], by) ?? rented.since[name], { time: atOf(since, now) }); };
/** Those that are there cost money, busy or not. */
function workOf({ on, works, there, price }) {
  if (works === null) return null;
  if (there !== null && there !== works) return say(rented.here, { n: there, working: plain(works === 0 ? rented.working.none : works === 1 ? rented.working.one : rented.working.many, { n: works }) });
  if (on === false) return works > 0 ? say(rented.ends, { n: works }) : price ? null : [rented.nothing];
  return works > 0 ? say(rented.work, { n: works }) : [rented.none];
}
const priceOf = ({ there, price }) => { const hour = moneyIn(price.currency)(price.hour); return there === null || there === 0 ? say(rented.priceOfAll, { price: hour }) : say(rented.price, { n: there, price: hour }); };
/** The sign of a currency, as it stands before a sum. */
const signOf = (currency) => /^[A-Z]{3}$/.test(currency ?? '') ? new Intl.NumberFormat('en-US', { style: 'currency', currency }).formatToParts(0).find(({ type }) => type === 'currency')?.value ?? '' : '';
const changeButton = ({ at, off }) => button('setting-open', at, [renting.change], 'sm', { off });
const haltSays = ({ is, code }) => is === 'code' ? code === 'money-of-the-month' ? [renting.noneMonth] : [wordsOf(noMore, code)].flat() : [renting[is]];
/** "Change" has a line of its own: under the reason where a setting mends it, else under the last line of what holds. */
const changeLine = (change) => div('change', [changeButton(change)]);
const haltOf = ({ halt }) => halt ? el('small', 'halt', haltSays(halt)) : null;
const mostOf = ({ wanted }) => wanted === null ? null : el('small', '', say(renting.most, { n: wanted }));
const leavesOf = (leaves) => !leaves ? [] : [leaves.busy ? say(renting.busy, { n: leaves.busy }) : null, leaves.idle ? say(renting.idle, { n: leaves.idle }) : null].filter(Boolean);
function belowOf(name, cents, money, renews, now) {
  const spent = money(cents / 100);
  if (name === 'day') return say(renting.belowDay, { spent });
  return renews === null ? say(renting.belowMonth, { spent }) : say(renting.belowMonthUntil, { spent, day: dateOf(renews, now) });
}
function askedOf({ day, month, below, lasts, starts, leaves }, money, renews, off, now) {
  const sum = (cents) => money(cents / 100);
  const usedOfMonth = () => renews === null ? say(renting.used, { used: sum(month.used) }) : say(renting.usedAnew, { used: sum(month.used), day: dateOf(renews, now) });
  const lines = [
    day ? say(renting.upToDay, { limit: sum(day.to) }) : null, day && day.used !== null ? say(renting.usedToday, { used: sum(day.used) }) : null,
    month ? say(renting.upToMonth, { limit: sum(month.to) }) : null, month && month.used !== null ? usedOfMonth() : null,
    ...below.map(({ name, spent }) => belowOf(name, spent, money, renews, now)),
    lasts ? say(lasts.hours < 1 ? renting.lastsLess : lasts.hours === 1 ? renting.lastsAbout : renting.lasts, { n: lasts.n, hours: lasts.hours }) : null,
    starts ? [renting.starts] : null, ...leavesOf(leaves),
  ].filter(Boolean);
  const yes = day && month ? say(renting.yesBoth, { day: sum(day.to), month: sum(month.to) }) : month ? say(renting.yesMonth, { limit: sum(month.to) }) : say(renting.yesDay, { limit: sum(day.to) });
  return askOf({ lines, yes: { act: 'setting-yes', says: yes }, no: { act: 'setting-not-now', says: [question.notNow] }, off });
}
function formOf({ size, fields, bounds, asking, renews, off }, currency, now) {
  const money = moneyIn(currency);
  if (asking) return askedOf(asking, money, renews, off, now);
  const wrongOf = (code) => code === null ? null : code === 'high' ? say(renting.high, { max: money(bounds.max) }) : [renting[code]];
  return div('form', [
    size ? stepperOf({ label: renting.number, ...size, off, less: { act: 'setting-less', label: renting.fewer }, more: { act: 'setting-more', label: renting.more }, lines: leavesOf(size.leaves) }) : null,
    fields.map(({ name, id, text, wrong, below }) => amountOf({ label: renting[name], sign: signOf(currency), field: id, text, wrong: wrongOf(wrong), note: below === null ? null : belowOf(name, below, money, renews, now) })),
    div('acts', [button('setting-save', null, [renting.save], 'go', { off }), button('setting-not-now', null, [question.notNow], 'quiet')]),
  ], { key: 'setting' });
}
function rentBlock(one, now) {
  const { on, stopped, works, change, spent, form, set, currency, price, switched, lasts, control, order, runs, unseen } = one;
  const work = workOf(one);
  const list = jobList({ runs, unseen }, false, 'jobs bare');
  return block(rented.title, [
    div('row high', [
      div('gr', [b(on === null ? [rented.unsaid] : !on ? [rented.off] : !stopped ? [rented.on] : stopped.since === null ? [rented.stoppedNow] : say(rented.stopped, { time: atOf(stopped.since, now) })), haltOf(one), change?.isMending ? changeLine(change) : null, work ? el('small', '', work) : null, mostOf(one), spent ? spentOf(spent, now) : null, price ? el('small', '', priceOf(one)) : null, lasts ? el('small', '', say(rented.lasts, { time: atOf(lasts, now) })) : null, switched?.since ? el('small', '', switchedOf(switched, now)) : null, change && !change.isMending ? changeLine(change) : null]),
      control ? el('button', 'switch', [], { act: 'rent', value: control.to, role: 'switch', checked: on, label: rented.control, off: control.off }) : null,
    ]),
    form ? div('cg', [formOf(form, currency, now)]) : null, order ? div('cg', [orderNote(order)]) : null, set ? div('cg', [orderNote(set)]) : null, list,
  ], '', { key: 'rent' });
}

/** Each gives the look, the sign and the words. */
const UNUSUAL = {
  'computer-silent': ({ computer, since, ends }, now) => ['', 'dunno', spaced([since === null ? say(unusual.silentNow, { computer: nameOf(computer) }) : say(unusual.silent, { computer: nameOf(computer), time: atOf(since, now) }), ends === 'by-itself' ? [unusual.passes] : needs(ends)])],
  'held-without-need': ({ computer }) => ['', 'way', computer === null ? [unusual.needNowhere] : say(unusual.need, { computer })],
  'money-ends': () => ['', 'way', [unusual.ends]],
  'renting-stopped': ({ since }, now) => ['am', 'wait', since === null ? [unusual.stoppedNow] : say(unusual.stopped, { time: atOf(since, now) })],
};
const needs = (ends) => ends === 'needs-a-person' ? [unusual.person] : null;
const another = ({ computer, ends, why: says }) => ['am', 'wait', spaced([computer === null ? [unusual.otherNowhere] : say(unusual.other, { computer }), says === null ? null : say(unusual.says, { why: says }), needs(ends)])];
function unusualNote(one, now) {
  const [look, sign, says] = (own(UNUSUAL, one.what) ?? another)(one, now);
  const text = plain(unusual.forAgent, Object.fromEntries(['what', 'computer', 'since', 'why'].map((name) => [name, one[name] ?? unusual.none])));
  return note(look, sign, says, look === 'am' || one.ends === 'needs-a-person' ? [copies(text)] : []);
}

const INSTEAD = {
  asking: () => note('', 'way', [computers.asking]), never: () => note('am', 'dunno', [computers.never]), strange: () => note('am', 'dunno', [computers.strange]),
  ended: () => note('', 'way', [computers.ended], [button('computers-seen', null, [computers.allRight], 'sm')]),
  refused: ({ code }) => note('am', 'dunno', say(computers.refuses, { code })), newer: () => note('am', 'dunno', [computers.newer], [copies(computers.newerForAgent)]),
};
export function computersRoom({ instead, at, maySteer, silent, old, whole: all, unusual: odd, cards, quiet, unseen, only, lost, waiting, unseenWaiting, still: standing, rent, today: day, first, keptAway, avoidsHidden }, now) {
  if (instead) return INSTEAD[instead.is](instead);
  const parts = [
    standing ? stillBlock({ first, still: standing, waiting, unseenWaiting, silent: silent || old, only, maySteer }, now) : null,
    cards.length || quiet.length || unseen || keptAway.length || avoidsHidden ? div('here', [label([stands.here]), div('cards', [cards.map((one, n) => card(one, n, now)), quiet.map((one) => quietLine(one, now)), unseen ? p('small', say(computers.unseenComputers, { n: unseen })) : null, keptAway.map((one) => div('kept-away', keptLines(one, now))), avoidsHidden > 0 ? p('small', say(avoid.more, { n: avoidsHidden })) : null])], { key: 'cards' }) : null,
    standing ? null : queue({ waiting, unseenWaiting, silent: silent || old }, now),
    rent ? rentBlock(rent, now) : null, day ? todayBlock(day, now) : null,
  ];
  return [
    silent ? note('am', 'dunno', say(computers.silent, { time: atOf(at, now) })) : old ? note('', 'way', say(computers.askingAnew, { time: atOf(at, now) })) : null,
    all ? wholePanel(all, at, now) : null,
    rent?.isMonth ? note('am', 'wait', rent.isMonth.renews === null ? [rented.month] : say(rented.monthUntil, { day: dateOf(rent.isMonth.renews, now) })) : null, odd.map((one) => unusualNote(one, now)),
    lost.map((one) => orderNote(one, one.group === null ? null : say(acts.about, { group: one.group }))),
    all ? div('beside', parts, { key: 'beside' }) : parts,
    silent || old ? null : p('small', say(computers.from, { time: atOf(at, now) })),
  ];
}
const BRIEF = { asking: computers.asking, strange: computers.strange, ...brief };
/** The way there out of the room behind More. */
export const computersRow = ({ is, names, unseen }) => press('go', 'computers', 'row', [icon('chip'), div('gr', [b([computers.title]), is === 'names' && !names.length && !unseen ? null : el('small', '', is !== 'names' ? [BRIEF[is]] : names.length ? inLine(names) : say(computers.unseenComputers, { n: unseen }))]), icon('chevR', 's')]);
