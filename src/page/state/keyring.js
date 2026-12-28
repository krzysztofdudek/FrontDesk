import { askFinger, focus, send, toast, want } from './step.js';
import { isText } from './shape.js';

export const DIGITS = 20;
export const TRIES = 5;
export const digitsIn = (text) => text.replace(/\D/g, '');

/** Keys that count: neither ended, nor waiting for a yes or for their digits, nor of a program that only counts questions. */
const counting = ({ given }) => (given?.keys ?? []).filter((key) => key.device !== 'counter' && key.ended === null && key.why === null && key.waits !== true);
/** Nobody can lock themselves out: a key goes only while another one counts. */
export const canEnd = (state, key) => key.device === 'counter' || counting(state).some(({ id }) => id !== key.id);
/** A key that lies in one place. Of any other the page has to say that it may be on more devices. */
export const isAlone = ({ device, copies }) => device === 'usb' || device === 'counter' || copies === false;
/** Who keeps a key, when that is known and the key can be on more than one device. */
export const accountOf = (key) => isAlone(key) ? null : key.keeper;
/** One lost account must not lock a person out, so this is said as long as one keeper has them all. Of a keeper that nobody knows nothing is said. */
export function atRisk(state) {
  const keys = counting(state);
  const keeper = keys.length ? accountOf(keys[0]) : null;
  return keys.length === 1 || (keeper !== null && keys.every((key) => accountOf(key) === keeper)) ? { single: keys.length === 1, keeper } : null;
}
/** The devices that ask to be added. Somebody else may wait for one too, so not each of them has to be this person's. */
export const newKeys = ({ given }) => (given?.keys ?? []).filter(({ waits }) => waits === true);
export const newKey = (state) => newKeys(state).find(({ id }) => id === state.asks) ?? newKeys(state)[0] ?? null;
const keyOf = ({ given }, id) => given?.keys.find((key) => key.id === id) ?? null;
/** How often this person may still type digits. It does not count for the visit of the room, and the desk counts it for this device. */
export const triesOf = ({ tries }, key) => Math.min(tries.key === key?.id ? tries.left : TRIES, Number.isInteger(key?.tries) ? key.tries : TRIES);
const calm = (state) => ({ ...state, sure: null, adding: false, comparing: null, drafts: { ...state.drafts, digits: '' } });

/** What follows once the finger was given. */
export const afterFinger = {
  'end-key': (state, { id }) => {
    const key = keyOf(state, id);
    /** Until the desk has said that it ended, the key is only on its way out, that of this device too. */
    return key && canEnd(state, key) ? send({ ...state, sure: null, ending: [...state.ending, id] }, { do: 'end-key', id }) : { ...state, sure: null };
  },
  /** Only the key whose digits were compared. */
  'let-in': (state, { id }) => newKeys(state).some((key) => key.id === id) ? { ...send(calm(state), { do: 'let-in', id }), place: 'keys' } : { ...calm(state), place: 'keys' },
  'second-key': (state) => want(state, { want: 'new-key', for: 'second' }),
  vouch: (state, { key }) => toast({ ...send(state, { do: 'vouch', key }), secondOffered: true }, 'haveSecond'),
  'first-key': (state) => want(state, { want: 'new-key', for: 'device' }),
  enter: (state) => send(state, { do: 'enter' }),
};

/** A key was made, or not. The desk takes a new device only while another one waits for it, and does not say more to a stranger. A second one counts once the present one has vouched for it. */
export function made(state, { key, digits }) {
  if (state.door) return key === null ? { ...state, door: { ...state.door, early: true } } : { ...state, door: { kind: 'device', digits } };
  return key === null ? toast(state, 'notConfirmed') : askFinger(state, 'vouch', { do: 'vouch', key });
}
/** It goes from this screen alone. Another device of this person can still let it in. */
const notMine = (state) => { const key = newKey(state); const next = { ...calm(state), place: 'keys' }; return toast(key ? send(next, { do: 'not-mine', id: key.id }) : next, 'nothingLetIn'); };
/** The digits are those of this new key, or of none. They say nothing about one that came meanwhile. */
export function compared(state, { key: found }) {
  const key = newKey(state);
  const next = { ...state, comparing: null, drafts: { ...state.drafts, digits: '' } };
  if (!key || state.place !== 'compare' || state.comparing === null) return state;
  if (newKeys(state).some(({ id }) => id === found)) return askFinger({ ...state, comparing: null }, 'letIn', { do: 'let-in', id: found });
  if (isText(found) || state.comparing !== key.id) return focus(next, 'digits');
  const left = triesOf(state, key) - 1;
  const less = { ...next, tries: { key: key.id, left } };
  return left > 0 ? focus(less, 'digits') : less;
}
/** A computer by its name, or by its project where the person does not know the computers. */
export const placed = ({ on, project }) => ({ computer: on, project });
/** A key is gone once every computer that the desk hears from has confirmed it, and the desk says which ones did. */
export function confirmed(state) {
  const gone = state.ending.find((id) => keyOf(state, id) === null);
  if (gone === undefined) return state;
  const next = { ...state, ending: state.ending.filter((id) => id !== gone) };
  const key = state.given.removed.find(({ id }) => id === gone);
  return key?.confirmed.length ? toast(next, 'isRemoved', { key, confirmed: key.confirmed.map(placed) }) : next;
}

export const acts = {
  'ask-remove': (state, id) => { const key = keyOf(state, id); return key && canEnd(state, key) ? want({ ...state, sure: id }, { want: 'show', id: `key ${id}` }) : state; },
  /** The person knows the key that an ended one had let in. */
  'was-me': (state, id) => ({ ...send(state, { do: 'was-me', id }), given: { ...state.given, keys: state.given.keys.map((key) => key.id === id ? { ...key, vouched: { ...key.vouched, whose: null } } : key) } }),
  'leave-key': (state) => ({ ...state, sure: null }),
  'remove-key': (state, id) => { const key = keyOf(state, id); return key && state.sure === id && canEnd(state, key) ? askFinger(state, 'endKey', { do: 'end-key', id }) : state; },
  'add-device': (state) => state.door && state.makes !== 'yes' ? { ...state, door: { kind: 'no-key' } } : state.door ? askFinger(state, 'keyFor', { do: 'first-key' }) : send({ ...state, adding: true }, { do: 'wait-for-device' }),
  'stop-adding': (state) => send({ ...state, adding: false }, { do: 'stop-waiting' }),
  'type-digits': (state, id) => focus({ ...calm(state), asks: id, adding: state.adding, place: 'compare', open: state.device === 'phone' ? null : state.open }, 'digits'),
  'go-on': (state) => { const key = newKey(state); const digits = digitsIn(state.drafts.digits ?? ''); return key && digits.length === DIGITS && triesOf(state, key) > 0 ? want({ ...state, comparing: key.id }, { want: 'compare', digits }) : state; },
  'not-mine': notMine,
  'second-key': (state) => askFinger(state, 'secondKept', { do: 'second-key' }),
  'no-second-key': (state) => toast(send({ ...state, secondOffered: true }, { do: 'no-second-key' }), 'staysUnderMore'),
  'sign-in': (state) => state.door ? askFinger(state, 'enter', { do: 'enter' }) : state,
  'stay-here': (state) => ({ ...state, homeFirst: false }),
  'leave-door': (state) => ['device', 'no-key'].includes(state.door?.kind) ? { ...state, door: { kind: 'stranger' } } : state,
};
