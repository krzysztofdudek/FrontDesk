/** One setting as Engine Room tells it, with no more of it than the page draws. A kind, unit or code that this version does not know stays the word that came. */
export type Value = boolean | number | string;
export type Setting = {
  id: string; of: { kind: string; name: string | null }; label: string; says: string | null;
  value: Value | null; default: Value | null; kind: string;
  min?: number; max?: number; step?: number; unit?: string; currency?: string; decimals?: number; choices?: { value: Value; label: string }[];
  used: number | null; spends: boolean; daily: boolean; can: boolean; why_not: string | null; why_says: string | null;
  set: { by: string | null; on: string | null; since: string; from: string | null } | null;
  until: string | null; then: Value | null;
};
export type Unseen = { rented: number; computer: number; area: number };
export type Settings = { settings: Setting[]; /** So many more are not for this reader. */ unseen: number; /** The same for each kind. A queue before 0.20.0 does not say it, and takes no end beside what was seen. */ unseenBy?: Unseen };

/** What would follow, of which any part may not be known. */
export type Tried = { ends_at: string | null; costs_at_most: number | null; until: string | null; currency: string | null; then: Value | null };

/** One change that is asked for: what shall hold, and what the person saw. */
export type Change = { id: string; kind: string; name: string | null; value: Value; was: Value | null; /** The end that the person saw, of what spends. */ until?: string | null; then?: Value | null };

export const isSame = (one: Setting, { id, kind, name }: { id: string; kind: string; name: string | null }) => one.id === id && one.of.kind === kind && one.of.name === name;
/** After these nobody knows what holds. */
const isUnsure = (code: string) => code === 'connection-ended' || code === 'may-still-hold';

/** What became of one change. `stands`: what the list said of it afterwards, where nobody knows from the answer. */
export type Settled = { id: string; kind: string; name: string | null; value: Value; became: 'set' | 'refused' | 'lost' | 'not-sent'; code: string | null; stands?: Value | null };
const named = ({ id, kind, name, value }: Change) => ({ id, kind, name, value });
/** `refused`: the code, and null where no answer came at all. */
export function settledOf(change: Change, how: 'set' | { refused: string | null }): Settled {
  if (how === 'set') return { ...named(change), became: 'set', code: null };
  return { ...named(change), became: how.refused === null || isUnsure(how.refused) ? 'lost' : 'refused', code: how.refused };
}
export const notSent = (change: Change): Settled => ({ ...named(change), became: 'not-sent', code: null });
/** Nothing of the order went out, and the first says why. */
const noneSent = (changes: readonly Change[], code: string, whose: Change = changes[0]!): Settled[] => changes.map((change) => change === whose ? settledOf(change, { refused: code }) : notSent(change));
/** It no longer fits what is offered. */
export const notOffered = (changes: readonly Change[]) => noneSent(changes, 'not-offered');
export const notRead = (changes: readonly Change[]) => noneSent(changes, 'not-read');
/** Whether the list says something else than the person saw, where Engine Room itself cannot tell: nothing was set, or an end of what spends. */
export const isOtherwise = (one: Setting, { was, until = null, then = null }: Change) => one.spends ? one.value !== was || one.until !== until || one.then !== then : was === null && one.value !== null;
export const changedSince = (changes: readonly Change[], whose: Change) => noneSent(changes, 'changed-meanwhile', whose);
/** Of those that nobody knows of, what the list says now. */
export const stoodIn = (report: readonly Settled[], { settings }: Settings): Settled[] => report.map((one) => { const holds = one.became === 'lost' ? settings.find((each) => isSame(each, one)) : undefined; return holds ? { ...one, stands: holds.value } : one; });

/** The list as it was read last, how the last question went, and what became of the changes, or what would follow of them. */
export type SettingsSeen = { comes: 'here' | 'failed'; code: string | null; list: Settings | null; report?: Settled[]; /** Whether the list was read after the changes. */ read?: boolean; tried?: ({ id: string; kind: string; name: string | null; value: Value } & Tried | null)[]; /** What would follow of several at once. */ together?: Tried | null };
