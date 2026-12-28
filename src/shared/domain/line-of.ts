const TOKENS = /"(?:[^"\\]|\\.)*"|[{}[\],:]|[^\s{}[\],:"]+/g;

/** On which line of a text of JSON something stands, by the names and places that lead there. When it is not there: whatever would hold it. Of a name that stands there twice the last one counts, as it does for whoever reads the text. */
export function lineOf(text: string, path: readonly (string | number)[]): number {
  /** What is open at this moment, each with the name or the place that is read in it. */
  const open: { list: boolean; at: string | number | null }[] = [];
  let found = 0;
  const looks = (index: number) => { if (open.length <= path.length && open.every(({ at }, n) => at === path[n])) found = index; };
  for (const { 0: token, index } of text.matchAll(TOKENS)) {
    const last = open.at(-1);
    if (token === '}' || token === ']') open.pop();
    else if (token === ',') { if (last) last.at = last.list ? Number(last.at) + 1 : null; }
    else if (token !== ':') {
      if (last && last.list === false && last.at === null) { last.at = JSON.parse(token); looks(index); continue; }
      if (last?.list) looks(index);
      if (token === '{' || token === '[') open.push({ list: token === '[', at: token === '[' ? 0 : null });
    }
  }
  return text.slice(0, found).split('\n').length;
}
