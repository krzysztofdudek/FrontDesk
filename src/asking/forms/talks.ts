import { closed, moment, only, orNull, spelled, text } from '../../shared/domain/closed.ts';

/**
 * `talks.jsonl` beside `asked.jsonl`: what became of words for a thread. A file of its own, for the version before takes a line that it does not
 * know in the two others for damage. `sending` stands before the words are handed in, `answered` when T3 gave them to a question of the thread,
 * `told` when its agent has heard that this was no answer. `replied` stands once its agent has written a later answer to the mark,
 * `reminded` once the agent was told that one is still awaited.
 *
 * `listed.json` beside it: when the carrier last read the list of threads for the page.
 */
export const FORM = 1;
const LINE = closed({ form: only(FORM), at: moment, mark: spelled(/^W\d{1,9}$/), thread: text(200), turn: orNull(text(500)), delivery: only('sending', 'queued', 'started', 'answered', 'told', 'replied', 'reminded') });
export type Note = { at: string; mark: string; thread: string; turn: string | null; delivery: 'sending' | 'queued' | 'started' | 'answered' | 'told' | 'replied' | 'reminded' };

export const writeNote = (note: Note) => JSON.stringify({ form: FORM, ...note });
/** Null for a line that this version cannot read. Nothing but what the person is shown hangs on one. */
export function readNote(written: string): Note | null {
  let said: unknown;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  if (LINE(said) !== null) return null;
  const { form: _, ...note } = said as Note & { form: number };
  return note;
}

export const LISTED = 'listed.json';
const READ = closed({ form: only(FORM), at: moment });
export const writeListed = (at: string) => JSON.stringify({ form: FORM, at });
/** Null when this version cannot read it. */
export function readListed(written: string): string | null {
  let said: unknown;
  try { said = JSON.parse(written); } catch (error) { if (error instanceof SyntaxError) return null; throw error; }
  return READ(said) === null ? (said as { at: string }).at : null;
}
