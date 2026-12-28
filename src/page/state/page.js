import * as alarms from './alarms.js';
import * as answering from './answering.js';
import * as computers from './computers.js';
import * as firstKey from './first-key.js';
import * as keyring from './keyring.js';
import * as talking from './talking.js';
import { answerable, filled, isTooSoon, kept, openCalled, openId, openRow } from './opening.js';
import { put, draftOf, focus, isAlive, keepsNothing, noRoomFor, OPENS_SESSION, present, restingOf, toast, want, fill } from './step.js';
import { sorted, waitingOf } from './waits.js';
import { isMoment } from './shape.js';
import { canStop } from './became.js';
import { own } from '../../shared/both/own.js';

/** The page as it opens, before anything came. What this device kept is handed in. */
export const begin = ({ device, zone, at, address = null, door = null, drafts = {}, sending = [], stopping = {}, session = null, saw = {}, hadLead = false, offered = false, homeFirst = false }) => ({
  device, zone, at, address, door, drafts, session, saw, hadLead, offered,
  /** `homeFirst`: this is an iPhone, and the page is not on its Home Screen. `makes`: whether keys can be made here: `yes`, `no-lock` on the device, `none` in this browser, or `no-site` at this address. */
  homeFirst, makes: 'yes',
  given: null, desk: 'answers', network: true, heard: null,
  place: 'home', alarm: null, open: null, list: false, sheet: false, asksWhen: false, mark: null,
  files: {}, tooMuch: {}, about: {}, ticks: {}, folds: {}, fits: {}, below: {}, read: {}, fetched: {}, hidden: {}, ahead: 0, stopping,
  /** Of what was on its way when the page closed nobody knows whether it arrived. */
  sending: sending.map((one) => one.state === 'sending' ? { ...one, state: 'unknown' } : one),
  sure: null, asks: null, adding: false, tries: { key: null, left: keyring.TRIES }, comparing: null, ending: [], secondOffered: false,
  computers: null, steering: {}, viewer: null, toast: null, finger: null, notice: null, called: null, woke: false, shownAt: -Infinity, topAt: null, pickedAt: -Infinity, endAt: -Infinity,
});

const back = (state) => ({ ...state, place: 'home', open: state.device === 'phone' ? null : state.open });
const PLACES = ['home', 'more', 'keys', 'computers', 'answers', 'messages'];
const step = (state, by) => {
  const rows = waitingOf(state);
  if (!rows.length || !state.open) return state;
  const now = rows.findIndex(({ id }) => id === state.open.id);
  return openRow(state, rows[(Math.max(now, by < 0 ? 0 : -1) + by + rows.length) % rows.length]);
};

const ACTS = {
  ...answering.acts, ...talking.acts, ...keyring.acts, ...firstKey.acts, ...computers.acts, ...alarms.acts,
  open: (state, id) => openId(state.device === 'phone' ? { ...state, place: 'home' } : state, id),
  close: (state) => ({ ...state, open: null, list: false }),
  list: (state) => ({ ...state, list: true }),
  unlist: (state) => ({ ...state, list: false }),
  step: (state, by) => step(state, Number(by)),
  go: (state, place) => PLACES.includes(place) && computers.isThere(state, place) ? computers.asks({ ...state, place, sure: null, comparing: null, drafts: put(put(state.drafts, 'digits'), 'find'), open: state.device === 'phone' ? null : state.open }) : state,
  sheet: (state) => ({ ...state, sheet: !state.sheet }),
  fold: (state, name) => { const { id } = state.open; const was = own(state.folds, id) ?? {}; return { ...state, folds: { ...state.folds, [id]: { ...was, [name]: own(was, name) !== true } } }; },
  'read-on': (state, what) => want(state, { want: 'read-on', what }),
  news: (state, id) => {
    const one = state.given?.news.find((entry) => entry.id === id);
    if (!one) return state;
    const read = answering.seenIt({ ...back(state), list: false }, one);
    if (one.code === 'new-key') return { ...read, place: 'keys' };
    if (one.code === 'went-back') return { ...read, place: 'answers' };
    return want(read, { want: 'show', id: one.entry });
  },
  copy: (state, text) => toast(want(state, { want: 'copy', text }), 'copied'),
  'copy-for-agent': (state, text) => toast(want(state, { want: 'copy', text }), 'copiedForAgent'),
  look: (state, sum) => ({ ...state, viewer: { file: sum } }),
  'close-viewer': (state) => ({ ...state, viewer: null }),
  fetch: (state, sum) => want({ ...state, fetched: { ...state.fetched, [sum]: { is: 'coming', part: 0 } } }, { want: 'part', file: sum, part: 0 }),
  'open-file': (state, sum) => want(state, { want: 'open', file: sum }),
  /** The person is asked by the browser itself, and only in the touch. */
  notice: (state) => want({ ...state, offered: true }, { want: 'notice', on: !(state.notice?.sum && state.notice.sum === state.given?.calls?.has) }),
  /** Under More the switch stays, so nobody is asked twice. */
  'no-notice': (state) => ({ ...state, offered: true }),
  'stop-fetch': (state, sum) => ({ ...state, fetched: put(state.fetched, sum) }),
};
/** What a finger was asked for, as data, and what is done once it was given. */
const AFTER = { ...answering.afterFinger, ...talking.afterFinger, ...keyring.afterFinger, ...firstKey.afterFinger };

