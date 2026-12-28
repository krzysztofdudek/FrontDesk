import { own } from '../../shared/both/own.js';
/** What every move of the page is made of. A move takes the state and gives the next one. */

/** Asks for something that the page cannot do by itself. Whoever runs the page does it and tells what came of it. */
export const want = (state, ...more) => ({ ...state, wants: [...state.wants, ...more] });
/** Hands something to the desk. */
export const send = (state, what) => want(state, { want: 'send', what });
export const focus = (state, field) => want(state, { want: 'focus', field });

export const TOAST_MS = 2600;
export const toast = (state, name, values = {}) => ({ ...state, toast: { name, values, until: state.at + TOAST_MS } });

/** One entry of a list by its name, changed or, with undefined, taken away. */
export function put(list, name, value) {
  const { [name]: _before, ...rest } = list;
  return value === undefined ? rest : { ...rest, [name]: value };
}
export const draftOf = ({ drafts }, field) => own(drafts, field) ?? '';
export const fill = (state, field, text) => ({ ...state, drafts: put(state.drafts, field, text === '' ? undefined : text) });
/** Puts words and files into a field behind those that stand there already. */
export function addTo(state, field, text, files = []) {
  const has = draftOf(state, field);
  const next = text.trim() === '' || has.includes(text) ? state : fill(state, field, has.trim() === '' ? text : `${has}\n${text}`);
  return files.length ? { ...next, files: put(next.files, field, [...own(next.files, field) ?? [], ...files]) } : next;
}
/** What stood in a field has gone out, or came to nothing by the person's own word. */
export const clear = (state, field) => ({ ...state, drafts: put(state.drafts, field), files: put(state.files, field), about: put(state.about, field), tooMuch: put(state.tooMuch, field) });

const together = (files) => [...new Map(files.map(({ sha256, bytes }) => [sha256, bytes])).values()].reduce((sum, bytes) => sum + bytes, 0);
/** Why a file of this size has no room, or null: `disk` for everybody, `own` when this person's files wait to be handed over. What is written here and not sent counts too. */
export function noRoomFor({ given, files, sending }, bytes) {
  if (given?.files.short) return 'disk';
  const here = [...Object.values(files), ...sending.map((one) => one.files ?? [])].flat();
  return given && together(here) + bytes > given.files.left ? 'own' : null;
}
/** Whether the file that somebody wanted to add last still has no room. A project that takes its files makes some. */
export const noRoomIn = (state, field) => { const bytes = own(state.tooMuch, field); return bytes === undefined ? null : noRoomFor(state, bytes); };

/** The doors before which this device forgets what somebody wrote on it. */
const FORGETS = ['removed', 'taken'];
export const keepsNothing = (door) => FORGETS.includes(door?.kind);
/** The buttons that need the desk work only while it answers. */
export const isAlive = ({ network, desk }) => network === true && desk === 'answers';
/** Why it cannot be reached now, or null. */
export const awayOf = ({ network, desk, heard }) => network !== true ? { why: 'no-net', since: heard } : desk !== 'answers' ? { why: 'desk', since: heard } : null;

/** Why what is sent now stays here or gets no answer, or null. A desk without room answers, so its buttons go on working. */
export const holdsUp = (state) => awayOf(state) ?? (state.given?.full === true ? { why: 'full', since: null } : null);

/** What only the desk can do. Without it these buttons rest, because nobody could tell whether it was done. */
const NEEDS_DESK = ['undo', 'bring-back', 'fetch', 'ask-remove', 'remove-key', 'was-me', 'add-device', 'stop-adding', 'go-on', 'not-mine', 'second-key', 'no-second-key', 'notice', 'anyway', 'pause', 'resume', 'rent', 'computers-seen'];
export const restingOf = (state) => state.door || isAlive(state) ? [] : NEEDS_DESK;

/** The hour by the clock of the desk. The clock of a phone may stand elsewhere. */
export const deskHour = ({ at, ahead }) => at - ahead;

/** How long one finger opens a session. */
export const SESSION_MS = 2 * 3_600_000;
export const isPresent = ({ session, at }) => session !== null && at < session;
export const present = (state) => ({ ...state, session: state.at + SESSION_MS });

/** For these the finger opens a session. Under anything else it signs that alone. */
export const OPENS_SESSION = ['starts', 'present'];
/** Asks for the finger, once at a time. `then` says as data what it is for, and is done when the finger was given. */
export const askFinger = (state, why, then) => state.finger ? state : want({ ...state, finger: { why, then } }, { want: 'finger', why, for: then });
/** Opens a session where there is none. */
export const askPresent = (state, then) => askFinger(state, state.session === null ? 'starts' : 'present', then);
/** Before anything came, what this device kept from the last time says it. */
export const isLed = ({ given, hadLead }) => given === null ? hadLead === true : given.you.coordinator === true;
/** The desk cannot read the talk, so nothing written there would be kept. */
export const isTalkLost = ({ given }) => typeof given?.noTalk === 'string';
