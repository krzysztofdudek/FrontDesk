import { digitsIn, TRIES } from './keyring.js';
import { askFinger, draftOf, fill, focus, toast, want } from './step.js';

/** So many digits the computer of the desk prints for a first key. */
export const FIRST_DIGITS = 8;
/** A device at one of these doors may bring them as soon as the desk waits for them. */
export const HAS_NO_KEY = ['stranger', 'digits', 'digits-over'];
export const mayBring = ({ door }) => HAS_NO_KEY.includes(door?.kind);
/** At this one the page asks again and again, for the computer may show new ones at any moment. */
export const waitsForNew = ({ door }) => door?.kind === 'digits-over';
const isAtDigits = ({ door }) => door?.kind === 'digits';
const over = (state) => ({ ...fill(state, 'digits', ''), door: { kind: 'digits-over' } });
/** Whether nothing of these digits is on its way, and no key was made with them. The desk may have used them already and its answer was lost, so only the same call once more can tell. */
const isIdle = ({ door }) => door.asks === false && door.made === false;

const typesThem = (state, { until, ends, left }) => ({ ...fill(state, 'digits', ''), door: { kind: 'digits', until, ends, left, asks: false, person: null, typed: null, made: false } });
/** Until when the desk waits for eight digits, or null. `ends` is that moment by the clock of this device. */
function waits(state, { until, ends, asked = false }) {
  if (state.door?.hasKey === true) return { ...state, door: { ...state.door, waiting: until === null ? null : { until, ends, left: state.door.waiting?.until === until ? state.door.waiting.left : TRIES } } };
  if (!(mayBring(state) || (asked === true && state.door?.kind === 'taken')) || (isAtDigits(state) && !isIdle(state))) return state;
  if (until === null) return asked === true || isAtDigits(state) ? over(state) : state;
  return isAtDigits(state) && state.door.until === until ? state : typesThem(state, { until, ends, left: TRIES });
}

/** What the desk said of the digits. Once they are good the key is made with a touch of its own, for a browser makes none after it has waited for an answer. */
function came(state, { came: said }) {
  if (!isAtDigits(state)) return state;
  const door = { ...state.door, asks: false };
  if (said === null) return toast({ ...state, door }, 'cannotTell');
  if (said.person) return { ...fill(state, 'digits', ''), door: { ...door, person: said.person, left: TRIES } };
  if (said.refused === 'other-digits') return said.left > 0 ? focus({ ...fill(state, 'digits', ''), door: { ...door, person: null, made: false, left: said.left } }, 'digits') : over(state);
  return said.refused ? toast({ ...state, door: { ...door, made: false } }, 'notSent') : over(state);
}

/** The key goes there with its digits. */
const brings = (state) => isAtDigits(state) ? want({ ...state, door: { ...state.door, asks: true, made: true } }, { want: 'new-key', for: 'first', digits: state.door.typed }) : toast(state, 'notSent');

export const acts = {
  'first-digits': (state) => {
    const digits = digitsIn(draftOf(state, 'digits'));
    if (state.makes !== 'yes') return { ...state, door: { kind: 'no-key' } };
    return isAtDigits(state) && state.door.person === null && state.door.asks === false && digits.length === FIRST_DIGITS ? want({ ...state, door: { ...state.door, asks: true, typed: digits } }, { want: 'first-digits', digits }) : state;
  },
  'make-first': (state) => !isAtDigits(state) || state.door.person === null || !(state.door.asks === false) ? state : state.door.made === true ? brings(state) : askFinger(state, 'keyFor', { do: 'make-first' }),
  /** Nobody runs the page, and yet somebody else may have a key that opens it. `waiting`: the digits, for the way back to them. */
  'has-key': (state) => isAtDigits(state) && isIdle(state) ? { ...fill(state, 'digits', ''), door: { kind: 'stranger', hasKey: true, waiting: { until: state.door.until, ends: state.door.ends, left: state.door.left } } } : state,
  'back-to-digits': (state) => state.door?.waiting ? focus(typesThem(state, state.door.waiting), 'digits') : state,
  'new-digits': (state) => state.door?.kind === 'taken' ? want(state, { want: 'ask-digits' }) : state,
};
export const afterFinger = { 'make-first': brings };
export const events = { 'digits-wait': waits, 'digits-came': came };

/** The minutes of the digits are over, and nobody finds a way back to them. */
export const ended = (state) => state.door?.waiting && state.at >= state.door.waiting.ends ? { ...state, door: { ...state.door, waiting: null } } : isAtDigits(state) && isIdle(state) && state.finger === null && state.at >= state.door.ends ? over(state) : state;

/** The door of the digits as it is drawn. */
export function digitsSeen(state) {
  const { door } = state;
  const typed = draftOf(state, 'digits');
  return { kind: 'digits', until: door.until, typed, left: door.left, isWrong: door.left < TRIES, isKnown: door.person !== null, rests: !(door.asks === false && (door.person !== null || digitsIn(typed).length === FIRST_DIGITS)) };
}
