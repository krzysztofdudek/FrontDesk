import { CALL, CALL_MOST, REFUSED, REPLIES, type Call, type CallOf, type Refused, type ReplyTo } from '../../questions/offers.ts';
import type { WentBack } from '../../shared/domain/went-back.ts';
import type { Mend } from '../domain/mend.ts';
import type { Unbelieved } from './believe.ts';
import type { Lost, Reached } from './reach.ts';

/** What a call says beside its name and its form. */
export type Free<Do extends Call['do']> = Omit<CallOf<Do>, 'do' | 'form' | 'id'>;
/** Why a call brought nothing. `mend`: it never left, for the desk could not read it. */
export type Unheard = { is: 'mend'; mends: readonly Mend[] } | { is: Lost | 'other-version' } | Unbelieved | { is: 'refused'; refused: Refused };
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
/** The replies in which a desk that went back to a copy says so. */
const SAYS_BACK: ReadonlySet<Call['do']> = new Set(['round', 'show', 'look', 'answers'] as const);
/** Sends one call to the desk. `id` stands in one that changes something. */
export async function callDesk<Do extends Call['do']>(to: Pick<Reached, 'send' | 'believes'>, what: Do, more: Free<Do>, id?: string, /** The thread of this call and how it stands, which a desk that does not look for it passes over. */ about?: string): Promise<Heard<ReplyTo<Do>>> {
  const whole = { do: what, form: 1, ...id === undefined ? {} : { id }, ...more };
  const wrong = CALL(whole);
  if (wrong) return not({ is: 'mend', mends: [{ ...wrong, typed: true }] });
  const body = new TextEncoder().encode(JSON.stringify(whole));
  if (body.length > CALL_MOST) return not({ is: 'mend', mends: [{ at: '', why: 'long' }] });
  const came = heard(what, await to.send('computer', body, about));
  if (!came.ok || !SAYS_BACK.has(what)) return came;
  const wrongDesk = await to.believes((came.value as { went_back?: WentBack }).went_back ?? null);
  return wrongDesk === null ? came : not(wrongDesk);
}