/** What stands under the end of a text moves when the end was reached, and other buttons stand there once a question has ended, so for half a second no touch in the question counts. */
const MOVED_MS = 500;
/** So long a phone may take from an event until its drawing begins to wait. */
const DRAWS_MS = 250;
const IN_QUESTION = ['take-over', 'pick', 'sign', 'send', 'when', 'put-off', 'sheet', 'remark', 'read-on', 'keep', 'fold', 'look', 'fetch', 'tick', 'show-new', 'anyway', 'words-on', 'close-ended'];
/** What asks for a finger or signs something. */
const GIVES = ['pick', 'sign', 'send', 'remove-key', 'go-on', 'to-coordinator', 'second-key'];
function press(state, { act, value }) {
  if (state.woke && isAlive(state) && GIVES.includes(act)) return state;
  if (state.finger || !Object.hasOwn(ACTS, act) || restingOf(state).includes(act)) return state;
  if (IN_QUESTION.includes(act) && value !== 'say' && state.at - state.endAt < MOVED_MS) return state;
  return ACTS[act](state, value);
}

/** A letter only marks an answer, and Enter sends it. Whatever is typed after it goes into the field, the letter too, so nobody answers by writing. */
function typed(state, { key, onButton }) {
  const row = answerable(state);
  if (!row || (key === ' ' && onButton && state.mark === null)) return state;
  const n = 'ABCD'.indexOf(key.toUpperCase()) + 1;
  const text = draftOf(state, row.id);
  if (n > 0 && state.mark === null && isAlive(state) && text.trim() === '' && row.item.kind === 'decision' && row.item.shown.options[n - 1]) return { ...state, mark: { n, key } };
  return focus({ ...fill(state, row.id, `${text}${state.mark?.key ?? ''}${key}`), mark: null }, row.id);
}
function pressedKey(state, event) {
  const { key, field = null, shift = false, meta = false } = event;
  if (state.finger) return state;
  if (field !== null) {
    if (key === 'Escape') return want(state, { want: 'blur' });
    if (key !== 'Enter' || shift) return state;
    if (field === 'find') return want(state, { want: 'blur' });
    return field === 'digits' ? press(state, { act: state.door ? 'first-digits' : 'go-on' }) : press(state, { act: 'send', value: field });
  }
  if (state.viewer) return key === 'Escape' ? { ...state, viewer: null } : state;
  if (meta || state.door) return state;
  if (state.mark !== null && key === 'Enter') return isTooSoon(state) ? state : press({ ...state, mark: null }, { act: 'pick', value: state.mark.n });
  if (state.mark !== null && key === 'Escape') return { ...state, mark: null };
  if ([...key].length === 1) return typed(state, event);
  if (key === 'ArrowRight' || key === 'ArrowLeft') return state.open && !state.list ? step(state, key === 'ArrowRight' ? 1 : -1) : state;
  if (key !== 'Escape') return state;
  if (state.list) return { ...state, list: false };
  if (state.place !== 'home') return ACTS.go(state, state.place === 'alarm' ? 'messages' : 'home');
  return state.device === 'phone' ? ACTS.close(state) : state;
}

/** So much the clock of this device is ahead of that of the desk. */
const aheadOf = (state, raw) => isMoment(raw.at) ? state.at - Date.parse(raw.at) : 0;
/** The desk speaks, so what waited for it goes out now, and once more what nobody knows of. While it has no room nothing goes there again. */
const heardOf = (state) => state.given.full === true ? state : state.sending.filter((one) => one.state === 'unknown' || one.noRoom === true).reduce(answering.goOut, answering.sendStops(state));

/** What a notification was about: a question, or a line above the talk. What has ended meanwhile opens nothing. */
function touched(state) {
  const { called, given: now } = state;
  if (called === null || now === null || state.finger) return state;
  const next = { ...state, called: null };
  return openCalled(next, called) ?? (now.news.some(({ id }) => id === called) ? ACTS.news(next, called) : alarms.openAlarm(next, called));
}

