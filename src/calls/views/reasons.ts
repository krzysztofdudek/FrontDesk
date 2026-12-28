import { mayAnswer, maySee, type Seer } from '../../people/offers.ts';
import { waitsFor } from '../../shared/both/answers.js';
import { wallOf } from '../../shared/both/hours.js';
import type { Reason } from '../domain/book.ts';
import { filled, type Sentences } from '../domain/call.ts';

type Item = { area: string; project: string; item: string; kind: string; print: string; for: string | null; shown: { short: string; stands: string | null; stands_short: string | null }; now: { later: unknown } };
/** What the other areas made for this person, each by a view of its own. */
export type Parts = {
  waits: readonly Item[];
  log: readonly { id: string; key?: string | null; replies?: readonly unknown[]; question?: { item: string; print: string } }[];
  /** What is broken. `own`: it belongs to their own area. */
  alarms: readonly { id: string; area: string; from: string; text: string; night: boolean; over: string | null; opened: string | null; own: boolean }[];
};

/** Everything for which this person can be called now, with the number that stands on the icon. */
export function reasonsFor(who: Seer, { waits, log, alarms }: Parts, says: Sentences, zone: string): { reasons: readonly Reason[]; waits: number } {
  const now = waits.filter((one) => one.now.later === null && maySee(who, one));
  const mine = now.filter((one) => mayAnswer(who, one));
  const hour = (moment: string) => { const at = wallOf(moment, zone); return `${at.hour}:${String(at.minute).padStart(2, '0')}`; };
  /** Of another area only its name is said, for a notification lies open on a table. */
  const saysOf = ({ area, project, shown }: Item) => area === who.areas[0] ? { title: project, text: [shown.short, shown.stands_short].filter(Boolean).join('\n') } : { title: area, text: says.waitsForYou };
  const questions = mine.map((one) => ({ row: one.item, mark: one.print, ...saysOf(one), urgent: one.shown.stands !== null, alone: false, again: log.some(({ key, replies = [], question }) => (Boolean(key) || replies.length > 0) && question?.item === one.item && question.print === one.print) }));
  /** The first line is what they read on the device. */
  const broken = alarms.filter(({ over, opened }) => over === null && opened === null).map(({ id, area, from, text, night, own }) => ({ row: id, mark: id, ...own ? { title: from, text: text.trim().split('\n')[0] ?? '' } : { title: area, text: says.broken.one }, urgent: night, alone: false, alarm: true as const }));
  return { reasons: [...questions, ...broken], waits: waits.filter((one) => maySee(who, one) && waitsFor(one, who.name)).length };
}
