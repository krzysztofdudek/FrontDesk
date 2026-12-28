import { unseenIn } from '../../shared/both/letters.js';
import { hasSecret } from './secrets.ts';

/** Why a text may not go to a person. `wording`: the computer has a rule of its own against it, and says why. */
export type Unfit = { at: string; why: 'secret' | 'unseen' } | { at: string; why: 'wording'; says: string };
/** What this computer lets nobody write to a person: a pattern, the places where it holds, and the sentence that the agent hears behind the name of the place. `{it}` in it stands for what was found. */
export type Rule = { pattern: RegExp; in: readonly string[]; says: string };
/** `asks`: how a question to a person sounds here, beside what is known of English. */
export type Wording = { refuses: readonly Rule[]; asks: readonly RegExp[] };
export const NO_WORDING: Wording = { refuses: [], asks: [] };

/** Every text in it, each with its place. */
function* texts(one: unknown, at = ''): Generator<{ at: string; text: string }> {
  if (typeof one === 'string') yield { at, text: one };
  else if (Array.isArray(one)) for (const [n, each] of one.entries()) yield* texts(each, `${at}[${n}]`);
  else if (typeof one === 'object' && one !== null) for (const [name, each] of Object.entries(one)) yield* texts(each, at === '' ? name : `${at}.${name}`);
}
/** Everything in it that no person may be sent, each place once. `placeOf`: the name of a place in the rules, where another call has a text at the same one. */
export function unfit(whole: unknown, { refuses }: Wording, placeOf = (at: string) => at): Unfit[] {
  return [...texts(whole)].flatMap(({ at, text }): Unfit[] => {
    if (hasSecret(text)) return [{ at, why: 'secret' }];
    if (unseenIn(text) > 0) return [{ at, why: 'unseen' }];
    const place = placeOf(at.replace(/\[\d+\]/g, ''));
    for (const { pattern, says } of refuses.filter((one) => one.in.includes(place))) {
      const found = pattern.exec(text);
      if (found) return [{ at, why: 'wording', says: says.replaceAll('{it}', found[0].trim()) }];
    }
    return [];
  });
}
