/** Where a text of an agent falls apart: into paragraphs, and into parts under a heading. Code between two fences stays whole. */

/** Only a line that holds nothing else but the name of a language, so that no word goes unseen. */
const FENCE = /^```\w{0,20}[ \t]*$/;
export const isFence = (line) => FENCE.test(line);
const EMPTY = /^[ \t]*$/;
const PART = /^##[ \t]+(?=\S)/;

/** Each line, with whether it stands between fences. A fence itself belongs to its code. */
export function linesOf(text) {
  let inCode = false;
  return text.split('\n').map((line) => { const fence = isFence(line); const of = { line, inCode: inCode || fence }; if (fence) inCode = !inCode; return of; });
}

export function paragraphsOf(text) {
  const out = [[]];
  for (const { line, inCode } of linesOf(text)) if (!inCode && EMPTY.test(line)) out.push([]); else out.at(-1).push(line);
  return out.map((lines) => lines.join('\n')).filter((one) => one.trim() !== '');
}

/** What stands before the first heading of the second rank, and each part under one. */
export function partsOf(text) {
  const out = [{ title: '', lines: [] }];
  for (const { line, inCode } of linesOf(text)) if (!inCode && PART.test(line)) out.push({ title: line.replace(PART, ''), lines: [] }); else out.at(-1).lines.push(line);
  const [before, ...parts] = out.map(({ title, lines }) => ({ title, text: lines.join('\n') }));
  return { before: before.text, parts };
}
