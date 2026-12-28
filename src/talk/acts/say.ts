import { isOwn, type Seer } from '../../people/offers.ts';
import type { Kept } from '../../shared/acts/open-book.ts';
import { answerText, momentOf } from '../../shared/both/text.js';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { EMPTY, type Book, type Line, type Words } from '../domain/book.ts';
import { saidIn } from '../domain/handed.ts';

export type Talk = Kept<Book, Line>;
/** What stands in the place of a talk that nobody can read. It holds nothing and takes nothing, so nothing is written behind the damage. */
export function unreadable(): Talk {
  const no = async (): Promise<Result<null>> => refuse('no-disk');
  return { book: EMPTY, add: no, decide: no, shorten: no };
}
type Around = { /** Whether anybody coordinates here. */ isLed: boolean; now: string; hasFiles(all: readonly { sha256: string; bytes: number }[]): Promise<boolean>; /** The disk takes nothing new. */ isFull: boolean; /** Whether these files still go beside those of this person that wait here. */ takesFiles(files: Words['text']['files']): boolean };

/** Words are kept in the form of an answer, for a desk and a print that are those of no question. */
const [DESK, NO_QUESTION] = ['front-desk', `1:${'0'.repeat(64)}`];

/** Words to the coordinator, under no key. The same name once more gets the same reply. */
export async function say(talk: Talk, who: Seer, came: unknown, { isLed, now, hasFiles, isFull, takesFiles }: Around): Promise<Result<null>> {
  const handed = saidIn(came);
  if (!handed || !who.runsThePage || !isLed || who.name === null) return refuse('bad-call');
  const { id } = handed;
  const text = answerText({ desk: DESK, area: null, item: 'say', kind: 'say', print: NO_QUESTION, pick: null, agreed: null, words: handed.words, files: handed.files as never[], person: who.name, key: 'none', at: momentOf(Date.parse(now)) }) as Words['text'];
  const said = (book: Book): Result<readonly Line[]> => {
    const same = book.words.find((one) => one.id === id);
    if (same) return isOwn(who, same.person) && same.text.words === text.words ? done([]) : refuse('bad-call');
    return isFull || !takesFiles(text.files) ? refuse('no-room') : done([{ kind: 'said', at: now, id, person: text.person, text, signed: { key: 'none', proof: {} } }]);
  };
  const first = said(talk.book);
  if (!first.ok) return first;
  if (first.value.length && !await hasFiles(text.files)) return refuse('no-file');
  return talk.decide(said);
}
