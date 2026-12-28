import { isOf, type Fields } from './fits.ts';
import { isMoment } from './moment.ts';
import { done, refuse, type Result } from './result.ts';

/** The lines of a journal: each has the number of its form, a kind and a moment, and `fields` says what else a kind must have. */
export function linesOf<Line extends { kind: string; at: string }>(form: number, fields: Readonly<Record<Line['kind'], Fields>>) {
  return {
    write: (line: Line) => JSON.stringify({ form, ...line }),
    read(text: string): Result<Line> {
      let said: Record<string, unknown> | null;
      try { said = JSON.parse(text); } catch { return refuse('damaged-line'); }
      const must = Object.entries<Fields>(fields).find(([kind]) => kind === said?.['kind'])?.[1];
      if (!said || said['form'] !== form || !must || !isMoment(said['at']) || !isOf(must)(said)) return refuse('damaged-line');
      const { form: _, ...line } = said;
      return done(line as unknown as Line);
    },
  };
}
