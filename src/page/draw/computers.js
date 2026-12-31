import { common } from '../../words/sentences/common.js';
import { acts, brief, cause, computers, jobs, limits, noMore, notRented, refusals, rented, room, shared, stands, unusual, why } from '../../words/sentences/computers.js';
import { own } from '../../shared/both/own.js';
import { block, button, b, div, el, icon, meter, note, p, press, shape, span } from './parts.js';
import { inLine, plain, say } from './say.js';
import { atOf } from './when.js';

/** The name of a card is its place. What may not be seen has no name, and stands there several times. */
const rowOf = (what, n) => ({ key: `computers ${what} ${n}` });
/** The words for a code, or the code itself where this page has none for it. */
const wordsOf = (sentences, code) => own(sentences, code) ?? say(computers.noWords, { code });
const nameOf = (name) => name ?? computers.unnamed;
const spaced = (all) => all.filter((one) => one !== null).flatMap((one, n) => n === 0 ? one : [' ', one].flat());
/** A name for whoever listens, and what each code of Engine Room is called here. */
const LIMITS = new Map([...Object.entries(limits), ['only-landings', stands.landings], ['one-at-a-time', stands.single]]);

const copies = (text) => button('copy-for-agent', text, [icon('copy', 's'), common.copyForAgent], 'sm');
const more = (n) => n > 0 ? el('li', '', [el('small', '', say(computers.unseenJobs, { n }))]) : null;
function jobLine({ project, title, on, starts, minutes, usual, late, odd }, isOneOfMany) {
  const took = starts ? [jobs.starts] : minutes === null ? null : late ? [span('am', say(usual === null ? jobs.minutes : jobs.late, { minutes, usual }))] : say(usual === null ? jobs.minutes : jobs.ofAbout, { minutes, usual });
  const where = isOneOfMany && on !== null ? say(jobs.on, { computer: on }) : null;
  return el('li', '', [titleOf({ project, title }), took || where ? el('small', '', [where, took]) : null, odd === null ? null : el('small', '', say(computers.noWords, { code: odd }))]);
}
const titleOf = ({ project, title }) => project !== null && title !== null ? say(jobs.named, { project, title }) : [project ?? title];
const jobList = ({ runs, unseen }, isOneOfMany, look = 'jobs') => runs.length || unseen ? el('ul', look, [runs.map((one) => jobLine(one, isOneOfMany)), more(unseen)]) : null;

const WHERE = { 'under-way': computers.asking, 'nobody-knows': acts.unknown, lapsed: acts.lapsed, taken: acts.taken, 'still-held': acts.stillHeld };
/** What became of a pause, in words that promise nothing. */
function orderNote({ is, code, do: what, group, off }, before = null) {
  const [act, value] = what.startsWith('rent-') ? ['rent', what.slice(5)] : [what, group];
  const says = own(WHERE, is) ?? (is === 'turned-down' && code !== null ? act === 'rent' && code === 'may-not-steer' ? [acts.noRenting] : own(refusals, code) ?? say(acts.refused, { code }) : say(computers.noWords, { code: is }));
  return note(is === 'under-way' ? '' : 'am', is === 'under-way' ? 'way' : 'dunno', spaced([before, says]), is === 'lapsed' && off !== true ? [button(act, value, [acts.again], 'sm')] : []);
}

