import { messagesBrief, messagesSeen, openedAlarm } from './alarms.js';
import { answersGiven, answersSeen } from './given-answers.js';
import { noticeSeen } from './notice.js';
import { briefOf, computersSeen } from './seen-computers.js';
import { letterSeen, sentSeen } from './sent.js';
import { agentsOn } from './agents.js';
import { isLed } from './step.js';

/** A room beside the talk: everything that is one step away from it. */
export function roomSeen(state) {
  const { given, place } = state;
  const base = { place, tabs: agentsOn(state), led: isLed(state), runs: given?.you.runs === true, owner: given?.runs ?? null };
  if (place === 'missing') return { ...base, what: state.missing };
  if (given === null) return { ...base, loading: true };
  if (place === 'answers') return { ...base, ...answersSeen(state) };
  if (place === 'sent') return { ...base, ...sentSeen(state) };
  if (place === 'letter') return { ...base, ...letterSeen(state) };
  if (place === 'messages') return { ...base, ...messagesSeen(state) };
  if (place === 'alarm') return { ...base, alarm: openedAlarm(state) };
  if (place === 'computers') return { ...base, ...computersSeen(state) };
  return { ...base, last: answersGiven(state)[0]?.title ?? null, messages: base.runs ? messagesBrief(state) : null, computers: briefOf(state), notice: noticeSeen(state) };
}
