import type { Proof } from '../../people/offers.ts';
import { isWhole, needsFinger, type Answer, type Asked } from '../../questions/offers.ts';
import { canonical } from '../../shared/both/signed.js';
import { sumOf } from '../../shared/domain/sum.ts';
import type { WentBack } from '../../shared/domain/went-back.ts';
import { askedAs, askedAtAll, askedFirst, askedSince, cameBefore, foundGood, isOvertaken, isWords, type Line, type Worded } from './asked.ts';
import { firstSeen, type Line as Weighed } from './not-theirs.ts';
import { hasKeyOf, hourOf, signedBy, type OwnKeys, type WrongHour } from './keys.ts';
import { sumAgreed } from './leaving.ts';

/** What this computer makes of an answer. All that counts of it stands in the text that was signed. `why`: why it is not to be taken for the word of the person, or null when it is. */
export type Judged = {
  mark: string; person: string; at: string; words: string | null; files: Proof['text']['files'];
  why: string | null; strength: 'finger' | 'session' | null; /** The page on which it was signed. */ page: string | null;
  /** When `why` is a doubt about the page: since when, until when, and from when on an answer counts again. */
  doubt: Doubted | null;
  /** What this computer thinks of the page on which it was signed, whatever else `why` says. */
  ofPage: OfPage | null;
  /** Its signature is good, for words that this computer asked under this number before it changed them. */
  isEarlier: boolean;
  /** Why its hour cannot be right, though it counts. */
  hour: WrongHour | null;
  /** `agrees` and `declines` answer a consent, `picks` a decision, `done` steps. `words` alone choose nothing and agree to nothing. */
  means: 'agrees' | 'declines' | 'picks' | 'done' | 'words' | null; /** What they chose, and at which place it stands, from 1. */ choice: string | null; pick: number | null;
  /** What stands in it when a key that counts signed it and only the page is in doubt. Nobody may act by it as if it were signed. */
  inDoubt: Pick<Judged, 'means' | 'choice' | 'pick' | 'words' | 'files'> | null;
  proof: Proof; /** The sum of what was signed. */ sum: string;
  ended: Answer['ended']; use: Answer['use']; replies: Answer['replies'];
  /** The return of the desk to a copy that held this answer, or null. Nobody acts by it any more, for a later one may be lost. */
  wentBack: WentBack | null;
};
/** `until` is null while it lasts, `again` too, and `since` when nobody ever saw the page right. `silent`: only a file of the page stayed away. `leaves`: the address of a page that was changed and is right again, which a phone may still have. */
export type Doubted = { why: string; since: string | null; until: string | null; again: string | null; silent: boolean; leaves: string | null };
/** `not-judged`: this computer does not take the signature as good for this kind of question, or never got as far, so it says nothing of the page. `not-asked-here`: it asked no such question, or does not hear the words to the
 * coordinator. A page that was another one later would make it doubt an answer that it never saw before, and the computer that asked knows better. */
export type OfPage = Pick<Doubted, 'why' | 'since' | 'until'>;
const NOT_JUDGED: OfPage = { why: 'not-judged', since: null, until: null };
const NOT_ASKED_HERE: OfPage = { why: 'not-asked-here', since: null, until: null };
/**
 * Why a good signature says nothing about what somebody asked for, and whether it is good for this kind of question all the same. It is not where nobody has held it against the question,
 * for then nobody has seen either whether a finger was needed.
 */
export const ODD = { 'no-desk': false, 'no-area': false, 'other-question': false, 'not-as-asked': true, overtaken: true, 'came-before': true, 'finger-needed': false } as const;
type Odd = keyof typeof ODD;
/** All by which a computer judges: nothing of it comes from the desk. A word stands where the computer cannot tell. */
export type Own = {
  keys: OwnKeys | 'damaged' | 'could not ask'; memory: readonly Line[] | 'damaged' | 'could not ask';
  /** Since when it asks which words, out of `worded.jsonl`. */
  worded: readonly Worded[] | 'damaged' | 'could not ask';
  /** The addresses on which a key may sign, out of `computer.json`. */
  pages: readonly string[];
  /** The name of its desk, out of the same file. */
  desk: string | null;
  /** The area of its questions, from there too. */
  area: string | null;
  /** The title of the thread to which persons write, out of `computer.json` too, on the one computer where that works. */
  coordinator: string | null;
  /** What this computer did not take before, out of `not-theirs.jsonl`. */
  notTheirs: readonly Weighed[] | 'damaged' | 'could not ask';
  /** What the comparison of the page says of something that was signed there and first seen here at these moments, or null when it vouches. `isBetween`: it may have been signed at any time between the two. */
  doubt(page: string, times: { moments: readonly string[]; asked: string | null; isBetween: boolean }): Doubted | null;
  now: string;
};
type Signed = { strength: 'finger' | 'session'; page: string };
/** `under`: who signed is known, and only the page is in doubt. */
type Signature = { ok: true } & Signed | { ok: false; word: string; under?: Signed; doubt?: Doubted };
const no = (word: string) => ({ ok: false as const, word });

