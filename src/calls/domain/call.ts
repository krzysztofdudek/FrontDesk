import { marked } from '../../shared/both/letters.js';
import type { Reason } from './book.ts';
import { own } from '../../shared/both/own.js';

/** The sentences that a call needs. Whoever puts the desk together hands them in. */
export type Sentences = Readonly<Record<'name' | 'waitsForYou' | 'answeredYou' | 'agentAnswered', string>> & Readonly<Record<'waits' | 'broken', { one: string; many: string }>>;
/** What the worker of the page reads: `item` is what a touch opens, and `waits` the number on the icon. */
export type Said = { title: string; text: string; item: string | null; waits: number; over: readonly string[] };

export const filled = (sentence: string, values: Readonly<Record<string, string | number>>) => sentence.replace(/\{(\w+)\}/g, (hole, name) => `${own(values, name) ?? hole}`);

/** So much of a text a device shows at most. What cannot be seen or turns the writing is marked there as on the page. */
const LONGEST = 300;
const cut = (text: string) => { const whole = marked(text); const letters = [...whole]; return letters.length > LONGEST ? `${letters.slice(0, LONGEST - 1).join('')}…` : whole; };
/** A service takes no long text, and a device shows no more than a few notifications. */
const OVER_MOST = 20;

/** Several questions are one call, and so is all that is broken. Whatever is neither stands alone. `replaces`: of two with the same word a device that was switched off gets only the later one. */
export function callsOf(reasons: readonly Reason[], { waits, over }: { waits: number; over: readonly string[] }, { name, waits: { many }, broken }: Sentences): { said: Said; urgent: boolean; replaces: string; reasons: readonly Reason[] }[] {
  const [questions, alarms] = [reasons.filter(({ alone, alarm }) => !alone && !alarm), reasons.filter(({ alarm }) => alarm)];
  const each = [...reasons.filter(({ alone }) => alone).map((one) => [one]), questions, alarms].filter(({ length }) => length > 0);
  return each.map((these) => {
    const isBroken = these === alarms;
    const [first] = these;
    const about = these.length === 1 && first ? { title: cut(first.title), text: cut(first.text), item: first.row } : { title: name, text: isBroken ? filled(broken.many, { n: these.length }) : filled(many, { n: waits }), item: null };
    return { replaces: about.item ?? (isBroken ? 'broken' : 'questions'), said: { ...about, waits, over: over.slice(-OVER_MOST) }, urgent: these.some(({ urgent }) => urgent), reasons: these };
  });
}