/** What the desk says lies beside what stands here. Whatever it has taken over is no longer this device's. */
function given(state, { given: raw }) {
  const now = sorted(raw, state.at);
  const has = new Set(now.log.map(({ id }) => id));
  const known = new Set([...has, ...now.news.map(({ id }) => id), ...alarms.readNames(now.alarms)]);
  const next = {
    ...state, given: now, heard: state.at, desk: 'answers', woke: false, ahead: aheadOf(state, raw),
    sending: state.sending.filter(({ id }) => !has.has(id)),
    hidden: Object.fromEntries(Object.entries(state.hidden).filter(([id]) => known.has(id))),
  };
  const stops = Object.entries(next.stopping).filter(([id]) => { const one = answering.answerOf(next, id); return one !== null && canStop(one, { at: state.at }); });
  const sorts = (now.computers ? (one) => one : computers.gone)(keyring.confirmed(heardOf({ ...next, stopping: Object.fromEntries(stops) })));
  return touched(kept(sorts.place === 'compare' && !keyring.newKey(sorts) ? { ...sorts, place: 'keys' } : alarms.stays(sorts)));
}
/** What the finger was asked for is done only while it still means the same. An answer and words are kept here without the desk, everything else would be lost. */
const KEPT_HERE = ['answer', 'words'];
const stillMeant = (state, { do: what, row }) => what === 'answer' ? !(state.open?.id === row.id && state.open.end) : KEPT_HERE.includes(what) || (state.door ? state.network === true : isAlive(state));
const reached = (state, then) => stillMeant(state, then) ? AFTER[then.do](state, then) : toast(state, 'notSent');

/** A call was lost on the way, and nobody knows whether it did its work. The same is sent until somebody says. */
function cut(state, { id }) {
  const one = state.sending.find((entry) => entry.id === id);
  if (one) return { ...state, sending: state.sending.map((entry) => entry === one ? { ...one, state: 'unknown' } : entry) };
  if (own(state.stopping, id)) return { ...state, stopping: { ...state.stopping, [id]: 'waits' } };
  return toast({ ...state, hidden: alarms.unread(put(state.hidden, id), id), ending: state.ending.filter((key) => key !== id), secondOffered: false }, 'cannotTell');
}

/** The desk answers and has no room, so it wrote nothing down. An answer waits here and goes there again at the next ordinary look, and whatever has no place here did not happen. */
function noRoom(state, { id }) {
  if (own(state.stopping, id)) return cut(state, { id });
  if (!state.sending.some((entry) => entry.id === id)) return refused(state, { id });
  return { ...state, sending: state.sending.map((entry) => entry.id === id ? { ...entry, state: 'here', noRoom: true } : entry) };
}

/** The desk will not have it, and has written nothing down. An answer stands there with the reason, and everything else did not happen. `after`: the hour of another answer, when that is the reason. */
function refused(state, { id, code, after = null }) {
  const one = state.sending.find((entry) => entry.id === id);
  if (one) return { ...state, sending: state.sending.map((entry) => entry === one ? { ...one, state: 'refused', code, after } : entry) };
  return toast({ ...state, hidden: alarms.unread(put(state.hidden, id), id), ending: state.ending.filter((key) => key !== id), secondOffered: false }, 'notSent');
}

/** A device whose key was removed forgets whatever somebody wrote on it. */
const NOTHING_KEPT = { session: null, drafts: {}, files: {}, tooMuch: {}, about: {}, ticks: {}, sending: [], stopping: {}, saw: {}, read: {}, fetched: {}, hadLead: false };

