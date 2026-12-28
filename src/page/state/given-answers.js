import { answersOf } from '../../shared/both/answers.js';
import { entriesOf } from './answering.js';
import { draftOf } from './step.js';
import { apartOf } from './waits.js';

/** What stands as answered: whatever went out, or may have. What was taken back, refused or waits for the network is no answer yet. */
const WENT = ['sending', 'unknown', 'unsure', 'begun', 'kept', 'arrived'];
/** Everything that this person has answered, the newest first. */
export function answersGiven(state) {
  const all = entriesOf(state).filter((one) => one.kind === 'answer' && WENT.includes(one.state)).map(({ id, question, project, pick, words, at }) =>
    ({ id, area: apartOf(state, question), project, title: question.shown.text, answer: { kind: question.kind, options: answersOf(question), option: pick === null ? null : answersOf(question)[pick - 1] ?? null }, words, at }));
  return all.toSorted((one, other) => Date.parse(other.at) - Date.parse(one.at));
}
export const answersSeen = (state) => ({ rows: answersGiven(state), find: draftOf(state, 'find') });
