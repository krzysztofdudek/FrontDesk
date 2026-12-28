import { answers } from '../../words/sentences/question.js';
import { own } from '../../shared/both/own.js';

/** The words of the page for an answer that is the same at each question of its kind. */
const ownWords = (kind, { code }) => code === undefined ? null : own(own(answers, kind) ?? {}, code) ?? null;
export const choiceOf = ({ kind }, option) => ownWords(kind, option)?.[0] ?? option.choice;
export const leadsOf = ({ kind }, option) => ownWords(kind, option)?.[1] ?? option.leads;

/** An answer as it was given: the letter with the choice. Without a choice it is empty. */
export function answered({ kind, options, option }) {
  if (!option) return '';
  const letter = kind === 'decision' ? 'ABCD'[options.indexOf(option)] : undefined;
  return [letter, choiceOf({ kind }, option)].filter(Boolean).join(' · ');
}
