import type { Proof } from '../../people/offers.ts';
import { isWhole, type Answer, type Asked } from '../../questions/offers.ts';
import { canonical } from '../../shared/both/text.js';
import { closed, list, orNull, second, sum as hex, text, whole } from '../../shared/domain/closed.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import type { WentBack } from '../../shared/domain/went-back.ts';
import { askedAs, cameBefore, isOvertaken, type Line } from './asked.ts';
import { sumAgreed } from './leaving.ts';

/** What this computer makes of an answer. All that counts of it stands in its text. `why`: why it is not to be taken for the word of the person, or null when it is. Nobody here looks at a signature: the desk is believed. */
export type Judged = {
  mark: string; person: string; at: string; words: string | null; files: Proof['text']['files'];
  why: string | null;
  /** `agrees` and `declines` answer a consent, `picks` a decision, `done` steps. `words` alone choose nothing and agree to nothing. */
  means: 'agrees' | 'declines' | 'picks' | 'done' | 'words' | null; /** What they chose, and at which place it stands, from 1. */ choice: string | null; pick: number | null;
  proof: Proof; /** The sum of its text. */ sum: string;
  ended: Answer['ended']; use: Answer['use']; replies: Answer['replies'];
  /** The return of the desk to a copy that held this answer, or null. Nobody acts by it any more, for a later one may be lost. */
  wentBack: WentBack | null;
};
/** All by which a computer judges: nothing of it comes from the desk. A word stands where the computer cannot tell. */
export type Own = {
  memory: readonly Line[] | 'damaged' | 'could not ask';
  /** The name of its desk, out of `computer.json`. */
  desk: string | null;
  /** The area of its questions, from there too. */
  area: string | null;
  /** The title of the thread to which persons write, out of the same file, on the one computer where that works. */
  coordinator: string | null;
};

const FILE = closed({ sha256: hex, bytes: whole(0), type: text(200), name: text(1000), says: orNull(text(10_000)) });
const SAYS = closed({
  form: text(60), desk: text(120), area: orNull(text(60)), item: text(20), kind: text(20), print: text(80), pick: orNull(whole(1)), agreed: orNull(hex),
  words: orNull(text(1_000_000)), files: list(FILE, 1000), person: text(200), key: text(200), at: second,
});
/** Why this is no text of an answer, or null. */
function formOf(said: Proof['text']): 'unknown-form' | 'other-question' | null {
  if (said['form'] !== 'front-desk says 1') return 'unknown-form';
  return SAYS(said) === null ? null : 'other-question';
}
/** Empty for something that has no one spelling. */
function sumOfText({ text: said }: Proof): string {
  try { return sumOf(canonical(said)); } catch (error) { if (error instanceof RangeError) return ''; throw error; }
}

