import { apartOf, hoursOf, idOf, rowsOf } from './waits.js';
import { answerable, isFinal, isTooSoon, openId, openNext, openRow } from './opening.js';
import { touched, written } from './question.js';
import { addTo, askFinger, askPresent, clear, draftOf, focus, isAlive, isLed, isPresent, isTalkLost, put, send, toast, want, fill } from './step.js';
import { answersOf } from '../../shared/both/answers.js';
import { own } from '../../shared/both/own.js';

/** What the person took back or opened is out of sight for as long as it stands where it stood then. An answer that has arrived meanwhile shows again. */
const isHidden = (state, one) => Object.hasOwn(state.hidden, one.id) && state.hidden[one.id] === (one.state ?? null);
export const hide = (state, one) => ({ ...state, hidden: { ...state.hidden, [one.id]: one.state ?? null } });

/** All answers and words that this page can tell about: those that the desk has, and those still on this device. One that is to take the place of another stands there alone. */
export const entriesOf = (state) => {
  const mine = new Set(state.sending.flatMap(({ id, instead = null }) => [id, instead]));
  return [...(state.given?.log ?? []).filter(({ id }) => !mine.has(id)), ...state.sending].filter((one) => !isHidden(state, one));
};
export const answerOf = (state, id) => entriesOf(state).find((one) => one.id === id && one.kind === 'answer') ?? null;
export const rowIdOf = ({ question }) => idOf(question);

/** The last answer to a question, when its key was removed before it went out. */
export function cutOffOf(state, row) {
  const last = entriesOf(state).findLast((one) => one.kind === 'answer' && one.question && rowIdOf(one) === row) ?? null;
  return last?.state === 'refused' && last.code === 'key-ended' && last.key ? last : null;
}

/** Takes an answer to the desk, or keeps it here until there is a network. */
export const goOut = (state, entry) => {
  const out = { ...entry, noRoom: false, state: state.network === true ? 'sending' : 'here' };
  const next = { ...state, sending: [...state.sending.filter(({ id }) => id !== entry.id), out] };
  if (state.network !== true) return next;
  if (entry.kind === 'mine') return send(next, { do: 'say', id: entry.id, text: entry.text, files: entry.files });
  const { id, item, print, pick, words, files, about, instead } = entry;
  return send(next, { do: 'answer', id, item, print, pick, words, files, about, instead });
};

function answer(state, { row, pick, words, files, about, entry }) {
  const { item } = row;
  /** Where its agent answered beside the question, the new answer takes the place of the one before too. */
  const takes = entry ?? entriesOf(state).findLast((one) => one.kind === 'answer' && rowIdOf(one) === row.id && one.question.print === item.print && one.state === 'arrived' && one.replies?.length > 0)?.id ?? null;
  const was = takes === null ? null : answerOf(state, takes);
  const out = {
    kind: 'answer', id: `${row.id} at ${state.at}`, row: row.id, project: item.project, item: item.item, print: item.print, question: item, pick, words: words === '' ? null : words, files, about,
    at: new Date(state.at).toISOString(), signed: true, instead: takes, before: was && { pick: was.pick, words: was.words, at: was.at, signed: was.signed },
  };
  const left = { ...clear(state, row.id), pickedAt: state.at, topAt: state.at };
  return openNext(goOut(left, out));
}

export const afterFinger = { answer };

/** An answer by touch, by a letter or in words. Asks for the finger where the question or the time that passed wants one. */
function give(state, { pick, words, finger }) {
  const row = state.open;
  const then = { do: 'answer', row, pick, words, files: own(state.files, row.id) ?? [], about: own(state.about, row.id) ?? null, entry: row.entry };
  const tried = { ...state, pickedAt: state.at };
  if (finger !== null) return askFinger(tried, finger, then);
  return isPresent(state) ? answer(tried, then) : askPresent(tried, then);
}

function pick(state, n) {
  const row = answerable(state);
  if (!row || !isAlive(state) || isTooSoon(state) || !answersOf(row.item)[n - 1]) return state;
  return give(state, touched(row.item, n, draftOf(state, row.id)));
}

/** The words in the field of the open question, with files or without. */
export function sendWords(state) {
  const row = answerable(state);
  const text = row ? draftOf(state, row.id) : '';
  if (!row || (text.trim() === '' && !(own(state.files, row.id) ?? []).length)) return state;
  const said = written(row.item, text);
  if (said.pick !== null && !isAlive(state)) return state;
  return give(state, said);
}

export function putOff(state, row, until) {
  const next = send(state, { do: 'put-off', item: row.item.item, until });
  /** Until the desk has said it back, the question does not stand open again. */
  const waits = state.given.waits.map((item) => idOf(item) === row.id ? { ...item, now: { ...item.now, later: { person: null, until } } } : item);
  return openNext({ ...next, topAt: state.at, given: { ...state.given, waits } });
}

/** The words of an answer in its field, behind the letter that it had. */
function refill(state, entry) {
  const letter = entry.pick !== null && entry.question.kind === 'decision' && !isFinal(entry.question) ? `${'ABCD'[entry.pick - 1]}, ` : '';
  return entry.words === null ? state : fill(state, rowIdOf(entry), `${letter}${entry.words}`);
}
/** Opens a question again with the words that went back into its field. */
function reopen(state, entry) {
  const id = rowIdOf(entry);
  const back = refill(state, entry);
  return openRow({ ...back, files: put(back.files, id, entry.files.length ? entry.files : undefined) }, { id, item: entry.question }, { from: entry.id });
}

