/** What a command takes: so many words that stand by themselves, words of a closed list, names with a value behind them, such names that may come more than once, and names behind which all that is no name belongs to them. */
export type Takes = { given?: number; words?: readonly string[]; values?: readonly string[]; many?: readonly string[]; lists?: readonly string[] };
export type Line = { given: readonly string[]; words: ReadonlySet<string>; values: ReadonlyMap<string, string>; many: readonly string[]; lists: ReadonlyMap<string, readonly string[]> };

/** The typed words in their places, or the first one that has none. */
export function placed(typed: readonly string[], { given = 0, words = [], values = [], many = [], lists = [] }: Takes): Line | { odd: string } {
  const line = { given: [] as string[], words: new Set<string>(), values: new Map<string, string>(), many: [] as string[], lists: new Map<string, string[]>() };
  for (let at = 0; at < typed.length; at += 1) {
    const [word, next] = [typed[at] ?? '', typed[at + 1]];
    if (values.includes(word) && next !== undefined && !line.values.has(word)) { line.values.set(word, next); at += 1; }
    else if (many.includes(word) && next !== undefined) { line.many.push(next); at += 1; }
    else if (lists.includes(word) && next !== undefined && !next.startsWith('--')) {
      const all = line.lists.get(word) ?? [];
      line.lists.set(word, all);
      for (; typed[at + 1] !== undefined && !typed[at + 1]?.startsWith('--'); at += 1) all.push(typed[at + 1] ?? '');
    }
    else if (words.includes(word)) line.words.add(word);
    else if (line.given.length < given && (word === '-' || !word.startsWith('-'))) line.given.push(word);
    else return { odd: word };
  }
  return line;
}

/** `141/2`: the answer 2 to the question 141. `C141`: somebody else closed that question. `W12`: words that a person wrote to the coordinator. `Q141`: the news of a question. */
export type Mark = { mark: string; item: number | null; talk: boolean; closes: boolean };
export const markIn = (typed: string): Mark | null => {
  const [, item, over, talk] = /^(?:([1-9]\d{0,8})\/\d{1,6}|C([1-9]\d{0,8})|([WQ])\d{1,9})$/.exec(typed) ?? [];
  const about = item ?? over;
  return about !== undefined ? { mark: typed, item: Number(about), talk: false, closes: over !== undefined } : talk !== undefined ? { mark: typed, item: null, talk: talk === 'W', closes: false } : null;
};
export const numberIn = (typed: string): number | null => /^[1-9]\d{0,8}$/.test(typed) ? Number(typed) : null;
/** A moment as somebody types it, with its zone. Without one nobody knows which hour is meant. */
export const momentIn = (typed: string): string | null => /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:?\d\d)$/.test(typed) && !Number.isNaN(Date.parse(typed)) ? new Date(typed).toISOString() : null;
/** An hour as a clock on the wall shows it, such as 8:52, counted from midnight. */
export const hourIn = (typed: string): number | null => { const [, hour, minute] = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(typed) ?? []; return hour === undefined ? null : Number(hour) + Number(minute) / 60; };
