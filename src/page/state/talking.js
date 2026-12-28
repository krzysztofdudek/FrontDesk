import { entriesOf, goOut, sendWords } from './answering.js';
import { seenOnly } from '../../shared/both/letters.js';
import { addTo, askPresent, clear, draftOf, focus, isPresent, put, toast, want } from './step.js';
import { own } from '../../shared/both/own.js';

/** Words with files, to the coordinator. */
const words = (state, { text, files, at }) => goOut({ ...state, topAt: state.at }, { kind: 'mine', id: `words at ${at}`, text, files, at: new Date(at).toISOString() });

/** The other area that words name, or a file that goes with them. The coordinator does not work for it. */
export function areaNamed({ given }, text, files) {
  const said = seenOnly([text, ...files.map(({ name }) => name)].join('\n')).toLowerCase();
  return given?.areas.find((name) => new RegExp(`(?<![\\p{L}\\d])${RegExp.escape(name.toLowerCase())}(?![\\p{L}\\d])`, 'u').test(said)) ?? null;
}
const toCoordinator = (state, { text, files }) => words(clear(state, 'say'), { text, files, at: state.at });
export const afterFinger = { words: toCoordinator };

const present = (state, then) => isPresent(state) ? toCoordinator(state, then) : askPresent(state, then);
const wordsIn = (state) => ({ text: draftOf(state, 'say').trim(), files: state.files.say ?? [] });
const isEmpty = ({ text, files }) => text === '' && files.length === 0;

const givenOut = (state) => { const said = wordsIn(state); return isEmpty(said) ? state : present(state, { do: 'words', ...said }); };

export const acts = {
  send: (state, field) => {
    if (field !== 'say') return sendWords(state);
    /** Until the desk has said which areas there are, nobody can tell whether the words name one. Those that do go out only with the button that says to whom. */
    const { text, files } = wordsIn(state);
    return state.given === null || areaNamed(state, text, files) !== null ? state : givenOut(state);
  },
  'to-coordinator': (state) => state.given === null ? state : givenOut(state),
  unsay: (state, id) => {
    const entry = entriesOf(state).find((one) => one.id === id);
    if (!entry) return state;
    return focus(addTo({ ...state, sending: state.sending.filter((one) => one.id !== id) }, 'say', entry.text, entry.files), 'say');
  },
  add: (state, field) => want(state, { want: 'file', field }),
  'drop-file': (state, value) => {
    const [, field, n] = /^(.*) (\d+)$/.exec(value) ?? [];
    const files = (own(state.files, field) ?? []).filter((_one, at) => at !== Number(n));
    return { ...state, files: put(state.files, field, files.length ? files : undefined) };
  },
};