const SINCE = { silent: [stands.silent, stands.silentNow], asleep: [stands.asleep, stands.asleepNow] };
const holdOf = ({ why: says, until }, now) => spaced([until === null ? [stands.held] : say(stands.heldUntil, { time: atOf(until, now) }), says === null ? null : say(stands.why, { why: says })]);
function linesOf({ is, since, paused, holds, isUnsaid, isFull }, now) {
  const own_ = own(SINCE, is) ? [since === null ? SINCE[is][1] : say(SINCE[is][0], { time: atOf(since, now) })] : null;
  const pause = paused ? [stands.paused] : null;
  const unsaid = isUnsaid ? [stands.heldUnsaid] : null;
  /** "Free" would say that new work starts there. */
  if (own_ || pause || holds.length || (unsaid && is === 'free')) return [own_, pause, ...holds.map((one) => holdOf(one, now)), unsaid].filter(Boolean);
  if (is === 'works') return [[stands.works], unsaid].filter(Boolean);
  return [is === 'free' ? [isFull ? stands.held : stands.free] : ['unseen', 'unsaid'].includes(is) ? [stands[is]] : say(computers.noWords, { code: is }), unsaid].filter(Boolean);
}
/** One line for each of a group that something holds alone. */
const partLine = ({ name, paused, why: says, until }, now) => p('small', paused ? say(stands.outOne, { computer: nameOf(name) }) : spaced([until === null ? say(stands.heldOne, { computer: nameOf(name) }) : say(stands.heldOneUntil, { computer: nameOf(name), time: atOf(until, now) }), says === null ? null : say(stands.why, { why: says })]));
const APART = { silent: stands.silentOne, asleep: stands.asleepOne };
const apartLine = ({ name, is }) => p('small', is === null || own(APART, is) ? say(is === null ? stands.unsaidOne : APART[is], { computer: nameOf(name) }) : say(computers.noWords, { code: is }));
/** What else a pause stops stands there before anybody touches the button. */
const shareOf = ({ shares, others }) => others > 0 ? say(shares === 0 ? shared.only : shares === 1 ? shared.other : shared.others, { n: others }) : shares === 2 ? [shared.two] : shares > 2 ? [shared.more] : null;
const pauseOf = ({ do: what, of }) => what === 'resume' ? acts.resume : of === 2 ? acts.both : of > 2 ? acts.all : acts.pause;

function card(one, n, now) {
  const { names, is, cores, act, order, shares, limits: codes, ownJobs } = one;
  const [first, ...rest] = linesOf(one, now);
  const share = shareOf(one);
  return div('panel cg machine', [
    div('top', [div('', [b(inLine(names.map(nameOf))), p('small', first)]), act ? button(act.do, act.group, [pauseOf(act)], 'sm', { off: act.off }) : ['silent', 'asleep'].includes(is) ? shape(is === 'silent' ? 'dunno' : 'way') : null]),
    rest.map((line) => p('small', line)), one.apart.map(apartLine), one.parts.map((part) => partLine(part, now)), cores ? [p('small', say(stands.inUse, { used: cores.used, all: cores.all })), meter(cores.part)] : null,
    share ? p('small share', share) : null, codes.map((code) => p('small', LIMITS.get(code) ?? say(computers.noWords, { code }))), ownJobs && !codes.includes('short-disk') ? p('small', [shares > 1 ? stands.ownJobsShared : stands.ownJobs]) : null,
    order ? orderNote(order) : null, jobList(one, shares > 1),
  ], rowOf('card', n));
}

