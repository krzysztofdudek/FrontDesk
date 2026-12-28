import { messagesBrief, messagesSeen, openedAlarm } from './alarms.js';
import { answersGiven, answersSeen } from './given-answers.js';
import { noticeSeen } from './notice.js';
import { briefOf, computersSeen } from './seen-computers.js';
import { letterSeen, sentSeen } from './sent.js';
import { agentsOn } from './agents.js';
import { entriesOf } from './answering.js';
import { entrySeen } from './seen-talk.js';
import { isLed } from './step.js';

/** With agents no talk holds the answers, so each stands here as it stood there, with what can still be done, and so does what was put off. */
function answersWithActs(state) {
  const { rows, find } = answersSeen(state);
  const entries = entriesOf(state);
  return {
    find, rows: rows.map((row) => ({ ...row, as: entrySeen(state, entries.find(({ id }) => id === row.id), false) })),
    putOff: entries.filter(({ kind }) => kind === 'put-off').toReversed().map((entry) => entrySeen(state, entry, false)),
  };
}
/** A room beside the talk: everything that is one step away from it. */
export function roomSeen(state) {
  const { given, place } = state;
  const base = { place, tabs: agentsOn(state), led: isLed(state), runs: given?.you.runs === true, owner: given?.runs ?? null };
  if (place === 'missing') return { ...base, what: state.missing };
  if (given === null) return { ...base, loading: true };
  if (place === 'answers') return { ...base, ...agentsOn(state) ? answersWithActs(state) : answersSeen(state) };
  if (place === 'sent') return { ...base, ...sentSeen(state) };
  if (place === 'letter') return { ...base, ...letterSeen(state) };
  if (place === 'messages') return { ...base, ...messagesSeen(state) };
  if (place === 'alarm') return { ...base, alarm: openedAlarm(state) };
  if (place === 'computers') return { ...base, ...computersSeen(state) };
  return { ...base, last: answersGiven(state)[0]?.title ?? null, messages: base.runs ? messagesBrief(state) : null, computers: briefOf(state), notice: noticeSeen(state) };
}
