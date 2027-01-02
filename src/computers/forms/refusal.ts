/** Its sentences carry no number. This is the first wording that was read here, that of its version 0.4.3. */
export const FORM = 1;

/** What Engine Room writes beside an answer when it does not do what it was asked. It has no form for a program there, so these are its sentences for people. */
const SAYS = /^lease: ([^\n]+?)\. Nothing (?:changed|ran)\n?$/;
/** Its queue is silent or cannot be reached. That is no refusal, and is worth one more try. */
const SILENT = / does not answer$/;
const CODES: readonly (readonly [RegExp, string])[] = [
  /** The rest of that sentence names the service, and may change with it. */
  [/^renting needs the key of an account\b/, 'needs-key'],
  [/^nobody here knows a computer of that name$/, 'unknown-group'],
  [/ decides only about itself\b/, 'may-not-steer'],
  [/ only on the computer that keeps the queue$/, 'may-not-steer'],
  [/^only somebody at the computer that keeps the queue can say this\. Type it there$/, 'may-not-steer'],
];
/** A longer text is no reason that somebody reads on a phone. */
const LONGEST = 300;

/** The code of a refusal, or its own words where nobody has a code for them. Null when it does not say that nothing changed, for then nobody knows. */
export function readRefusal(written: string): string | null {
  const says = SAYS.exec(written)?.[1] ?? null;
  if (says === null || SILENT.test(says)) return null;
  return CODES.find(([known]) => known.test(says))?.[1] ?? says.slice(0, LONGEST);
}
