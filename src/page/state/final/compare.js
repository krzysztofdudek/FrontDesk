import { paragraphsOf } from '../../../shared/both/marks.js';

/** What of a text differs from the one that the person saw before. */


/** Above this many pairs of paragraphs a phone would stand still; then those between the equal beginning and the equal end all count as changed. */
const PAIRS_MOST = 1_000_000;

/** The longest row of paragraphs that both texts have, as pairs of places. */
function common(before, now) {
  if (before.length * now.length > PAIRS_MOST) return [];
  const best = Array.from({ length: before.length + 1 }, () => new Array(now.length + 1).fill(0));
  for (let i = before.length - 1; i >= 0; i -= 1) for (let j = now.length - 1; j >= 0; j -= 1) best[i][j] = before[i] === now[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  const pairs = [];
  for (let i = 0, j = 0; i < before.length && j < now.length;) {
    if (before[i] === now[j]) { pairs.push([i, j]); i += 1; j += 1; } else if (best[i + 1][j] >= best[i][j + 1]) i += 1; else j += 1;
  }
  return pairs;
}

/** Each paragraph that stands there now, with the one it took the place of. `text` is null where a paragraph is gone. `at` is its place in the text of now. */
export function paragraphsAgainst(before, text) {
  const now = paragraphsOf(text);
  const same = (at) => ({ text: now[at], at, before: null, differs: false });
  if (before === null) return now.map((_one, at) => same(at));
  const old = paragraphsOf(before);
  let head = 0;
  while (head < Math.min(old.length, now.length) && old[head] === now[head]) head += 1;
  let tail = 0;
  while (tail < Math.min(old.length, now.length) - head && old.at(-1 - tail) === now.at(-1 - tail)) tail += 1;
  const pairs = common(old.slice(head, old.length - tail), now.slice(head, now.length - tail)).map(([i, j]) => [i + head, j + head]);
  const out = now.slice(0, head).map((_one, at) => same(at));
  let [i, j] = [head, head];
  for (const [a, b] of [...pairs, [old.length - tail, now.length - tail]]) {
    for (let step = 0; step < Math.max(a - i, b - j); step += 1) out.push({ text: j + step < b ? now[j + step] : null, at: j + step < b ? j + step : null, before: i + step < a ? old[i + step] : null, differs: true });
    if (b < now.length) out.push(same(b));
    [i, j] = [a + 1, b + 1];
  }
  for (let at = j; at < now.length; at += 1) out.push(same(at));
  return out;
}

/** The files of before that have none of now any more. Each file of now stands for one, first for the very same and then for one of its name. */
function goneOf(before, now) {
  let left = now;
  const without = (files, isIt) => files.filter((was) => { const found = left.findIndex((file) => isIt(file, was)); if (found >= 0) left = left.toSpliced(found, 1); return found < 0; });
  return without(without(before, (file, was) => file.name === was.name && file.sha256 === was.sha256), (file, was) => file.name === was.name);
}

/** What was seen before, beside a text of now; only what differs is said. */
export function againstSeen(seen, { agree, files, does = null }) {
  if (seen === null) return { paragraphs: paragraphsAgainst(null, agree.text), blank: false, to: null, place: null, files: new Set(), gone: [], does: null, seenAt: null };
  const same = (file) => seen.files.some((was) => was.name === file.name && was.sha256 === file.sha256 && was.goes_out === file.goes_out);
  const paragraphs = paragraphsAgainst(seen.agree.text, agree.text);
  return {
    paragraphs,
    /** Between paragraphs only the empty lines are others. */
    blank: seen.agree.text !== agree.text && paragraphs.every(({ differs }) => !differs),
    to: seen.agree.to === agree.to ? null : seen.agree.to,
    place: seen.agree.place === agree.place ? null : seen.agree.place,
    files: new Set(files.filter((file) => !same(file))),
    gone: goneOf(seen.files, files),
    /** What an answer did before. Whoever saw it before this page kept that hears nothing of it. */
    does: seen.signs && seen.signs.does !== does ? seen.signs : null,
    seenAt: seen.at,
  };
}