/** The meaning of an answer, or null when it fits none to this question. */
function meaning({ kind, shown: { options, agree, files } }: Asked, { pick, agreed }: Proof['text']): Pick<Judged, 'means' | 'choice' | 'pick'> | null {
  if (agreed !== null && !(kind === 'consent' && pick === 1)) return null;
  if (pick === null) return { means: 'words', choice: null, pick };
  if (kind === 'decision') { const one = options[pick - 1]; return one ? { means: 'picks', choice: one.choice, pick } : null; }
  if (kind === 'steps') return pick === 1 ? { means: 'done', choice: null, pick } : null;
  if (pick === 2) return { means: 'declines', choice: null, pick };
  return pick === 1 && agree !== null && agreed === sumAgreed(agree, files) ? { means: 'agrees', choice: null, pick } : null;
}
/** Why the answer says nothing about the question that somebody asked about, or null. */
function oddIn(question: Asked, { text: said }: Proof, { item, mark }: { item: number; mark: string }, { memory, desk, area }: { memory: readonly Line[]; desk: string | null; area: string | null }): Odd | null {
  if (desk === null) return 'no-desk';
  if (area === null) return 'no-area';
  const fits = isWhole(question) && question.item === String(item) && said.item === question.item && said.desk === question.desk && said.desk === desk && said.area === question.area && said.area === area && said.kind === question.kind && said.print === question.print;
  if (!fits || meaning(question, said) === null) return 'other-question';
  const asked = askedAs(memory, question);
  if (asked !== null && asked !== question.print) return 'not-as-asked';
  return isOvertaken(memory, question, mark) ? 'overtaken' : null;
}
type Odd = 'no-desk' | 'no-area' | 'other-question' | 'not-as-asked' | 'overtaken' | 'came-before';
type Handed = Pick<Answer, 'mark' | 'proof' | 'ended' | 'use' | 'replies' | 'went_back'>;
/** `odd`: why it says nothing about what somebody asked for. `read`: what its text means. */
function judgedBy({ mark, proof: given, ended, use, replies, went_back: back }: Handed, own: Own, { odd, read }: { odd(proof: Proof): Odd | null; read(text: Proof['text']): Pick<Judged, 'means' | 'choice' | 'pick'> | null }): Judged {
  const proof = given as unknown as Proof;
  const [sum, said] = [sumOfText(proof), proof.text];
  const why = typeof own.memory === 'string' ? 'no-memory' : formOf(said) ?? odd(proof);
  const means = why === null ? read(said) : null;
  return {
    mark, person: String(said['person']), at: String(said['at']), words: why === null ? said.words : null, files: why === null ? said.files : [],
    why, means: means?.means ?? null, choice: means?.choice ?? null, pick: means?.pick ?? null, proof, sum, ended, use, replies, wentBack: back ?? null,
  };
}
const linesIn = ({ memory }: Own) => typeof memory === 'string' ? [] : memory;
/** Checks an answer to the question `item`. Nothing that the desk says beside its text is held for a part of it. */
export function judged(answer: Answer, item: number, own: Own): Judged {
  return judgedBy(answer, own, {
    read: (said) => meaning(answer.question, said),
    odd: (proof) => oddIn(answer.question, proof, { item, mark: answer.mark }, { memory: linesIn(own), desk: own.desk, area: own.area }),
  });
}
/**
 * Checks a consent of another area. Its question stays there, so the answer is held against what is about to go out from here: `agreed`
 * is the sum of that. One of the own area never comes this way, for its question is known here and has to be looked at.
 */
export const judgedFromAfar = (answer: Pick<Answer, 'mark' | 'proof'>, { item, agreed }: { item: string; agreed: string }, own: Own): Judged => judgedBy({ ...answer, ended: null, use: null, replies: [] }, own, {
  read: () => ({ means: 'agrees', choice: null, pick: 1 }),
  odd({ text: said }) {
    if (own.desk === null) return 'no-desk';
    if (own.area === null) return 'no-area';
    if (said.item !== item || said.desk !== own.desk || said.area === null || said.area === own.area || said.kind !== 'consent' || said.pick !== 1 || said.agreed !== agreed) return 'other-question';
    return isOvertaken(linesIn(own), { desk: own.desk, item }, answer.mark) ? 'overtaken' : null;
  },
});
/** Checks words to the coordinator. They belong to no question, so they choose nothing and agree to nothing. A desk may hand out the same ones once more under another mark: those say nothing new. */
export const judgedWords = (words: Pick<Answer, 'mark' | 'proof'>, own: Own): Judged => judgedBy({ ...words, ended: null, use: null, replies: [] }, own, {
  read: () => ({ means: 'words', choice: null, pick: null }),
  odd(proof) {
    const { text: said } = proof;
    if (own.desk === null) return 'no-desk';
    if (said.kind !== 'say' || said.item !== 'say' || said.pick !== null || said.agreed !== null) return 'other-question';
    return cameBefore(linesIn(own), { desk: own.desk, mark: words.mark }, sumOfText(proof)) ? 'came-before' : null;
  },
});
/** Whether somebody may act by it. A decision in words is an answer; words to a consent or to steps are none. */
export const isYes = (question: Asked, { why, means, wentBack }: Judged): boolean => why === null && wentBack === null && means !== null && means !== 'declines' && (means !== 'words' || (question.kind === 'decision'));
