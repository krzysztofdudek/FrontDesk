import { answerOf } from './answering.js';
import { digitsSeen } from './first-key.js';
import { isAlive, isLed, restingOf } from './step.js';
import { askSeen, fileSeen, listSeen } from './seen-ask.js';
import { roomSeen } from './seen-room.js';
import { bandSeen, talkSeen } from './seen-talk.js';
import { waitingOf } from './waits.js';

/** A file by its sum. */
export function fileIn({ open, given }, sum) {
  const items = [...open ? [open.item] : [], ...given?.waits ?? []];
  return items.flatMap(({ shown }) => shown.files).find(({ sha256 }) => sha256 === sum) ?? null;
}
function viewerSeen(state) {
  const { viewer } = state;
  if (viewer === null) return null;
  if (viewer.signed !== undefined) {
    const entry = answerOf(state, viewer.signed);
    return entry && { is: 'signed', at: entry.at, agree: entry.question.shown.agree, files: entry.question.shown.files.filter(({ goes_out: goes }) => goes === true) };
  }
  const file = fileIn(state, viewer.file);
  return file ? { ...fileSeen(state, file), is: 'file' } : null;
}

const HOST_ALONE = 'localhost';
/** What stands before whoever is not in. Whoever has touched their key already, or typed their digits, is past the way to the Home Screen. */
function doorSeen(state) {
  const { door, homeFirst, makes, address } = state;
  if (makes === 'no-site') return { kind: makes, address };
  const begins = door.kind === 'digits' ? door.person === null : door.kind === 'stranger' && !door.again;
  const stands = !begins ? door.kind : homeFirst ? 'home-first' : makes === 'none' ? 'no-key' : door.kind;
  if (stands === 'no-key') return { kind: stands, back: makes === 'no-lock', address: `http${address?.split(':')[0] === HOST_ALONE ? '' : 's'}://${address}` };
  return stands !== door.kind ? { kind: stands } : stands === 'digits' ? digitsSeen(state) : door;
}

/** All that stands on the screen and all that can be pressed, as data. Whatever draws it decides nothing. */
export function seen(state) {
  const { device, zone, at, given, door } = state;
  const base = { device, now: { at, zone }, resting: restingOf(state), finger: state.finger && { why: state.finger.why, address: given?.address ?? state.address ?? null }, toast: state.toast && { name: state.toast.name, values: state.toast.values } };
  if (door) return { ...base, door: doorSeen(state), waits: null };
  const rows = waitingOf(state);
  const asks = state.list || state.open !== null;
  return {
    ...base, door: null,
    /** The number beside the name of the page. Null while nobody knows. */
    waits: given === null || given.waits === null ? null : rows.length,
    hasAsk: asks, hasSome: rows.length > 0 || asks || (given?.odd.length ?? 0) > 0,
    led: isLed(state), runs: given?.you.runs === true, owner: given?.runs ?? null, alive: isAlive(state), band: bandSeen(state),
    talk: state.place === 'home' ? talkSeen(state) : null, room: state.place === 'home' ? null : roomSeen(state),
    ask: state.list ? null : askSeen(state), list: state.list ? listSeen(state, null) : null,
    next: device === 'computer' && !state.list ? listSeen(state, state.open?.id ?? null) : null,
    viewer: viewerSeen(state),
  };
}
