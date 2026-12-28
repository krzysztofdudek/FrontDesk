import type { Question } from '../../questions/offers.ts';
import { sentText } from '../../shared/both/signed.js';
import { sumOf } from '../../shared/domain/sum.ts';

/** Without the one line break with which a file ends. */
export const asSent = (text: string) => text.replace(/\r?\n$/, '');
/** The sum that stands in the answer of whoever agreed to this. */
export const sumAgreed = (agree: NonNullable<Question['agree']>, files: readonly { sha256: string; goes_out: boolean }[]): string => sumOf(sentText({ ...agree, files: files.filter(({ goes_out }) => goes_out).map(({ sha256 }) => sha256) }));

/** What is about to go out: the text, where and to whom, null when nobody says so, and the files by their names here and their sums. */
export type Leaving = { text: string | null; place: string | null; to: string | null; files: readonly { path: string; sha256: string }[] };
export type Other = { is: 'other-place' | 'other-to'; /** What stands there in the question. */ agreed: string } | { is: 'other-text'; /** The first line that differs, from 1. */ line: number } | { is: 'other-file'; path: string } | { is: 'file-missing'; name: string };
/** What differs from that to which the person agreed, or null. Every file that they saw going out goes, and no other one. */
export function differs({ agree, files }: Question, leaving: Leaving & { text: string }): Other | null {
  const [agreed, sent] = [asSent(agree?.text ?? '').split('\n'), asSent(leaving.text).split('\n')];
  const line = [...agreed, ''].findIndex((one, n) => one !== sent[n]);
  if (agree === null || asSent(agree.text) !== asSent(leaving.text)) return { is: 'other-text', line: (line < 0 ? agreed.length : line) + 1 };
  if (leaving.place !== null && leaving.place !== agree.place) return { is: 'other-place', agreed: agree.place };
  if (leaving.to !== null && leaving.to !== agree.to) return { is: 'other-to', agreed: agree.to };
  const out = files.filter(({ goes_out }) => goes_out);
  const other = leaving.files.find(({ sha256 }) => !out.some((one) => one.sha256 === sha256));
  if (other) return { is: 'other-file', path: other.path };
  const missing = out.find(({ sha256 }) => !leaving.files.some((one) => one.sha256 === sha256));
  return missing ? { is: 'file-missing', name: missing.name } : null;
}

const same = (one: string) => one.trim().toLowerCase();
/** Which answers somebody names: by the letter that stands before it on the page, or by its words. Two that fit are none. */
export function pickNamed(options: Question['options'], typed: string): number | null {
  const fits = options.flatMap(({ choice }, n) => same(typed) === same(choice) || same(typed) === letterOf(n + 1).toLowerCase() ? [n + 1] : []);
  return fits.length === 1 ? fits[0] ?? null : null;
}
/** The letter before an answer, by its place from 1. */
export const letterOf = (pick: number) => String.fromCharCode(64 + pick);
