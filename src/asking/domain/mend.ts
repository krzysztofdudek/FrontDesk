import { KINDS, QUESTION, type Question } from '../../questions/offers.ts';
import type { Wrong } from '../../shared/domain/closed.ts';
import type { Unfit } from './unfit.ts';

/**
 * What is wrong with something that was typed, by the place where it stands. A file that is meant has its path in `path`. `typed`: it
 * stands in no question, but in the typed line itself. `two-advised`: more than one answer is recommended. `odd`: it belongs
 * to another kind of question. `no-choice`: it is none of the answers.
 */
export type Mend = Unfit | { at: string; why: Wrong['why'] | 'no-file' | 'closed-file' | 'no-json' | 'no-project' | 'two-advised' | 'odd' | 'no-choice'; /** Of a text that is too long: how long it is, and how long it may be. */ size?: { is: number; most: number }; path?: string; typed?: true };

const OPTION = { choice: 'x', leads: 'x', recommended: null, preview: [] };
/** A question of each kind with nothing wrong in it, for which nothing waits. */
const fine = (kind: Question['kind']): Record<string, unknown> => ({
  kind, short: 'x', text: 'x', context: 'x', details: null, options: kind === 'decision' ? [OPTION, OPTION] : [], agree: kind === 'consent' ? { text: 'x', place: 'x', to: 'x' } : null,
  steps: kind === 'steps' ? [{ text: 'x', open: null, copy: null }] : [], does: null, files: [], links: [], weight: 0, stands: null, stands_short: null, meanwhile: null, without: null,
  permanent: kind === 'consent', permanent_says: null, by: null, was: null,
});
/** What is wrong in this field alone. A field that hangs on another one is wrong only when it fits neither way. */
function wrongIn(kind: Question['kind'], name: string, value: unknown): Wrong | null {
  const both = [{}, { weight: 1, stands: 'x' }].map((more) => {
    const { [name]: _, ...rest }: Record<string, unknown> = { ...fine(kind), ...more };
    const wrong = QUESTION(value === undefined ? rest : { ...rest, [name]: value });
    return wrong && (wrong.at === name || /^[.[]/.test(wrong.at.slice(name.length))) && wrong.at.startsWith(name) ? wrong : null;
  });
  return both.every((one) => one !== null) ? both[0] ?? null : null;
}
const isObject = (one: unknown): one is Record<string, unknown> => typeof one === 'object' && one !== null;
/** The same thing with another text at this place. */
function withText(one: unknown, [name, ...way]: readonly string[], put: string): unknown {
  if (name === undefined) return put;
  if (Array.isArray(one)) return one.map((each: unknown, n) => String(n) === name ? withText(each, way, put) : each);
  return isObject(one) ? { ...one, [name]: withText(one[name], way, put) } : one;
}
/** The way to a place inside its field. */
const wayTo = ({ at }: Wrong) => at.split(/[.[\]]+/).filter((one) => one !== '').slice(1);
/** How long the text is that is too long, and how long it may be. The form alone knows that, so it is asked. */
function measured(wrong: Wrong, fits: (put: string) => boolean, value: unknown): Mend {
  const text = wayTo(wrong).reduce<unknown>((one, name) => isObject(one) ? one[name] : null, value);
  if (wrong.why !== 'long' || typeof text !== 'string') return wrong;
  let [most, over] = [0, text.length];
  while (over - most > 1) { const half = Math.floor((most + over) / 2); if (fits('x'.repeat(half))) most = half; else over = half; }
  return { ...wrong, size: { is: text.length, most } };
}
/** Everything that is wrong with a question, so that whoever wrote it mends it once. The form itself stops at the first thing. */
export function allWrong(question: Readonly<Record<string, unknown>>): Mend[] {
  const kind = KINDS.find((one) => one === question['kind']);
  if (!kind) return [QUESTION(question)].filter((one) => one !== null);
  /** With how long a text may be in this place. */
  const told = (name: string, value: unknown, wrong: Wrong): Mend => measured(wrong, (put) => wrongIn(kind, name, withText(value, wayTo(wrong), put))?.at !== wrong.at, value);
  const wrongs = [...new Set([...Object.keys(fine(kind)), ...Object.keys(question)])].flatMap((name): Mend[] => {
    const value = question[name];
    const each = Array.isArray(value) ? value.flatMap((one, n) => {
      const alone = name === 'options' ? [one, OPTION] : [one];
      const wrong = wrongIn(kind, name, alone);
      return wrong && wrong.at !== name ? [{ ...told(name, alone, wrong), at: wrong.at.replace('[0]', `[${n}]`) }] : [];
    }) : [];
    const whole = each.length > 0 ? null : wrongIn(kind, name, value);
    return whole ? [told(name, value, whole)] : each;
  });
  const { options } = question;
  const advised = Array.isArray(options) ? options.filter((one: unknown) => typeof (one as { recommended?: unknown } | null)?.recommended === 'string').length : 0;
  const last = wrongs.length === 0 ? QUESTION(question) : null;
  return [...wrongs, ...last ? [last] : [], ...advised > 1 ? [{ at: 'options', why: 'two-advised' as const }] : []];
}
