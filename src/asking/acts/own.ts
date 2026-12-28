import type { Journal } from '../../shared/ports/journal.ts';
import { foundGood, wordsAs } from '../domain/asked.ts';
import type { Judged, Own } from '../domain/judged.ts';
import { ownKeys } from './keys.ts';
import { linesOf } from './not-theirs.ts';
import { note, remembered, wordedIn } from './remember.ts';

/** All by which this computer judges an answer, from its own files alone. */
export async function ownOf({ keys, asked, worded, notTheirs }: Record<'keys' | 'asked' | 'worded' | 'notTheirs', Journal>, { pages, desk, area, coordinator }: Pick<Own, 'pages' | 'desk' | 'area' | 'coordinator'>, now: string, doubt: Own['doubt']): Promise<Own> {
  const [list, memory, words, before] = await Promise.all([ownKeys(keys, pages), remembered(asked), wordedIn(worded), linesOf(notTheirs)]);
  return { keys: list, memory, worded: words, notTheirs: before, pages, desk, area, coordinator, now, doubt };
}
/** The same of words to the coordinator. */
export async function keepsWords(journal: Journal, own: Own, words: Judged): Promise<void> {
  if (own.desk !== null) await keepsGood(journal, own, { desk: own.desk, item: words.proof.text.item }, [words], wordsAs(words.mark));
}
/** Whatever is good now is written down: a desk cannot hand out an older one later, and it stays good when the key ends. */
export async function keepsGood(journal: Journal, { memory, now }: Own, question: { desk: string; item: string }, all: readonly Judged[], as: { item: string; mark: string } | null = null): Promise<void> {
  if (typeof memory === 'string') return;
  for (const { why, sum, strength, page, mark, proof: { text } } of all) {
    if (why !== null || strength === null || page === null || foundGood(memory, question, sum) !== null) continue;
    await note({ journal }, { kind: 'good', at: now, desk: question.desk, item: question.item, mark, ...as, answer: sum, given: text.at, strength, page });
  }
}
