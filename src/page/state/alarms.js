import { hide } from './answering.js';
import { apartOf } from './waits.js';
import { deskHour, draftOf, focus, isAlive, isLed, put, send, toast, want } from './step.js';

/** Something that is broken, or was. It is no question, and no number counts it. */

/** What was read is this alarm as it stands now: once it is over, there is something new to read. */
const newsOf = ({ id, over }) => ['read', id, over === null ? 'broken' : 'over'].join(' ');
/** The desk did not write down that it was read, so it stands as unread again. */
export const unread = (hidden, id) => [null, ''].reduce((left, over) => put(left, newsOf({ id, over })), hidden);
export const alarmsOf = ({ given }) => given?.alarms ?? [];
const alarmOf = (state, id) => alarmsOf(state).find((one) => one.id === id) ?? null;
export const isUnread = (state, one) => one.opened === null && !Object.hasOwn(state.hidden, newsOf(one));
/** The names under which this page may have written down that something was read. */
export const readNames = (alarms) => alarms.map(newsOf);
/** One that the desk does not have any more cannot stay open. */
export const stays = (state) => state.place === 'alarm' && alarmOf(state, state.alarm) === null ? { ...state, place: 'messages' } : state;

const DAY_MS = 24 * 3_600_000;
/** Its first line says what happened, and the rest stands as it came. */
export function alarmSeen(state, one) {
  const [title = '', ...rest] = one.text.trim().split('\n');
  const { id, from, since, over } = one;
  const fresh = isUnread(state, one);
  return { id, title, text: rest.join('\n').trim(), area: apartOf(state, one), from, since, over, opened: fresh ? null : one.opened ?? new Date(deskHour(state)).toISOString(), unread: fresh };
}
export const messagesSeen = (state) => ({ rows: alarmsOf(state).map((one) => alarmSeen(state, one)) });
export const messagesBrief = (state) => ({ unread: alarmsOf(state).filter((one) => isUnread(state, one)).length, any: alarmsOf(state).length > 0 });
/** The one line above the talk, for all that nobody has opened yet. */
export function stripSeen(state) {
  const unread = alarmsOf(state).filter((one) => isUnread(state, one)).map((one) => alarmSeen(state, one));
  return unread.length === 0 ? null : { all: unread, bad: unread.some(({ over }) => over === null) };
}
export function openedAlarm(state) {
  const one = alarmOf(state, state.alarm);
  return one && { ...alarmSeen(state, one), tells: isLed(state) && apartOf(state, one) === null, old: one.over === null && deskHour(state) - Date.parse(one.since) >= DAY_MS };
}

/** Opening it says so to the desk, so that no other device calls for it any more. Without the desk it stays unread. */
export function openAlarm(state, id) {
  const one = alarmOf(state, id);
  if (!one) return state;
  const next = { ...state, place: 'alarm', alarm: id, list: false, open: state.device === 'phone' ? null : state.open };
  return isAlive(state) && isUnread(state, one) ? send(hide(next, { id: newsOf(one) }), { do: 'opened', id }) : next;
}
export const acts = {
  alarm: openAlarm,
  /** The words stand in the field, ready to be sent, so nothing goes out by this touch. */
  'tell-alarm': (state, id) => {
    const one = alarmOf(state, id);
    if (!one || !isLed(state) || apartOf(state, one) !== null) return state;
    const { title, from, since } = alarmSeen(state, one);
    return focus(want({ ...state, place: state.given?.agents || state.hadAgents ? 'coordinator' : 'home', open: state.device === 'phone' ? null : state.open }, { want: 'tell-alarm', title, from, since, before: draftOf(state, 'say') }), 'say');
  },
  'copy-alarm': (state, id) => {
    const one = alarmOf(state, id);
    if (!one) return state;
    const area = apartOf(state, one);
    return toast(want(state, { want: 'copy', text: [one.text.trim(), [one.from, one.since].join(', ')].join('\n\n') }), ...area === null ? ['copiedForAgent'] : ['copiedForArea', { area }]);
  },
};
