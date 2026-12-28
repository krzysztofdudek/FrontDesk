/** Reads the letter with which written words begin: `B` alone, or `b, but later`. After the letter stands a comma, a colon or a bracket and then a space or the end, so "a.m. is better" stays words. Says which of so many answers it is, counted from 1, and what is left of the words. */
export function readWords(text, answers) {
  const found = /^\s*([A-Da-d])(?:\s*|[,:)](?:\s+([\s\S]*))?)$/.exec(text);
  const pick = found ? 'ABCD'.indexOf(found[1].toUpperCase()) + 1 : 0;
  return pick > 0 && pick <= answers ? { pick, words: (found[2] ?? '').trim() } : null;
}
