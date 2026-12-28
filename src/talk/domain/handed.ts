import { isOf, isText, isWhole, listOf, orNull, type Fits } from '../../shared/domain/fits.ts';

type File = { sha256: string; bytes: number; name: string; type: string; says: string | null };
/** What a page hands in as words to the coordinator, by the name that it gave them. */
export type Said = { id: string; words: string | null; files: readonly File[]; to?: { on: string; thread: string } };

/** Half a letter cannot be written down, nor can a sum be made of it. */
const isWords: Fits = (one) => isText(one) && (one as string).isWellFormed();
const orAbsent = (fits: Fits): Fits => (one) => one === undefined || fits(one);
const SAID = isOf({ words: orNull(isWords), files: listOf(isOf({ sha256: isWords, bytes: isWhole, name: isWords, type: orAbsent(isWords), says: orAbsent(orNull(isWords)) })) });
const FIELDS = ['do', 'id', 'words', 'files', 'to'];
const TO = isOf({ on: isWords, thread: isWords });
/** What an open page of 0.1.8 sends: a signed text. Of it count the words and the files, and nothing else. */
const SIGNED = isOf({ proof: isOf({ text: isOf({}) }) });

/** The words in what came, or null when it has not the form of them. */
export function saidIn(one: unknown): Said | null {
  if (!isOf({ id: isWords })(one)) return null;
  const came = one as Record<string, unknown> & { id: string };
  const isSigned = came['proof'] !== undefined;
  if (isSigned ? !SIGNED(came) || came['words'] !== undefined || came['files'] !== undefined : Object.keys(came).some((name) => !FIELDS.includes(name))) return null;
  const said = isSigned ? (came['proof'] as { text: unknown }).text : came;
  const to = came['to'];
  if (!SAID(said) || (to !== undefined && !TO(to))) return null;
  const { words, files } = said as Pick<Said, 'words' | 'files'>;
  const { on, thread } = (to ?? {}) as { on?: string; thread?: string };
  return { id: came.id, words, files, ...on === undefined || thread === undefined ? {} : { to: { on, thread } } };
}
