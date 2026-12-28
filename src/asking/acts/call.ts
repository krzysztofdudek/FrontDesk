import { CALL, CALL_MOST, REFUSED, REPLIES, type Call, type CallOf, type Refused, type ReplyTo } from '../../questions/offers.ts';
import type { Mend } from '../domain/mend.ts';
import type { Lost, Reached } from './reach.ts';

/** What a call says beside its name and its form. */
export type Free<Do extends Call['do']> = Omit<CallOf<Do>, 'do' | 'form' | 'id'>;
/** Why a call brought nothing. `mend`: it never left, for the desk could not read it. */
export type Unheard = { is: 'mend'; mends: readonly Mend[] } | { is: Lost | 'other-version' } | { is: 'refused'; refused: Refused };
export type Heard<T> = { ok: true; value: T } | { ok: false; not: Unheard };

const not = (one: Unheard) => ({ ok: false as const, not: one });
/** What the desk says to a call, read by the form that both sides share. */
export function heard<Do extends Call['do']>(what: Do, bytes: Uint8Array | Lost): Heard<ReplyTo<Do>> {
  if (typeof bytes === 'string') return not({ is: bytes });
  let said: unknown;
  try { said = JSON.parse(new TextDecoder().decode(bytes)); } catch (error) { if (error instanceof SyntaxError) return not({ is: 'other-version' }); throw error; }
  if (REFUSED(said) === null) return not({ is: 'refused', refused: said as Refused });
  return REPLIES[what](said) === null ? { ok: true, value: said as ReplyTo<Do> } : not({ is: 'other-version' });
}
/** Sends one call to the desk. `id` stands in one that changes something. */
export async function callDesk<Do extends Call['do']>(to: Pick<Reached, 'send'>, what: Do, more: Free<Do>, id?: string): Promise<Heard<ReplyTo<Do>>> {
  const whole = { do: what, form: 1, ...id === undefined ? {} : { id }, ...more };
  const wrong = CALL(whole);
  if (wrong) return not({ is: 'mend', mends: [{ ...wrong, typed: true }] });
  const body = new TextEncoder().encode(JSON.stringify(whole));
  return body.length > CALL_MOST ? not({ is: 'mend', mends: [{ at: '', why: 'long' }] }) : heard(what, await to.send('computer', body));
}
