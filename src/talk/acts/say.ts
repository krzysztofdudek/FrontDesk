import { handedInBy, type Book as People, type Proof, type Seer } from '../../people/offers.ts';
import type { Kept } from '../../shared/acts/open-book.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { EMPTY, wordsIn, type Book, type Line, type Words } from '../domain/book.ts';

export type Talk = Kept<Book, Line>;
/** What stands in the place of a talk that nobody can read. It holds nothing and takes nothing, so nothing is written behind the damage. */
export function unreadable(): Talk {
  const no = async (): Promise<Result<null>> => refuse('no-disk');
  return { book: EMPTY, add: no, decide: no, shorten: no };
}
type Around = { people: People; /** Whether anybody coordinates here. */ isLed: boolean; now: string; hasFiles(all: readonly { sha256: string; bytes: number }[]): Promise<boolean>; /** The disk takes nothing new. */ isFull: boolean; /** Whether these files still go beside those of this person that wait here. */ takesFiles(files: Words['text']['files']): boolean };

/** Words to the coordinator, signed by the person. The same again gets the same reply. */
export async function say(talk: Talk, who: Seer, { id, proof }: { id: string; proof: Proof }, { people, isLed, now, hasFiles, isFull, takesFiles }: Around): Promise<Result<null>> {
  if (!who.runsThePage || !isLed) return refuse('bad-call');
  const { text, signed } = proof;
  const said = (book: Book): Result<readonly Line[]> => {
    const same = book.words.find((one) => one.text.key === text.key && one.text.at === text.at && one.text.words === text.words);
    if (same) return same.person === who.name && same.id === id ? done([]) : refuse('bad-call');
    const by = handedInBy(people, 'say', proof, now);
    if (!by.ok || by.value.person !== who.name) return refuse(by.ok ? 'bad-signature' : by.refused);
    return wordsIn(book, by.value.person, id) ? refuse('bad-call') : isFull || !takesFiles(text.files) ? refuse('no-room') : done([{ kind: 'said', at: now, id, person: by.value.person, text, signed }]);
  };
  const first = said(talk.book);
  if (!first.ok) return first;
  if (first.value.length && !await hasFiles(text.files)) return refuse('no-file');
  return talk.decide(said);
}
