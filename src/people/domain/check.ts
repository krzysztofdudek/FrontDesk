import { createPublicKey, verify } from 'node:crypto';
import { comparingText, DESK, digitsFrom, readingText } from '../../shared/both/signed.js';
import { done, refuse, type Refusal, type Result } from '../../shared/domain/result.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import { isGood, keyIn, listOf, type Book, type End, type Key, type Signed, type Vouched } from './book.ts';
import * as checker from './signed-checker.mjs';

export type { Signed };
/** What a person signs as an answer, docs/signed-answer.md, part 1. */
export type Text = { form: string; desk: string; area: string | null; item: string; kind: string; print: string; pick: number | null; agreed: string | null; words: string | null; files: readonly { sha256: string; bytes: number; type: string; name: string; says: string | null }[]; person: string; key: string; at: string };
export type Proof = { text: Text; signed: Signed };
type Word = { word: string; strength?: string };

/** The word of the checker for a genuine signature whose hour lies before its key. */
export const BEFORE_KEY = 'before-key' as const;
/** Nothing counts whose moment lies further ahead than this: the page reckons from the hour of the desk. */
const AHEAD_MS = 60_000;
/** Whatever changes something at the desk itself is good for so long, and counts once. */
export const GOOD_MS = 5 * 60_000;

/** `apart`: by how much more the clock that looks may be behind that of the desk. */
export const isEarly = (at: string, now: string, apart = 0) => Date.parse(at) - Date.parse(now) > AHEAD_MS + apart;
export const isLate = (at: string, now: string) => Date.parse(now) - Date.parse(at) > GOOD_MS;
/** Whether this hour lies before that moment, by more than a page may lag. A desk whose own clock was set back behind the moment can hold nobody to it. */
export const isBefore = (at: string, moment: string, now = moment) => Date.parse(moment) - Date.parse(at) > AHEAD_MS && Date.parse(now) >= Date.parse(moment);
/** Nobody is to read of a wrong signature when only the hour is wrong. The page dates the next text after both of these. */
export const wrongHour = (at: string, after: string | null = null): Refusal => ({ ...refuse('wrong-hour'), hours: { at, after } });
/** Whether a new key ended, or was never let in, is asked anew each time: the list holds only what counts now. */
const counting = (book: Book) => listOf(book, isGood);

/** Who gave this answer, and how strongly: `finger` or `session`. */
export function answeredBy(book: Book, { text, signed }: Proof, now: string): Result<{ person: string; strength: 'finger' | 'session' }> {
  const said = checker.checkAnswer(text, signed, counting(book)) as Word;
  if (said.word !== 'good' && said.word !== BEFORE_KEY) return refuse(said.word);
  const from = keyIn(book, signed.key)?.entry.from ?? now;
  if (isEarly(text.at, now) || (said.word === BEFORE_KEY && isBefore(text.at, from, now))) return wrongHour(now);
  return done({ person: text.person, strength: said.strength === 'finger' ? 'finger' : 'session' });
}
/** The same for what a person hands to the desk itself. It is good for one thing only. */
export function handedInBy(book: Book, what: string, proof: Proof, now: string): ReturnType<typeof answeredBy> {
  const came = answeredBy(book, proof, now);
  if (came.ok && (proof.text.desk !== DESK || proof.text.kind !== what)) return refuse('other-text');
  return came.ok && isLate(proof.text.at, now) ? { ...refuse('too-late'), hours: { at: now, after: null } } : came;
}

export function vouchedFor(book: Book, { entry, person }: Key, vouched: Vouched, now: string): Result<null> {
  const { word } = checker.checkKey(person, { ...entry, vouched }, { people: listOf(book).people.map((one) => ({ ...one, keys: one.keys.filter(({ id }) => id !== entry.id) })) }) as Word;
  const by = keyIn(book, vouched.by);
  if (word !== 'good') return refuse(word);
  if (!by || !isGood(by)) return refuse('unknown-key');
  return isEarly(vouched.at, now) || isLate(vouched.at, now) ? refuse('too-late') : done(null);
}
/** `last-key` whenever no other one would be left, whoever asks and however. */
export function endedBy(book: Book, person: string, end: End, now: string): Result<null> {
  const { word } = checker.checkEnd(person, end, listOf(book), counting(book)) as Word;
  if (word !== 'good') return refuse(word);
  return isEarly(end.at, now) || isLate(end.at, now) ? refuse('too-late') : done(null);
}
/** The 20 digits that a new device shows on the page, before anybody knows whose it is. */
export const digitsToCompare = ({ id, public: whole, site, pages }: Key['entry']) => digitsFrom(sumOf(comparingText({ key: id, sum: sumOf(Buffer.from(whole, 'base64url')), site, pages })));
/** The 20 digits by which a computer compares a first key, without spaces. */
export function digitsOf(book: Book, person: string, entry: Key['entry']): string | null {
  const { vouched: _, ...first } = entry;
  const others = listOf(book, (key) => key.entry.id !== entry.id);
  const said = checker.digits(person, first, others) as Word & { digits?: string };
  return said.digits?.replaceAll(' ', '') ?? null;
}

/** The key of a device only reads. It lies in the store of the browser, which never gives it out. */
const POINT = Buffer.from('3059301306072a8648ce3d020106082a8648ce3d030107034200', 'hex');
export function isFrom({ device, signature, door, at }: { device: string; signature: string; door: string; at: string }, body: Uint8Array): boolean {
  const point = Buffer.from(device, 'base64url');
  if (point.length !== 65 || point[0] !== 4) return false;
  try {
    const key = createPublicKey({ key: Buffer.concat([POINT, point]), format: 'der', type: 'spki' });
    return verify('sha256', Buffer.from(readingText({ device, door, body: sumOf(body), at })), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url'));
  } catch (error) {
    if (String((error as { code?: unknown }).code).startsWith('ERR_')) return false;
    throw error;
  }
}
