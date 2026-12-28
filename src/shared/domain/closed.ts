import { outside } from '../both/address.js';
import { isSecond, isMoment } from './moment.ts';
import { isAddress } from './spelled.ts';

/** Where something does not fit, and why, so that whoever wrote it can mend that place. */
export type Wrong = { at: string; why: 'missing' | 'unknown' | 'kind' | 'short' | 'long' };
/** A closed form: whatever it does not name is refused, and every text and list has its largest size. */
export type Form<T> = { (one: unknown, at?: string): Wrong | null; readonly of?: T };
export type Of<F> = F extends Form<infer T> ? T : never;

const inside = (at: string, name: string | number) => typeof name === 'number' ? `${at}[${name}]` : at === '' ? name : `${at}.${name}`;
const kind = <T>(fits: (one: unknown) => boolean): Form<T> => (one, at = '') => fits(one) ? null : { at, why: 'kind' };
const sized = (size: number, at: string, most: number, least: number): Wrong | null => size < least ? { at, why: 'short' } : size > most ? { at, why: 'long' } : null;

/** Half a letter can be neither signed nor written down. A text of nothing but spaces says nothing. */
export const text = (most: number): Form<string> => (one, at = '') =>
  typeof one !== 'string' || !one.isWellFormed() ? { at, why: 'kind' } : one.trim() === '' ? { at, why: 'short' } : sized(one.length, at, most, 1);
export const whole = (least: number, most = Number.MAX_SAFE_INTEGER): Form<number> => kind((one) => Number.isSafeInteger(one) && Number(one) >= least && Number(one) <= most);
export const yesOrNo: Form<boolean> = kind((one) => typeof one === 'boolean');
export const only = <const T extends string | number | boolean>(...ones: readonly T[]): Form<T> => kind((one) => ones.some((is) => is === one));
export const spelled = (how: RegExp): Form<string> => kind((one) => typeof one === 'string' && how.test(one));
export const sum = spelled(/^[\da-f]{64}$/);
export const moment: Form<string> = kind(isMoment);
export const second: Form<string> = kind(isSecond);
export const address: Form<string> = (one, at = '') => outside(one) === null ? { at, why: 'kind' } : sized(String(one).length, at, 2000, 1);
/** The address of a page of Front Desk, which on a computer alone has no certificate. */
export const pageAddress: Form<string> = kind(isAddress);
export const orNull = <T>(form: Form<T>): Form<T | null> => (one, at = '') => one === null ? null : form(one, at);
export const list = <T>(form: Form<T>, most: number, least = 0): Form<readonly T[]> => (one, at = '') => {
  if (!Array.isArray(one)) return { at, why: 'kind' };
  const size = sized(one.length, at, most, least);
  if (size) return size;
  for (const [n, each] of one.entries()) { const wrong = form(each, inside(at, n)); if (wrong) return wrong; }
  return null;
};
type Shape = Readonly<Record<string, Form<unknown>>>;
type Fields<S extends Shape> = { -readonly [Name in keyof S]: Of<S[Name]> };
type Maybe<S extends Shape> = { -readonly [Name in keyof S]?: Of<S[Name]> };
/** `may`: what only a desk says that went back to a copy. Such a field is not there at all when there is nothing to say, never `null`, so every other desk sends what it always sent. */
export const closed = <const S extends Shape, const M extends Shape = {}>(shape: S, may?: M): Form<Fields<S> & Maybe<M>> => (one, at = '') => {
  if (typeof one !== 'object' || one === null || Array.isArray(one)) return { at, why: 'kind' };
  const has = new Map(Object.entries(one));
  for (const [name, form] of Object.entries(shape)) {
    const wrong: Wrong | null = has.has(name) ? form(has.get(name), inside(at, name)) : { at: inside(at, name), why: 'missing' };
    if (wrong) return wrong;
  }
  for (const [name, form] of Object.entries(may ?? {})) {
    const wrong: Wrong | null = has.has(name) ? form(has.get(name), inside(at, name)) : null;
    if (wrong) return wrong;
  }
  const other = [...has.keys()].find((name) => !Object.hasOwn(shape, name) && !Object.hasOwn(may ?? {}, name));
  return other === undefined ? null : { at: inside(at, other.slice(0, 60)), why: 'unknown' };
};
/** What the fields say together, once each of them fits. `holds` names the field that does not. */
export const also = <T>(form: Form<T>, holds: (one: T) => string | null): Form<T> => (one, at = '') => {
  const wrong = form(one, at);
  if (wrong) return wrong;
  const field = holds(one as T);
  return field === null ? null : { at: inside(at, field), why: 'kind' };
};
/** One of several forms, by the word that stands in the field `by`. */
export const either = <const S extends Readonly<Record<string, Form<unknown>>>>(by: string, forms: S): Form<Of<S[keyof S]>> => (one, at = '') => {
  const said = typeof one === 'object' && one !== null ? new Map(Object.entries(one)).get(by) : undefined;
  const form = Object.entries(forms).find(([name]) => name === said)?.[1];
  return form ? form(one, at) : { at: inside(at, by), why: said === undefined ? 'missing' : 'unknown' };
};
