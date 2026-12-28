import type { Asked } from '../../questions/offers.ts';
import { anObject, isOf, isText, isWhole, listOf, orNull, type Fits } from '../../shared/domain/fits.ts';

type File = { sha256: string; bytes: number; name: string; type: string; says: string | null };
/** What a page hands in as an answer. The question comes with it as the person saw it, for it may read otherwise by now. Who gave it, when and for how much the desk says itself. */
export type HandedIn = { id: string; about: number | null; instead: string | null; question: Asked; print: string; pick: number | null; words: string | null; files: readonly File[] };

/** Half a letter cannot be written down, nor can a sum be made of it. */
const isWords: Fits = (one) => isText(one) && (one as string).isWellFormed();
/** Every name that comes with an answer stays here after the answer has left. */
const isName: Fits = (one) => isWords(one) && (one as string).length <= 500;
/** A waiting question as a page holds it. `now` is what its view adds to the question. */
const OF_A_QUESTION = ['desk', 'area', 'item', 'project', 'kind', 'print', 'since', 'asks', 'for', 'shown', 'now'];
const SHOWN = isOf({ kind: isName, text: isText, options: listOf(isOf({ choice: isText })), agree: orNull(isOf({ text: isText })), steps: listOf(anObject), files: listOf(anObject) });
const QUESTION = isOf({ desk: isName, area: isName, item: isName, project: isName, kind: isName, print: isName, since: isText, asks: orNull(isText), for: orNull(isText), shown: SHOWN });
const orAbsent = (fits: Fits): Fits => (one) => one === undefined || fits(one);
const FILES = listOf(isOf({ sha256: isWords, bytes: isWhole, name: isWords, type: orAbsent(isWords), says: orAbsent(orNull(isWords)) }));
const SAID = isOf({ pick: orNull(isWhole), words: orNull(isWords), files: FILES });
const COMMON = isOf({ id: isName, about: orNull(isWhole), instead: orNull(isText), question: QUESTION });
const FIELDS = ['do', 'id', 'about', 'instead', 'question', 'pick', 'words', 'files'];
/** What an open page of 0.1.8 sends: a text that a key of a person signed. Of it count the print, the pick, the words and the files, and nothing else. */
const SIGNED = isOf({ proof: isOf({ text: isOf({ print: isName }) }) });
const OF_THE_ANSWER = ['pick', 'words', 'files'];

/** `now` is what a page adds to a question it shows. No program takes a question that carries it, so it goes no further than here. */
export function asAsked(question: Asked): Asked {
  const { now: _, ...asked } = question as Asked & { now?: unknown };
  return asked;
}

/** The answer in what came, or null when it has not the form of one. */
export function handedInOf(one: unknown): HandedIn | null {
  if (!COMMON(one) || Object.keys((one as HandedIn).question).some((name) => !OF_A_QUESTION.includes(name))) return null;
  const came = one as Record<string, unknown> & Pick<HandedIn, 'id' | 'about' | 'instead' | 'question'>;
  const isSigned = came['proof'] !== undefined;
  if (isSigned ? !SIGNED(came) || OF_THE_ANSWER.some((name) => came[name] !== undefined) : Object.keys(came).some((name) => !FIELDS.includes(name))) return null;
  const said = isSigned ? (came['proof'] as { text: Record<string, unknown> }).text : came;
  if (!SAID(said)) return null;
  const { pick, words, files } = said as unknown as Pick<HandedIn, 'pick' | 'words' | 'files'>;
  const { id, about, instead } = came;
  const question = asAsked(came.question);
  return { id, about, instead, question, print: isSigned ? String(said['print']) : question.print, pick, words, files };
}
