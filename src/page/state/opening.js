import { isMine, rowsOf, waitingOf } from './waits.js';
import { put } from './step.js';
import { answersOf } from '../../shared/both/answers.js';
import { own } from '../../shared/both/own.js';

/** What the person saw of a text, so that the page can tell what differs when it comes back. */
function remembered(state, { id, item }) {
  if (item.kind !== 'consent') return state.saw;
  const old = own(state.saw, id) ?? null;
  if (old?.print === item.print) return state.saw;
  return put(state.saw, id, { print: item.print, at: state.at, agree: item.shown.agree, files: item.shown.files, signs: { does: item.shown.does }, before: old && { ...old, before: null } });
}

/** Opens a question as it reads now. What stands open does not change until the person asks for it. */
export function openRow(state, row, more = {}) {
  const open = row && { id: row.id, item: row.item, entry: null, from: null, end: null, ...more };
  return { ...state, open, agent: row && state.device !== 'phone' ? null : state.agent, saw: row ? remembered(state, row) : state.saw, list: false, sheet: false, asksWhen: false, mark: null, shownAt: state.at };
}
export const openId = (state, id) => { const row = rowsOf(state).find((one) => one.id === id); return row ? openRow(state, row) : state; };
/** Opens what a notification was about, by the name that the desk gave it. Null when nothing of that name waits. */
export function openCalled(state, name) {
  const row = rowsOf(state).find(({ id }) => id === name);
  return row ? openRow({ ...state, place: 'home', viewer: null }, row) : null;
}
/** After an answer: the next question where there is room beside the talk, and the talk on a phone. */
export const openNext = (state) => openRow({ ...state, ticks: {} }, state.device === 'phone' ? null : waitingOf(state)[0] ?? null);

/** Where the talk and the question stand beside each other, one question is always open. */
export function filled(state) {
  /** While the way to the Home Screen stands there nobody sees a question, so none counts as seen. */
  if (state.device === 'phone' || state.open || state.homeFirst || !state.given || state.agent) return state;
  const [first] = waitingOf(state);
  return first ? { ...openRow(state, first), list: state.list } : state;
}

/** The end of the question that stands open, as the desk tells it. */
function endOf(state, { item }) {
  const ends = (state.given.ended ?? []).filter((one) => one.item === item.item);
  const end = ends.find(({ over, print }) => over && print === item.print) ?? ends[0];
  if (end?.why === 'answered' && end.over) return { why: end.over === 'settled' ? 'over-by-them' : 'over-by-you' };
  if (end?.why === 'settled') return { why: 'settled', quotes: end.quotes, at: end.at };
  if (end?.why === 'answered-before') return { why: 'answered-before', quotes: end.quotes ?? null, at: end.answered ?? null };
  if (end?.why === 'went-back') return { why: 'went-back' };
  if (end?.why !== 'answered') return { why: 'withdrawn', reason: end?.says ?? null, at: end?.at ?? null };
  return { why: end.device === null ? 'by-other' : 'elsewhere', person: end.person, device: end.device, answer: { kind: item.kind, options: answersOf(item), option: answersOf(item)[end.pick - 1] ?? null }, at: end.at };
}

const hasEnded = ({ given }, name) => (given.ended ?? []).some(({ item }) => item === name);
/** Opens a question that is not in the list, as the desk gave it for its name: one that had ended, or one that an answer which was not taken keeps out. Null while the desk has given neither. */
export function openOver(state, name) {
  const { over } = state.given;
  if (over?.item !== name) return null;
  const how = hasEnded(state, name) ? { end: endOf(state, { item: over }), late: true } : { aside: true };
  return openRow({ ...state, place: 'home', viewer: null }, { id: name, item: over }, how);
}

/** Lays what the desk says now beside what stands open. */
export function kept(state) {
  const { open } = state;
  if (!open || open.entry !== null || open.anyway === true) return state;
  const row = rowsOf(state).find(({ id }) => id === open.id);
  /** It waits again as it stood: the answer that ended it was taken back elsewhere, or never went out. */
  if (open.end) return row?.item.print === open.item.print ? { ...state, open: { ...open, end: null }, endAt: state.at } : state;
  if (!row) {
    if (open.from !== null) return { ...state, open: null };
    if (open.aside === true && !hasEnded(state, open.item.item)) return state;
    return { ...state, open: { ...open, end: endOf(state, open) }, mark: null, endAt: state.at };
  }
  if (row.item.print !== open.item.print) return { ...state, open: { ...open, end: { why: 'changed' } }, mark: null, endAt: state.at };
  /** Under the same print stands what the person sees, whatever came with it. */
  return { ...state, open: { ...open, item: { ...open.item, now: row.item.now, for: row.item.for }, from: null } };
}

/** The question in which somebody can write or press now, or null. */
export function answerable(state) {
  const { open } = state;
  return open && !open.end && !state.list && !state.homeFirst && isMine(state, open) ? open : null;
}

/** Half a second after a question appeared, and a little longer after an answer, no touch counts: it was meant for what stood there before. */
const [APPEARED_MS, ANSWERED_MS] = [500, 700];
export const isTooSoon = ({ at, shownAt, pickedAt }) => at - shownAt < APPEARED_MS || at - pickedAt < ANSWERED_MS;