const EVENTS = {
  ...computers.events, ...firstKey.events, given, press,
  key: pressedKey,
  write: (state, { field, text }) => ({ ...fill(state, field, text), mark: null }),
  file: (state, { field, file }) => noRoomFor(state, file.bytes) ? { ...state, tooMuch: { ...state.tooMuch, [field]: file.bytes } } : { ...state, files: { ...state.files, [field]: [...own(state.files, field) ?? [], file] }, tooMuch: put(state.tooMuch, field) },
  /** `alone` when the finger signed one text and opened no session, though it was asked for one. `again`: the key is found, and Safari wants a touch of its own before the finger signs with it. `broke`: the name under which the browser failed. */
  finger: (state, { given: yes, alone = false, again = false, broke = null }) => {
    if (!state.finger) return state;
    const { why, then } = state.finger;
    const next = { ...state, finger: null };
    /** So a browser says that whole networks share the name in the address, and no touch ever helps there. */
    if (broke === 'SecurityError' && state.door) return { ...next, makes: 'no-site' };
    if (again && state.door) return { ...next, door: { ...state.door, again } };
    return yes === true ? reached(OPENS_SESSION.includes(why) && !alone ? present(next) : next, then) : toast(next, 'notConfirmed');
  },
  'key-made': keyring.made,
  makes: (state, { is }) => ({ ...state, makes: is }),
  digits: keyring.compared,
  tick: (state) => state,
  /** The person has just shown who they are, as when they came in. */
  session: (state) => present(state),
  'session-ended': (state) => ({ ...state, session: null }),
  silent: (state) => ({ ...state, desk: 'silent', mark: null }),
  network: (state, { there }) => {
    const next = { ...state, network: there === true };
    return next.network ? state.sending.filter((one) => ['here', 'unknown'].includes(one.state)).reduce(answering.goOut, answering.sendStops(next)) : { ...next, mark: null };
  },
  /** What this browser has for being called: what it can do, the sum of the place that it gave out, and the service there. */
  notice: (state, { is, sum, service = null }) => ({ ...state, notice: { is, sum, service } }),
  /** The switch was touched, and nothing came of it. */
  'not-switched': (state, { why }) => toast(state, why),
  /** Somebody touched a notification. What the person was writing stays where it is. */
  called: (state, { item }) => touched({ ...state, called: item }),
  cut, refused, 'no-room': noRoom,
  /** The page comes back into sight. What stands on it may be old, so nothing is given before the desk has spoken. */
  woke: (state) => ({ ...state, woke: true }),
  door: (state, { door }) => ({ ...state, computers: null, steering: {}, ...keepsNothing(door) ? NOTHING_KEPT : {}, door, given: door ? null : state.given, open: null, finger: null, viewer: null }),
  /** The window became narrow or wide, so everything stands elsewhere and is measured anew. */
  places: (state, { device }) => device === state.device ? state : { ...state, device, fits: {}, below: {}, sheet: false },
  /** On a computer there is room beside the text, so nothing is drawn closer together there. */
  measured: (state, { id, fits }) => ({ ...state, fits: { ...state.fits, [id]: fits === 'near' && state.device === 'computer' ? 'long' : fits } }),
  below: (state, { id, screens, answers }) => state.open?.id === id ? { ...state, below: { id, screens, answers } } : state,
  /** The end of the text and of the files that go out has been on the screen. Another wording has to be read again. */
  end: (state, { id, print }) => {
    /** The glass may still have shown the wording before. */
    const isOpen = state.open?.id === id && state.open.item.print === print;
    return !isOpen || own(state.read, id) === print ? state : { ...state, read: { ...state.read, [id]: print }, endAt: state.at };
  },
  /** What came while the glass stood still is seen only now, so each half second in which no touch counts begins now. */
  drawn: (state, { waited }) => {
    const seenAt = (moment) => (moment >= state.at - waited - DRAWS_MS ? state.at : moment);
    return { ...state, shownAt: seenAt(state.shownAt), pickedAt: seenAt(state.pickedAt), endAt: seenAt(state.endAt) };
  },
  part: (state, { file, part, parts, there }) => {
    if (!own(state.fetched, file)) return state;
    if (there !== true) return { ...state, fetched: { ...state.fetched, [file]: { is: 'lost', part } } };
    if (part + 1 >= parts) return { ...state, fetched: { ...state.fetched, [file]: { is: 'here', part } } };
    return want({ ...state, fetched: { ...state.fetched, [file]: { is: 'coming', part: part + 1 } } }, { want: 'part', file, part: part + 1 });
  },
};

/** What time alone takes away. */
function passed(state) {
  return firstKey.ended(state.toast && state.toast.until <= state.at ? { ...state, toast: null } : state);
}

/** The clock of the device went back by so much. Whatever is measured on it goes back too, or the buttons would rest until it had caught up. */
function wentBack(state, by) {
  const back = (moment) => moment === null ? null : moment - by;
  return {
    ...state, ahead: state.ahead - by, heard: back(state.heard), session: back(state.session), shownAt: back(state.shownAt), pickedAt: back(state.pickedAt), endAt: back(state.endAt),
    toast: state.toast && { ...state.toast, until: back(state.toast.until) }, computers: state.computers && { ...state.computers, heard: back(state.computers.heard) },
    door: state.door?.waiting ? { ...state.door, waiting: { ...state.door.waiting, ends: back(state.door.waiting.ends) } } : state.door,
  };
}

/** One event in; the next state and what the page wants come out. */
export function next(before, event) {
  const state = passed({ ...event.at < before.at ? wentBack(before, before.at - event.at) : before, at: event.at, wants: [] });
  const { wants, ...after } = filled(Object.hasOwn(EVENTS, event.what) ? EVENTS[event.what](state, event) : state);
  return { state: after, wants };
}
