import { answerOf } from './answering.js';
import { agentsOn, agentsSeen, talkWithSeen } from './agents.js';
import { isAlive, isLed, restingOf } from './step.js';
import { askSeen, fileSeen, listSeen } from './seen-ask.js';
import { roomSeen } from './seen-room.js';
import { bandSeen, talkSeen } from './seen-talk.js';
import { waitingOf } from './waits.js';
import { isSentPlace, sentFiles } from './sent.js';

/** A file by its sum. */
export function fileIn(state, sum) {
  const { open, given } = state;
  const items = [...open ? [open.item] : [], ...given?.waits ?? []];
  const talk = [...given?.agent?.entries ?? [], ...state.sending].flatMap(({ files }) => files ?? []);
  return [...items.flatMap(({ shown }) => shown.files), ...sentFiles(state), ...talk].find(({ sha256 }) => sha256 === sum) ?? null;
}
function viewerSeen(state) {
  const { viewer } = state;
  if (viewer === null) return null;
  if (viewer.sent !== undefined) {
    const entry = answerOf(state, viewer.sent);
    return entry && { is: 'sent', at: entry.at, agree: entry.question.shown.agree, files: entry.question.shown.files.filter(({ goes_out: goes }) => goes === true) };
  }
  const file = fileIn(state, viewer.file);
  return file ? { ...fileSeen(state, file), is: 'file' } : null;
}

/** All that stands on the screen and all that can be pressed, as data. Whatever draws it decides nothing. */
export function seen(state) {
  const { device, zone, at, given, homeFirst } = state;
  const base = { device, now: { at, zone }, resting: restingOf(state), toast: state.toast && { name: state.toast.name, values: state.toast.values } };
  /** An iPhone calls only from a page on the Home Screen, so the way there stands before all else. */
  if (homeFirst) return { ...base, homeFirst: true, waits: null };
  const rows = waitingOf(state);
  const agentsHome = agentsOn(state) && state.place === 'home';
  /** Beside what was sent, on a computer, the talk that was open stays. */
  const talking = state.agent !== null && (agentsHome || (device === 'computer' && agentsOn(state) && isSentPlace(state)));
  /** On a tablet a talk, and a text that was sent, take all. */
  const takesAll = device === 'tablet' && (talking || state.place === 'letter');
  const asks = !takesAll && (state.list || state.open !== null);
  return {
    ...base, homeFirst: false,
    /** The number beside the name of the page. Null while nobody knows. */
    waits: given === null || given.waits === null ? null : rows.length,
    hasAsk: asks, hasSome: rows.length > 0 || asks || (given?.odd.length ?? 0) > 0 || (talking && device !== 'phone'),
    agentsOn: agentsOn(state), agentsList: agentsHome ? agentsSeen(state) : null, agentTalk: talking ? talkWithSeen(state) : null,
    led: isLed(state), runs: given?.you.runs === true, owner: given?.runs ?? null, alive: isAlive(state), band: bandSeen(state),
    talk: state.place === 'coordinator' || (state.place === 'home' && !agentsHome) ? talkSeen(state) : null, room: ['home', 'coordinator'].includes(state.place) ? null : roomSeen(state),
    ask: takesAll ? { is: 'none' } : state.list ? null : askSeen(state), list: state.list ? listSeen(state, null) : null,
    next: device === 'computer' && !state.list && !talking ? listSeen(state, state.open?.id ?? null) : null,
    viewer: viewerSeen(state),
  };
}
