import { apartOf } from './waits.js';
import { draftOf } from './step.js';
import { fileSeen } from './seen-ask.js';
import { unseenIn } from '../../shared/both/letters.js';

/** The places of the page that show what was sent. */
export const isSentPlace = ({ place }) => place === 'sent' || place === 'letter';
export const sentFiles = ({ sent }) => (sent ?? []).flatMap((one) => one.files ?? []);

export const acts = {
  letter: (state, id) => ({ ...state, place: 'letter', letter: id, open: state.device === 'computer' ? state.open : null, viewer: null }),
};

/** As far as the agent has said: nothing stands as sent before it said so. */
const outcomeOf = ({ done, lost, begun }) => done ? { is: 'went', at: done } : lost === true ? { is: 'unknown', at: null } : { is: 'begun', at: begun };

const rowOf = (state, one) => one.unknown ? one : { ...one, area: apartOf(state, one), outcome: outcomeOf(one) };

export function sentSeen(state) {
  return { rows: state.sent === null ? null : state.sent.map((one) => rowOf(state, one)), find: draftOf(state, 'find-sent') };
}
export function letterSeen(state) {
  const one = state.sent?.find(({ id }) => id === state.letter);
  if (!one || one.unknown) return { one: null };
  const unseen = unseenIn([one.text, one.to, one.place, ...one.files.map(({ name }) => name)].join('\n'));
  return { one: { ...rowOf(state, one), unseen, files: one.files.map((file) => ({ ...fileSeen(state, file), gone: file.gone === true })) } };
}