/**
 * Whether a key that counts here signed this, on a page of ours that nobody doubts. What was found good here once stays good when its key ends later.
 * A changed page writes the hour in the text as it likes, also one still to come. So it is held against the moment when this computer first saw what was signed, never against that of a later look, and until it was found good against the one when the question was asked.
 */
export function vouched(proof: Proof, { keys, memory, worded, notTheirs, pages, desk: own, doubt, now }: Own, sum = sumOfText(proof)): Signature {
  if (typeof memory === 'string') return no('no-memory');
  const { desk, item, at, print } = proof.text;
  /** Words name no desk of ours in what is signed. */
  const before = foundGood(memory, { desk: isWords(item) ? String(own) : desk, item }, sum);
  if (before === null && typeof keys === 'string') return no(keys === 'damaged' ? 'damaged-list' : 'closed-list');
  if (before === null && typeof worded === 'string') return no('no-worded');
  if (pages.length === 0) return no('no-pages');
  if (typeof keys !== 'string' && before === null && !hasKeyOf(keys)) return no('no-keys');
  const said = before ? { ok: true as const, strength: before.strength, page: before.page } : typeof keys === 'string' ? no('closed-list') : signedBy(keys, proof, now);
  if (!said.ok) return said;
  /** An address that was given up is compared no more, and what this computer had found good there stays so. */
  const isGivenUp = !pages.includes(said.page);
  if (isGivenUp && before === null) return no('wrong-page');
  const seen = firstSeen(memory, typeof notTheirs === 'string' ? [] : notTheirs, sum) ?? now;
  const asked = before === null && typeof worded !== 'string' ? askedSince(memory, worded, { desk, item }, print) ?? askedAtAll(memory, { desk, item }) : null;
  const doubted = doubt(said.page, { moments: [at.replace('Z', '.000Z'), seen], asked, isBetween: before === null });
  return doubted === null || (isGivenUp && doubted.why === 'cannot-check') ? said : { ...no(doubted.why), doubt: doubted, under: { strength: said.strength, page: said.page } };
}
/** Empty for something that nobody can have signed. */
function sumOfText({ text }: Proof): string {
  try { return sumOf(canonical(text)); } catch (error) { if (error instanceof RangeError) return ''; throw error; }
}

/** The meaning of what was signed, or null when it fits no answer to this question. */
function meaning({ kind, shown: { options, agree, files } }: Asked, { pick, agreed }: Proof['text']): Pick<Judged, 'means' | 'choice' | 'pick'> | null {
  if (agreed !== null && !(kind === 'consent' && pick === 1)) return null;
  if (pick === null) return { means: 'words', choice: null, pick };
  if (kind === 'decision') { const one = options[pick - 1]; return one ? { means: 'picks', choice: one.choice, pick } : null; }
  if (kind === 'steps') return pick === 1 ? { means: 'done', choice: null, pick } : null;
  if (pick === 2) return { means: 'declines', choice: null, pick };
  return pick === 1 && agree !== null && agreed === sumAgreed(agree, files) ? { means: 'agrees', choice: null, pick } : null;
}
/** Why the signature under it says nothing about the question that somebody asked about, or null. */
function oddIn(question: Asked, { text }: Proof, item: number, { memory, desk, area }: { memory: readonly Line[]; desk: string | null; area: string | null }, needs: boolean): Odd | null {
  if (desk === null) return 'no-desk';
  if (area === null) return 'no-area';
  const fits = isWhole(question) && question.item === String(item) && text.item === question.item && text.desk === question.desk && text.desk === desk && text.area === question.area && text.area === area && text.kind === question.kind && text.print === question.print;
  if (!fits || meaning(question, text) === null) return 'other-question';
  const asked = askedAs(memory, question);
  if (asked !== null && asked !== question.print) return 'not-as-asked';
  if (isOvertaken(memory, question, text.at)) return 'overtaken';
  return needs ? 'finger-needed' : null;
}
type Handed = Pick<Answer, 'mark' | 'proof' | 'ended' | 'use' | 'replies' | 'went_back'>;
/** `odd`: why the signature, a finger or an open session, says nothing about what somebody asked for. `read`: what was signed means this. */
function judgedBy({ mark, proof: given, ended, use, replies, went_back: back }: Handed, own: Own, { since = null, isOurs, odd, read, lacks = () => false }: { /** When the question was asked, where this computer knows it. */ since?: string | null; /** Whether this computer asked it, or hears it. */ isOurs: boolean; odd(proof: Proof, strength: Signed['strength']): Odd | null; /** Whether it needed a finger and has none. */ lacks?(strength: Signed['strength'], text: Proof['text']): boolean; read(text: Proof['text']): Pick<Judged, 'means' | 'choice' | 'pick'> | null }): Judged {
  const proof = given as unknown as Proof;
  const [sum, { text }] = [sumOfText(proof), proof];
  const said = vouched(proof, own, sum);
  const signed = said.ok ? said : said.under ?? null;
  const other = signed && odd(proof, signed.strength);
  const why = other ?? (said.ok ? null : said.word);
  const meant = signed && other === null ? read(text) : null;
  const means = why === null ? meant : null;
  const isGoodForIt = signed !== null && !lacks(signed.strength, text) && (other === null || ODD[other]);
  const doubt = said.ok ? null : said.doubt ?? null;
  const isEarlier = said.ok && other === 'not-as-asked' && askedFirst(linesIn(own), text, text.print) !== null;
  return {
    mark, person: String(text['person']), at: String(text['at']), words: why === null ? text.words : null, files: why === null ? text.files : [],
    why, isEarlier, hour: why === null && typeof own.keys !== 'string' ? hourOf(own.keys, text, since) : null, strength: said.ok ? said.strength : null, page: said.ok ? said.page : null, doubt: other === null ? doubt : null, ofPage: !isOurs ? NOT_ASKED_HERE : isGoodForIt ? doubt && { why: doubt.why, since: doubt.since, until: doubt.until } : NOT_JUDGED, means: means?.means ?? null, choice: means?.choice ?? null, pick: means?.pick ?? null, inDoubt: why === null || meant === null ? null : { ...meant, words: text.words, files: text.files }, proof, sum, ended, use, replies, wentBack: back ?? null,
  };
}
const linesIn = ({ memory }: Own) => typeof memory === 'string' ? [] : memory;
/** Checks an answer to the question `item`. Nothing that the desk says beside the signed text is believed. */
export function judged(answer: Answer, item: number, own: Own): Judged {
  const lacks = (strength: Signed['strength'], { pick }: Proof['text']) => strength !== 'finger' && needsFinger(answer.question) && pick !== null;
  return judgedBy(answer, own, {
    since: answer.question.since, lacks, isOurs: typeof own.memory === 'string' || askedAs(own.memory, { desk: own.desk ?? answer.question.desk, item: String(item) }) !== null,
    read: (text) => meaning(answer.question, text),
    odd: (proof, strength) => oddIn(answer.question, proof, item, { memory: linesIn(own), desk: own.desk, area: own.area }, lacks(strength, proof.text)),
  });
}
/**
 * Checks a consent of another area. Its question stays there, so what was signed is held against what is about to go out from here: `agreed`
 * is the sum of that. The checker lets nobody agree without a finger. One of the own area never comes this way, for its question is known here and has to be looked at.
 */