const CAUSES = new Map([...Object.entries(cause.passes), ...Object.entries(cause.stays), ['only-own-jobs', cause.ownJobs], ['one-at-a-time', cause.single], ['only-landings', cause.landings]]);
function causeOf({ why: code, on, program, system }) {
  const says = code === 'system' ? system === 'macos' ? cause.notMac : cause.noLinux : code === 'lacks' && program === null ? cause.other : CAUSES.get(code) ?? cause.other;
  return say(cause.one, { computer: nameOf(on), cause: plain(says, { program }) });
}
/** These may name the one computer they are about: without its name, and with it. */
const ABOUT_ONE = { 'one-computer-only': [jobs.justOne, jobs.certain], 'no-free-memory': [jobs.memory, jobs.memoryOn] };
function whyOf({ why: code, on }) {
  if (code === null) return null;
  const [nameless, named] = own(ABOUT_ONE, code) ?? [];
  return !nameless ? [wordsOf(why, code)].flat() : on === null ? [nameless] : say(named, { computer: on });
}
const roomOf = ({ on, needs, free }) => say(free === 0 ? room.none : free === 1 ? room.one : room.many, { computer: nameOf(on), n: free, needs });
function waitingRow(one, key, now) {
  const { since, ahead, notRented: whyNot, causes, room: missing, startsAbout } = one;
  const small = spaced([since === null ? null : say(jobs.since, { time: atOf(since, now) }), ahead > 0 ? say(jobs.ahead, { n: ahead }) : null, whyOf(one), missing && roomOf(missing), whyNot === null ? null : [wordsOf(notRented, whyNot)].flat()]);
  return div('row', [div('gr', [
    b(titleOf(one)), small.length ? el('small', '', small) : null,
    causes ? el('small', '', spaced([...causes.first.map(causeOf), causes.more ? say(cause.more, { n: causes.more }) : null])) : null,
    startsAbout ? el('small', '', say(jobs.startsAbout, { time: atOf(startsAbout, now) })) : null,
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

/** Money as it is written, with nothing behind a whole sum. */
const moneyIn = (currency) => { const isKnown = /^[A-Z]{3}$/.test(currency ?? ''); const format = new Intl.NumberFormat('en-US', { ...isKnown ? { style: 'currency', currency } : { minimumFractionDigits: 2, maximumFractionDigits: 2 }, trailingZeroDisplay: 'stripIfInteger' }); return (n) => format.format(n); };
function spentOf({ today, ofDay, month, ofMonth, currency }) {
  const money = moneyIn(currency);
  return say(rented[`spent${ofDay === null ? '' : 'OfDay'}${ofMonth === null ? 'NoLimit' : ''}`], { today: money(today), day: ofDay === null ? '' : money(ofDay), month: money(month), limit: ofMonth === null ? '' : money(ofMonth) });
}
function rentBlock(one, now) {
  const { on, works, spent, noMore: code, lasts, control, order, runs, unseen } = one;
  const work = works === null ? null : on === false ? works > 0 ? say(rented.ends, { n: works }) : [rented.nothing] : works > 0 ? say(rented.work, { n: works }) : [rented.none];
  const list = jobList({ runs, unseen }, false, 'jobs bare');
  return block(rented.title, [
    div('row high', [
      div('gr', [b([on === null ? rented.unsaid : on ? rented.on : rented.off]), work ? el('small', '', work) : null, spent ? el('small', '', spentOf(spent)) : null, code === null ? null : el('small', '', [wordsOf(noMore, code)].flat()), lasts ? el('small', '', say(rented.lasts, { time: atOf(lasts, now) })) : null]),
      control ? el('button', 'switch', [], { act: 'rent', value: control.to, role: 'switch', checked: on, label: rented.control, off: control.off }) : null,
    ]),
    order ? div('cg', [orderNote(order)]) : null, list,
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
export function computersRoom({ instead, at, silent, old, unusual: odd, cards, unseen, lost, waiting, unseenWaiting, rent }, now) {
  if (instead) return INSTEAD[instead.is](instead);
  return [
    silent ? note('am', 'dunno', say(computers.silent, { time: atOf(at, now) })) : old ? note('', 'way', say(computers.askingAnew, { time: atOf(at, now) })) : null,
    rent?.isMonth ? note('am', 'wait', [rented.month]) : null, odd.map((one) => unusualNote(one, now)),
    lost.map((one) => orderNote(one, one.group === null ? null : say(acts.about, { group: one.group }))),
    cards.length || unseen ? div('cards', [cards.map((one, n) => card(one, n, now)), unseen ? p('small', say(computers.unseenComputers, { n: unseen })) : null], { key: 'cards' }) : null,
    queue({ waiting, unseenWaiting, silent: silent || old }, now),
    rent ? rentBlock(rent, now) : null,
    silent || old ? null : p('small', say(computers.from, { time: atOf(at, now) })),
  ];
}
const BRIEF = { asking: computers.asking, strange: computers.strange, ...brief };
/** The way there out of the room behind More. */
export const computersRow = ({ is, names, unseen }) => press('go', 'computers', 'row', [icon('chip'), div('gr', [b([computers.title]), is === 'names' && !names.length && !unseen ? null : el('small', '', is !== 'names' ? [BRIEF[is]] : names.length ? inLine(names) : say(computers.unseenComputers, { n: unseen }))]), icon('chevR', 's')]);
