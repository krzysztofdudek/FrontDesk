import { anObject, isOf, isText, listOf, type Fits } from '../../shared/domain/fits.ts';
import type { Setting, Settings, Tried, Unseen, Value } from '../domain/settings.ts';

export const FORM = 1;

type Said = Readonly<Record<string, unknown>>;
const isNumber = (one: unknown): one is number => typeof one === 'number' && Number.isFinite(one);
const isMoment = (one: unknown): one is string => typeof one === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/.test(one) && !Number.isNaN(Date.parse(one));
const moment = (one: unknown) => (isMoment(one) ? new Date(one).toISOString() : null);
const valueOf = (one: unknown): Value | null => (typeof one === 'boolean' || isNumber(one) || typeof one === 'string' && one.length <= LONGEST_NAME ? one : null);

/** A label and a sentence come from outside, so each is one line and no longer than anybody reads on a phone. */
const [LABEL, SAYS, LONGEST_NAME] = [60, 220, 200];
function line(one: unknown, most: number): string | null {
  if (typeof one !== 'string') return null;
  /** A mark that turns the direction of writing would let words from outside reorder what stands beside them. */
  const flat = one.replace(/\p{Bidi_Control}/gu, '').replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, ' ').trim();
  if (flat === '') return null;
  const signs = [...flat];
  return signs.length > most ? `${signs.slice(0, most - 1).join('').trimEnd()}…` : flat;
}
/** An id and a name go back to Engine Room as they came, so one that cannot is no setting. */
const isId: Fits = (one) => typeof one === 'string' && /^[^-\s\p{Cc}][^\s\p{Cc}]{0,99}$/u.test(one);
const isName: Fits = (one) => one === null || typeof one === 'string' && one.trim() !== '' && one.length <= LONGEST_NAME && !/\p{Cc}/u.test(one);
const isEntry = isOf({ id: isId, of: isOf({ kind: isText, name: isName }), kind: isText });

function settingOf(one: unknown): Setting | null {
  if (!isEntry(one)) return null;
  const said = one as Said;
  const of = said['of'] as Said;
  const set = anObject(said['set']) ? said['set'] as Said : null;
  const numbers = Object.fromEntries(['min', 'max', 'step'].flatMap((name) => (isNumber(said[name]) ? [[name, said[name]]] : [])));
  const choices = Array.isArray(said['choices']) ? said['choices'].filter(anObject).flatMap((each) => { const { value, label } = each as Said; const its = valueOf(value); return its === null ? [] : [{ value: its, label: line(label, LABEL) ?? String(its) }]; }) : null;
  const since = set && moment(set['since']);
  return {
    id: said['id'] as string, of: { kind: of['kind'] as string, name: of['name'] as string | null }, label: line(said['label'], LABEL) ?? line(said['id'], LABEL)!, says: line(said['says'], SAYS),
    value: valueOf(said['value']), default: valueOf(said['default']), kind: line(said['kind'], LABEL) ?? '', ...numbers,
    ...typeof said['unit'] === 'string' && { unit: line(said['unit'], LABEL) ?? '' }, ...typeof said['currency'] === 'string' && { currency: line(said['currency'], LABEL) ?? '' },
    ...isNumber(said['decimals']) && Number.isInteger(said['decimals']) && said['decimals'] >= 0 && said['decimals'] <= 6 && { decimals: said['decimals'] }, ...choices && { choices },
    used: isNumber(said['used']) ? said['used'] : null, spends: said['spends'] === true, daily: said['daily'] === true, can: said['can'] === true,
    why_not: line(said['why_not'], LABEL), why_says: line(said['why_says'], SAYS),
    set: set && since ? { by: line(set['by'], LABEL), on: line(set['on'], LABEL), since, from: line(set['from'], LABEL) } : null,
    until: moment(said['until']), then: valueOf(said['then']),
  };
}

const parsed = (text: string): Said | null => { try { const said: unknown = JSON.parse(text); return anObject(said) ? said as Said : null; } catch { return null; } };

const KINDS = ['rented', 'computer', 'area'] as const;
/** One that cannot be read counts where its kind can be read, and else with the areas. */
function unseenByOf(one: unknown, unread: readonly Said[]): Unseen | null {
  if (!anObject(one) || !KINDS.every((kind) => Number.isSafeInteger((one as Said)[kind]) && ((one as Said)[kind] as number) >= 0)) return null;
  const of = (entry: Said) => { const kind = anObject(entry['of']) ? (entry['of'] as Said)['kind'] : null; return KINDS.find((each) => each === kind) ?? 'area'; };
  return Object.fromEntries(KINDS.map((kind) => [kind, ((one as Said)[kind] as number) + unread.filter((entry) => of(entry) === kind).length])) as Unseen;
}

export type Listed = { kind: 'listed'; list: Settings } | { kind: 'refused'; code: string };
/** Null where this version cannot read it. */
export function readList(text: string): Listed | null {
  const said = parsed(text);
  if (!said || said['form'] !== FORM) return null;
  if (typeof said['refused'] === 'string') return { kind: 'refused', code: line(said['refused'], LABEL) ?? '' };
  if (!listOf(anObject)(said['settings'])) return null;
  const all = (said['settings'] as unknown[]).map(settingOf);
  const read = all.filter((one) => one !== null);
  const unread = (said['settings'] as Said[]).filter((_, n) => all[n] === null);
  /** What cannot be read is counted with what may not be shown, so that nothing is left out without a word. */
  const unseenBy = unseenByOf(said['hidden_of'], unread);
  return { kind: 'listed', list: { settings: read, unseen: (isNumber(said['hidden']) ? said['hidden'] : 0) + unread.length, ...unseenBy && { unseenBy } } };
}

export type Came = { kind: 'set'; setting: Setting } | { kind: 'refused'; code: string; setting: Setting | null } | { kind: 'tried'; tried: Tried };
export function readSet(text: string): Came | null {
  const said = parsed(text);
  if (!said || said['form'] !== FORM) return null;
  const setting = said['setting'] === undefined ? null : settingOf(said['setting']);
  if (typeof said['refused'] === 'string') return { kind: 'refused', code: line(said['refused'], LABEL) ?? '', setting };
  if (setting) return { kind: 'set', setting };
  if (!('ends_at' in said) && !('costs_at_most' in said)) return null;
  const costs = said['costs_at_most'];
  return { kind: 'tried', tried: { ends_at: moment(said['ends_at']), costs_at_most: isNumber(costs) && costs >= 0 ? costs : null, until: moment(said['until']), currency: line(said['currency'], LABEL), then: valueOf(said['then']) } };
}