export const judgedFromAfar = (answer: Pick<Answer, 'mark' | 'proof'>, { item, agreed }: { item: string; agreed: string }, own: Own): Judged => judgedBy({ ...answer, ended: null, use: null, replies: [] }, own, {
  isOurs: false,
  read: () => ({ means: 'agrees', choice: null, pick: 1 }),
  odd({ text }) {
    if (own.desk === null) return 'no-desk';
    if (own.area === null) return 'no-area';
    if (text.item !== item || text.desk !== own.desk || text.area === null || text.area === own.area || text.kind !== 'consent' || text.pick !== 1 || text.agreed !== agreed) return 'other-question';
    return isOvertaken(linesIn(own), text, text.at) ? 'overtaken' : null;
  },
});
/** Checks words to the coordinator. They belong to no question, so they choose nothing and agree to nothing, whatever signed them. A desk may hand out the same ones once more under another mark: those say nothing new. */
export const judgedWords = (words: Pick<Answer, 'mark' | 'proof'>, own: Own): Judged => judgedBy({ ...words, ended: null, use: null, replies: [] }, own, {
  isOurs: own.coordinator !== null,
  read: () => ({ means: 'words', choice: null, pick: null }),
  odd(proof) {
    const { text } = proof;
    if (own.desk === null) return 'no-desk';
    if (text.kind !== 'say' || text.item !== 'say' || text.pick !== null || text.agreed !== null) return 'other-question';
    return cameBefore(linesIn(own), { desk: own.desk, mark: words.mark }, sumOfText(proof)) ? 'came-before' : null;
  },
});
/** What this computer says of an answer to another program: why it does not take it for the word of the person now, or how it was signed. `doubt`: null only for a signature that is good for this kind of question, on a page that nobody doubts. */
export type Here = Pick<Judged, 'why' | 'strength' | 'page' | 'hour'> & { since: string | null; until: string | null; doubt: OfPage | null };
export const hereOf = ({ why, doubt, ofPage, strength, page, hour }: Judged): Here => ({ why, since: doubt?.since ?? null, until: doubt?.until ?? null, strength: why === null ? strength : null, page: why === null ? page : null, hour, doubt: ofPage });
/** Whether somebody may act by it. A decision in words is an answer; words to a consent or to steps are none. */
export const isYes = (question: Asked, { why, means, wentBack }: Judged): boolean => why === null && wentBack === null && means !== null && means !== 'declines' && (means !== 'words' || (question.kind === 'decision'));