/** What it was to take the place of stands there again by itself. */
const undo = (state, id) => {
  const entry = answerOf(state, id);
  if (!entry) return state;
  const left = send(hide(state, entry), { do: 'take-back', id });
  return entry.before ? left : reopen(left, entry);
};
/** The same while it lies only here. */
const unsend = (state, id) => {
  const entry = state.sending.find((one) => one.id === id && one.state === 'here');
  if (!entry) return state;
  const left = toast({ ...state, sending: state.sending.filter((one) => one !== entry) }, 'takenBack');
  return entry.before ? left : reopen(left, entry);
};

/** To stop what cannot be undone is never lost: without the desk it waits here, and says so. */
export function sendStops(state) {
  if (!isAlive(state)) return state;
  const waits = Object.keys(state.stopping).filter((id) => own(state.stopping, id) === 'waits');
  return waits.reduce((next, id) => send({ ...next, stopping: { ...next.stopping, [id]: 'sent' } }, { do: 'take-back', id }), state);
}

/** Whether the coordinator hears of this question. It belongs to the area of the page and hears nothing of another one. */
export const hasLead = (state, item) => isLed(state) && !isTalkLost(state) && apartOf(state, item) === null;
/** The words that begin a message to the coordinator are a sentence, so whoever runs the page writes them into the field, behind what stands there. */
const sayAbout = (state, { shown }, words) => focus(want({ ...state, place: 'home', list: false }, { want: 'about', title: shown.text, words, before: draftOf(state, 'say') }), 'say');
/** Without the desk it stays unread. */
export const seenIt = (state, one) => isAlive(state) ? send(hide(state, one), { do: 'opened', id: one.id }) : state;

export const acts = {
  pick: (state, n) => pick(state, Number(n)),
  sign: (state) => { const row = answerable(state); return row ? pick(state, answersOf(row.item).findIndex(({ code }) => code === 'approve') + 1) : state; },
  undo, unsend,
  change: (state, id) => { const entry = answerOf(state, id); return entry ? openRow(state, { id: rowIdOf(entry), item: entry.question }, { entry: id }) : state; },
  keep: (state) => openNext(state),
  /** A finger is not needed to stop. */
  stop: (state, id) => sendStops({ ...state, stopping: { ...state.stopping, [id]: 'waits' } }),
  'open-again': (state, id) => {
    const entry = answerOf(state, id);
    if (!entry) return state;
    const words = entry.words === null || draftOf(state, rowIdOf(entry)) !== '' ? state : fill(state, rowIdOf(entry), entry.words);
    const isSending = state.sending.some((one) => one.id === id);
    return openId(isSending ? { ...words, sending: state.sending.filter((one) => one.id !== id) } : seenIt(words, entry), rowIdOf(entry));
  },
  'take-over': (state, id) => { const entry = cutOffOf(state, id); return entry && answerable(state)?.id === id && draftOf(state, id).trim() === '' ? focus(refill(state, entry), id) : state; },
  'fill-about': (state, id) => { const entry = answerOf(state, id); return entry && hasLead(state, entry.question) ? sayAbout({ ...state, open: state.device === 'phone' ? null : state.open }, entry.question, '') : state; },
  /** For one of the agents that work in the area of this question. */
  'copy-for-area': (state, id) => { const entry = answerOf(state, id); return entry ? toast(want(state, { want: 'copy', text: `front-desk show ${entry.item}` }), 'copiedForArea', { area: entry.question.area }) : state; },
  signed: (state, id) => ({ ...state, viewer: { signed: id } }),
  remark: (state, n) => { const row = answerable(state); if (!row) return state; const was = own(state.about, row.id); return focus({ ...state, about: put(state.about, row.id, was === Number(n) ? undefined : Number(n)) }, row.id); },
  when: (state) => ({ ...state, asksWhen: !state.asksWhen }),
  'put-off': (state, name) => { const row = answerable(state); const until = name === 'computer' ? name : own(hoursOf(state), name); return row && isAlive(state) && until ? putOff(state, row, until) : state; },
  'bring-back': (state, id) => {
    const entry = entriesOf(state).find((one) => one.id === id);
    const row = entry && rowsOf(state).find((one) => one.item.item === entry.item);
    if (!row) return state;
    const back = { ...row, item: { ...row.item, now: { ...row.item.now, later: null } } };
    const waits = state.given.waits.map((item) => idOf(item) === row.id ? back.item : item);
    return openRow({ ...send(hide(state, entry), { do: 'bring-back', item: entry.item }), given: { ...state.given, waits } }, back);
  },
  tick: (state, n) => { const row = answerable(state); if (!row) return state; const had = own(state.ticks, row.id) ?? []; return { ...state, ticks: { ...state.ticks, [row.id]: had.includes(Number(n)) ? had.filter((one) => one !== Number(n)) : [...had, Number(n)] } }; },
  'show-new': (state) => openId(state, state.open?.id),
  /** The coordinator had closed it with an earlier answer, and this person wants to say something else. */
  anyway: (state) => state.open?.end?.why === 'answered-before' ? { ...state, open: { ...state.open, end: null, anyway: true }, endAt: state.at } : state,
  'close-ended': (state) => state.open ? openNext(clear(state, state.open.id)) : state,
  'words-on': (state) => {
    if (!state.open) return state;
    const words = draftOf(state, state.open.id);
    const { id, item } = state.open;
    if (!hasLead(state, item)) return toast(want(state, { want: 'copy', text: words }), 'copied');
    const files = own(state.files, id) ?? [];
    const next = openNext(clear(state, id));
    return sayAbout(addTo(next, 'say', '', files), item, words);
  },
};
