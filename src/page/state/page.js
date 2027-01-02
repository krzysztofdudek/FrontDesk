import * as alarms from './alarms.js';
import * as answering from './answering.js';
import * as talks from './agents.js';
import * as computers from './computers.js';
import * as sent from './sent.js';
import * as talking from './talking.js';
import { answerable, filled, isTooSoon, kept, openCalled, openOver, openId, openRow } from './opening.js';
import { put, draftOf, focus, isAlive, noRoomFor, restingOf, toast, want, fill, addTo } from './step.js';
import { sorted, waitingOf } from './waits.js';
import { isFinal } from './question.js';
import { isMoment } from './shape.js';
import { canStop } from './became.js';
import { own } from '../../shared/both/own.js';

/** The page as it opens, before anything came. What this device kept is handed in. */
export const begin = ({ device, zone, at, address = null, drafts = {}, sending = [], stopping = {}, saw = {}, hadLead = false, hadAgents = false, offered = false, stayed = false, homeFirst = false }) => ({
  device, zone, at, address, drafts, saw, hadLead, hadAgents, offered, stayed,
  /** `glass`: how the window of this device stands; with agents the page may arrange itself otherwise. */
  glass: device, wide: device === 'computer', narrow: false, openedAt: at, agent: null, unsaying: {}, agentsNone: null,
  /** This is an iPhone, the page is not on its Home Screen, and nobody has said to go on without it. */
  homeFirst: homeFirst && !stayed,
  /** What was sent, once the desk has told it, and which of it is open. */
  sent: null, letter: null,
  given: null, desk: 'answers', network: true, heard: null,
  place: 'home', alarm: null, open: null, list: false, sheet: false, asksWhen: false, mark: null,
  files: {}, tooMuch: {}, about: {}, ticks: {}, folds: {}, fits: {}, below: {}, read: {}, fetched: {}, hidden: {}, ahead: 0, stopping,
  /** Of what was on its way when the page closed nobody knows whether it arrived. */
  sending: sending.map((one) => one.state === 'sending' ? { ...one, state: 'unknown' } : one),
  computers: null, steering: {}, asksMode: null, asksDays: false, asksFirst: null, setting: null, oneByOne: false, viewer: null, toast: null, notice: null, called: null, linked: null, missing: null, woke: false, shownAt: -Infinity, topAt: null, pickedAt: -Infinity, endAt: -Infinity,
});

const back = (state) => ({ ...state, place: 'home', open: state.device === 'phone' ? null : state.open });
const PLACES = ['home', 'more', 'computers', 'answers', 'messages', 'coordinator', 'sent'];
const step = (state, by) => {
  const rows = waitingOf(state);
  if (!rows.length || !state.open) return state;
  const now = rows.findIndex(({ id }) => id === state.open.id);
  return openRow(state, rows[(Math.max(now, by < 0 ? 0 : -1) + by + rows.length) % rows.length]);
};

