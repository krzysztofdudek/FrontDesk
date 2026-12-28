import type { Letter } from '../../questions/offers.ts';
import { projectOf } from './turn.ts';

/** A thread as the program that runs the agents lists it. `asks`: it waits for an input in its own window, and would take a letter for that. */
export type Listed = { id: string; title: string; project: string; /** Nobody else started it. */ isOwn: boolean; isOpen: boolean; asks: boolean; since: string };
export type To = Letter['to'];
const newestOf = (all: readonly Listed[]) => all.reduce<Listed | null>((newest, one) => newest && newest.since >= one.since ? newest : one, null);

/**
 * The thread into which a letter goes: the one that asked, or the newest open one that took its place. Only a title that stays for good is taken over,
 * and only within the same project of that program. Null when none is open.
 */
export function placeOf({ id, title }: To, named: readonly Listed[], lasting: string | null): Listed | null {
  const asked = named.find((one) => one.id === id);
  if (asked?.isOpen) return asked;
  if (projectOf(title, lasting) === null || (id !== null && !asked)) return null;
  return newestOf(named.filter((one) => one.isOpen && one.isOwn && one.title === title && (!asked || one.project === asked.project)));
}
/** The thread of the coordinator: the newest open one with this title that nobody else started, whatever project it belongs to. */
export const leadOf = (title: string, named: readonly Listed[]): Listed | null => newestOf(named.filter((one) => one.isOpen && one.isOwn && one.title === title));
const isAnswer = ({ kind }: Letter) => kind === 'answer' || kind === 'back' || kind === 'clear';
/** The letters for each thread, answers before words, and otherwise as the desk gave them. `lead`: the thread that takes the words, for the answers to its own questions lie under its name. */
export function byThread(letters: readonly Letter[], lead: Pick<Listed, 'id' | 'title'> | null): readonly (readonly Letter[])[] {
  const all = new Map<string, Letter[]>();
  for (const one of [...letters.filter(isAnswer), ...letters.filter((letter) => !isAnswer(letter))]) { const to = lead !== null && (one.to.id === lead.id || one.to.title === lead.title) ? lead.id : one.to.id ?? one.to.title; all.set(to, [...all.get(to) ?? [], one]); }
  return [...all.values()];
}
