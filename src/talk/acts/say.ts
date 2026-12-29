import { isOwn, type Seer } from '../../people/offers.ts';
import type { Kept } from '../../shared/acts/open-book.ts';
import { answerText, momentOf } from '../../shared/both/text.js';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { EMPTY, type Book, type Line, type To, type Words } from '../domain/book.ts';
import { saidIn } from '../domain/handed.ts';

export type Talk = Kept<Book, Line>;
/** What stands in the place of a talk that nobody can read. It holds nothing and takes nothing, so nothing is written behind the damage. */
export function unreadable(): Talk {
  const no = async (): Promise<Result<null>> => refuse('no-disk');
  return { book: EMPTY, add: no, decide: no, shorten: no };
}
type Around = { /** Whether anybody coordinates here. */ isLed: boolean; now: string; hasFiles(all: readonly { sha256: string; bytes: number }[]): Promise<boolean>; /** The disk takes nothing new. */ isFull: boolean; /** Whether these files still go beside those of this person that wait here. */ takesFiles(files: Words['text']['files']): boolean; /** The thread that the words name, with its title and the area of its computer, or null when it takes none. */ thread?(on: string, id: string): (To & { area: string | null }) | null };

/** Words are kept in the form of an answer, for a desk and a print that are those of no question. */
const [DESK, NO_QUESTION] = ['front-desk', `1:${'0'.repeat(64)}`];

/** Words to the coordinator, or to the thread that they name, under no key. The same name once more gets the same reply. */
export async function say(talk: Talk, who: Seer, came: unknown, { isLed, now, hasFiles, isFull, takesFiles, thread }: Around): Promise<Result<null>> {
  const handed = saidIn(came);
  if (!handed || !who.runsThePage || who.name === null || (handed.to ? handed.files.length === 0 && handed.words === null : !isLed)) return refuse('bad-call');
  const { id } = handed;
  const text = answerText({ desk: DESK, area: null, item: 'say', kind: 'say', print: NO_QUESTION, pick: null, agreed: null, words: handed.words, files: [...new Map(handed.files.map((one) => [one.sha256, one])).values()] as never[], person: who.name, key: 'none', at: momentOf(Date.parse(now)) }) as Words['text'];
  const said = (book: Book): Result<readonly Line[]> => {
    const same = book.words.find((one) => one.id === id);
    if (same) return isOwn(who, same.person) && same.text.words === text.words && same.to?.id === handed.to?.thread ? done([]) : refuse('bad-call');
    if (isFull || !takesFiles(text.files)) return refuse('no-room');
    const line = { at: now, id, person: text.person, text, signed: { key: 'none', proof: {} } };
    if (!handed.to) return done([{ kind: 'said', ...line }]);
    const to = thread?.(handed.to.on, handed.to.thread) ?? null;
    if (!to) return refuse('gone');
    const { area, ...named } = to;
    if (area === null) return done([{ kind: 'wrote', ...line, to: named }]);
    const { text: said, signed, ...rest } = line;
    return done([{ kind: 'again', ...rest, apart: { area, text: said, signed, to: named } }]);
  };
  const first = said(talk.book);
  if (!first.ok) return first;
  if (first.value.length && !await hasFiles(text.files)) return refuse('no-file');
  return talk.decide(said);
}