const ACTS = {
  ...answering.acts, ...talking.acts, ...computers.acts, ...alarms.acts, ...talks.acts, ...sent.acts,
  open: (state, id) => openId(state.device === 'phone' ? { ...state, place: 'home' } : state, id),
  close: (state) => ({ ...state, open: null, list: false }),
  list: (state) => ({ ...state, list: true }),
  unlist: (state) => ({ ...state, list: false }),
  step: (state, by) => step(state, Number(by)),
  go: (state, place) => PLACES.includes(place) && computers.isThere(state, place) ? computers.asks({ ...state, place, asksMode: null, asksDays: false, asksFirst: null, setting: null, drafts: ['find', ...Object.values(computers.FIELDS)].reduce((drafts, field) => put(drafts, field), state.drafts), open: state.device === 'phone' ? null : state.open }) : state,
  sheet: (state) => ({ ...state, sheet: !state.sheet }),
  fold: (state, name) => { const { id } = state.open; const was = own(state.folds, id) ?? {}; return { ...state, folds: { ...state.folds, [id]: { ...was, [name]: own(was, name) !== true } } }; },
  'read-on': (state, what) => want(state, { want: 'read-on', what }),
  news: (state, id) => {
    const one = state.given?.news.find((entry) => entry.id === id);
    if (!one) return state;
    const read = answering.seenIt({ ...back(state), list: false }, one);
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
  'stay-here': (state) => ({ ...state, homeFirst: false, stayed: true }),
};
/** What stands under the end of a text moves when the end was reached, and other buttons stand there once a question has ended, so for half a second no touch in the question counts. */
const MOVED_MS = 500;
/** So long a phone may take from an event until its drawing begins to wait. */
const DRAWS_MS = 250;
const IN_QUESTION = ['pick', 'agree', 'send', 'when', 'put-off', 'sheet', 'remark', 'read-on', 'keep', 'fold', 'look', 'fetch', 'tick', 'show-new', 'anyway', 'words-on', 'close-ended', 'stand-by'];
const LEAVES = ['change', 'open-again', 'open', 'bring-back', 'fill-about'];
/** What gives an answer or words away. */
const GIVES = ['pick', 'agree', 'send', 'to-coordinator'];
function press(state, { act, value }) {
  if (state.woke && isAlive(state) && GIVES.includes(act)) return state;
  if (!Object.hasOwn(ACTS, act) || restingOf(state).includes(act)) return state;
  if (IN_QUESTION.includes(act) && value !== 'say' && state.at - state.endAt < MOVED_MS) return state;
  /** Whoever has gone on by themselves is not taken anywhere afterwards. */
  /** What opens a question or writes of one leaves Your answers. */
  const left = state.place === 'answers' && LEAVES.includes(act) ? { ...state, place: 'home' } : state;
  return ACTS[act]({ ...talks.unlinked(left), called: null }, value);
}

/** A letter only marks an answer that can be taken back, and Enter sends it. Whatever is typed after it goes into the field, the letter too, so nobody answers by writing. */
function typed(state, { key, onButton }) {
  const row = answerable(state);
  if (!row || (key === ' ' && onButton && state.mark === null)) return state;
  const n = 'ABCD'.indexOf(key.toUpperCase()) + 1;
  const text = draftOf(state, row.id);
  if (n > 0 && state.mark === null && isAlive(state) && text.trim() === '' && row.item.kind === 'decision' && !isFinal(row.item) && row.item.shown.options[n - 1]) return { ...state, mark: { n, key } };
  return focus({ ...fill(state, row.id, `${text}${state.mark?.key ?? ''}${key}`), mark: null }, row.id);
}
function pressedKey(state, event) {
  const { key, field = null, shift = false, meta = false } = event;
  if (field !== null) {
    if (key === 'Escape') return want(state, { want: 'blur' });
    if (key !== 'Enter' || shift) return state;
    if (field === 'find' || field === 'find-sent') return want(state, { want: 'blur' });
    if (Object.values(computers.FIELDS).includes(field)) return press(state, { act: 'setting-save', value: null });
    return press(state, { act: 'send', value: field });
  }
  if (state.viewer) return key === 'Escape' ? { ...state, viewer: null } : state;
  if (key === 'Escape' && state.linked !== null) return talks.unlinked(state);
  if (meta || state.homeFirst) return state;
  if (state.mark !== null && key === 'Enter') return isTooSoon(state) ? state : press({ ...state, mark: null }, { act: 'pick', value: state.mark.n });
  if (state.mark !== null && key === 'Escape') return { ...state, mark: null };
  if ([...key].length === 1) return typed(state, event);
  if (key === 'ArrowRight' || key === 'ArrowLeft') return state.open && !state.list ? step(state, key === 'ArrowRight' ? 1 : -1) : state;
  if (key !== 'Escape') return state;
  if (state.list) return { ...state, list: false };
  if (state.place !== 'home') return ACTS.go(state, state.place === 'alarm' ? 'messages' : state.place === 'letter' ? 'sent' : state.place === 'sent' && !talks.agentsOn(state) ? 'more' : 'home');
  if (state.agent && !state.open) return { ...state, agent: null };
  return state.device === 'phone' ? ACTS.close(state) : state;
}

/** So much the clock of this device is ahead of that of the desk. */
const aheadOf = (state, raw) => isMoment(raw.at) ? state.at - Date.parse(raw.at) : 0;
/** The desk speaks, so what waited for it goes out now, also what was written down while the page was closed, and once more what nobody knows of. */
const heardOf = (state) => state.given.full === true ? state : state.sending.filter((one) => ['here', 'unknown'].includes(one.state) || one.noRoom === true).reduce(answering.goOut, answering.sendStops(state));

/** With agents what was said to an answer stands under Your answers, so a call for it leads there. */
function openReplied(state, item) {
  /** Where nothing is left to answer, the call opens the question with its end. */
  if (!talks.agentsOn(state) || !state.given.log.some((one) => one.kind === 'answer' && one.item === item && one.replies?.length > 0 && !one.over)) return null;
  return { ...state, place: 'answers', open: null, agent: null, list: false, sheet: false, viewer: null };
}
/** What a notification was about: a question, or a line above the talk. A question that has ended opens with its end, once the desk has been asked about it by name. */
function touched(state) {
  const { called, given: now } = state;
  if (called === null || now === null) return state;
  const next = { ...state, called: null };
  const talk = /^talk \S+ (\[.*\])$/.exec(called);
  if (talk) { const [on, thread] = JSON.parse(talk[1]); return talks.openAgent(next, { on, thread }); }
  return openCalled(next, called) ?? openReplied(next, called) ?? (now.news.some(({ id }) => id === called) ? ACTS.news(next, called) : now.alarms.some(({ id }) => id === called) ? alarms.openAlarm(next, called) : openOver(next, called) ?? state);
}

/** The desk was asked about the question of a link or a notification, and has none of that number. */
const isNowhere = ({ called, given: now }) => called !== null && /^\d+$/.test(called) && now !== null && now.waits !== null && !now.waits.some(({ item }) => item === called);

/** What the desk says lies beside what stands here. Whatever it has taken over is no longer this device's. */
function given(state, { given: raw, about }) {
  const now = sorted(raw, state.at);
  const has = new Set(now.log.map(({ id }) => id));
  const known = new Set([...has, ...now.news.map(({ id }) => id), ...alarms.readNames(now.alarms)]);
  const next = {
    ...state, given: now, sent: now.sent ?? state.sent, heard: state.at, desk: 'answers', woke: false, ahead: aheadOf(state, raw),
    sending: state.sending.filter(({ id }) => !has.has(id) && !now.agent?.entries.some((one) => one.id === id)),
    hidden: Object.fromEntries(Object.entries(state.hidden).filter(([id]) => known.has(id))),
  };
  const stops = Object.entries(next.stopping).filter(([id]) => { const one = answering.answerOf(next, id); return one !== null && canStop(one, { at: state.at }); });
  const sorts = (now.computers ? (one) => one : computers.gone)(heardOf({ ...next, stopping: Object.fromEntries(stops) }));
  const came = talks.follows(touched(kept(alarms.stays(talks.heardAgents(sorts)))));
  if (about !== undefined && about !== came.called) return came;
  /** The desk was asked about this name and told of nothing that bears it, so nothing opens later under it. */
  return isNowhere(came) ? talks.missing(came, 'question') : { ...came, called: null };
}
/** A call was lost on the way, and nobody knows whether it did its work. The same is sent until somebody says. */
function cut(state, { id }) {
  const one = state.sending.find((entry) => entry.id === id);
  if (one) return { ...state, sending: state.sending.map((entry) => entry === one ? { ...one, state: 'unknown' } : entry) };
  if (own(state.stopping, id)) return { ...state, stopping: { ...state.stopping, [id]: 'waits' } };
  return toast({ ...state, hidden: alarms.unread(put(state.hidden, id), id) }, 'cannotTell');
}

/** The desk answers and has no room, so it wrote nothing down. An answer waits here and goes there again at the next ordinary look, and whatever has no place here did not happen. */
function noRoom(state, { id }) {
  if (own(state.stopping, id)) return cut(state, { id });
  if (!state.sending.some((entry) => entry.id === id)) return refused(state, { id });
  return { ...state, sending: state.sending.map((entry) => entry.id === id ? { ...entry, state: 'here', noRoom: true } : entry) };
}

/** The desk will not have it, and has written nothing down. An answer stands there with the reason, and everything else did not happen. */
function refused(before, { id, code }) {
  const state = own(before.unsaying, id) ? { ...before, unsaying: put(before.unsaying, id) } : before;
  const one = state.sending.find((entry) => entry.id === id);
  if (one) return { ...state, sending: state.sending.map((entry) => entry === one ? { ...one, state: 'refused', code } : entry) };
  /** "Nothing more to say" came after a later answer. The question opens with its end once the desk has been asked about it. */
  const late = code === 'answered' ? answering.answerOf(state, id) : null;
  if (late) return { ...state, called: answering.rowIdOf(late) };
  return toast({ ...state, hidden: alarms.unread(put(state.hidden, id), id) }, 'notSent');
}

const EVENTS = {
  ...computers.events, given, press,
  key: pressedKey,
  write: (state, { field, text }) => ({ ...fill(state, field, text), mark: null }),
  file: (state, { field, file }) => noRoomFor(state, file.bytes) ? { ...state, tooMuch: { ...state.tooMuch, [field]: file.bytes } } : { ...state, files: { ...state.files, [field]: [...own(state.files, field) ?? [], file] }, tooMuch: put(state.tooMuch, field) },
  tick: (state) => state,
  silent: (state) => ({ ...state, desk: 'silent', mark: null }),
  network: (state, { there }) => {
    const next = { ...state, network: there === true };
    return next.network ? state.sending.filter((one) => ['here', 'unknown'].includes(one.state)).reduce(answering.goOut, answering.sendStops(next)) : { ...next, mark: null };
  },
  /** What this browser has for being called: what it can do, the sum of the place that it gave out, and the service there. */
  notice: (state, { is, sum, service = null }) => ({ ...state, notice: { is, sum, service } }),
  /** The switch was touched, and nothing came of it. */
  'not-switched': (state, { why }) => toast(state, why),
  /** The desk has taken words to a thread. They stand in the talk with it, which may not be open. */
  taken: (state, { id }) => ({ ...state, sending: state.sending.filter((one) => one.id !== id) }),
  /** Somebody touched a notification. What the person was writing stays where it is. */
  called: (before, { item, unheard = false }) => {
    const state = talks.unlinked(before);
    if (item === '#sent') return ACTS.go({ ...state, called: null }, 'sent');
    if (item.startsWith('#agent/')) return talks.linkedTo(state, item);
    const next = touched({ ...state, called: item });
    /** It stays wanted only until the desk has been heard about it. */
    if (unheard || state.given === null) return next;
    return isNowhere(next) ? talks.missing(next, 'question') : { ...next, called: null };
  },
  cut, refused, 'no-room': noRoom,
  'took-back': (state, { id }) => {
    const words = own(state.unsaying, id);
    return words ? focus(addTo({ ...state, unsaying: put(state.unsaying, id), sending: state.sending.filter((one) => one.id !== id) }, words.field, words.text, words.files), words.field) : state;
  },
  /** The page comes back into sight. What stands on it may be old, so nothing is given before the desk has spoken. */
  woke: (state) => ({ ...state, woke: true }),
  /** The window became narrow or wide, so everything stands elsewhere and is measured anew. */
  places: (state, { device, wide = device === 'computer', narrow = false }) => device === state.glass ? { ...state, wide, narrow } : { ...state, glass: device, wide, narrow, device, fits: {}, below: {}, sheet: false },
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
    const setting = state.setting?.asking ? { ...state.setting, askedAt: seenAt(state.setting.askedAt) } : state.setting;
    return { ...state, setting, shownAt: seenAt(state.shownAt), pickedAt: seenAt(state.pickedAt), endAt: seenAt(state.endAt) };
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
  return state.toast && state.toast.until <= state.at ? { ...state, toast: null } : state;
}

/** The clock of the device went back by so much. Whatever is measured on it goes back too, or the buttons would rest until it had caught up. */
function wentBack(state, by) {
  const back = (moment) => moment === null ? null : moment - by;
  return {
    ...state, ahead: state.ahead - by, heard: back(state.heard), shownAt: back(state.shownAt), pickedAt: back(state.pickedAt), endAt: back(state.endAt),
    setting: state.setting?.asking ? { ...state.setting, askedAt: back(state.setting.askedAt) } : state.setting,
    toast: state.toast && { ...state.toast, until: back(state.toast.until) }, computers: state.computers && { ...state.computers, heard: back(state.computers.heard) },
  };
}

/** One event in; the next state and what the page wants come out. */
export function next(before, event) {
  const state = passed({ ...event.at < before.at ? wentBack(before, before.at - event.at) : before, at: event.at, wants: [] });
  const { wants, ...after } = filled(talks.arranged(Object.hasOwn(EVENTS, event.what) ? EVENTS[event.what](state, event) : state));
  return { state: after, wants };
}
