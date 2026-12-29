import { mayAnswer, maySee, type Seer } from '../../people/offers.ts';
import { waitsFor } from '../../shared/both/answers.js';
import { wallOf } from '../../shared/both/hours.js';
import type { Reason } from '../domain/book.ts';
import { filled, type Sentences } from '../domain/call.ts';
import { HOUR, later, MINUTE } from '../../shared/domain/moment.ts';

type Item = { area: string; project: string; item: string; kind: string; print: string; for: string | null; shown: { short: string; stands: string | null; stands_short: string | null }; now: { later: unknown } };
/** What the other areas made for this person, each by a view of its own. */
export type Parts = {
  waits: readonly Item[];
  log: readonly { id: string; key?: string | null; replies?: readonly { at: string }[]; /** Nothing is left to answer. */ over?: string; /** The reply that brought back a question that was over. It calls, however soon it came. */ came_back?: string; question?: Pick<Item, 'item' | 'print' | 'area' | 'project' | 'shown'> }[];
  /** Answers to words that the person wrote on the page, which they have not read. `burst`: the first of those that came shortly after one another. */
  answered?: readonly { mark: string; title: string; /** That of the thread, or null for the person's own. */ area?: string | null; talk: string; burst: string }[];
  /** What is broken. `own`: it belongs to their own area. */
  alarms: readonly { id: string; area: string; from: string; text: string; over: string | null; opened: string | null; own: boolean }[];
};

/** Replies that follow each other within so long are one call. */
const ONE_CALL_MS = 10 * MINUTE;
/** So long a reply can still call. */
const REPLY_CALLS_MS = 24 * HOUR;
const burstOf = (replies: readonly { at: string }[], cameBack?: string) => replies.reduce((first, { at }) => first === '' || at === cameBack || at >= later(first, ONE_CALL_MS) ? at : first, '');

/** Everything for which this person can be called now, with the number that stands on the icon. */
export function reasonsFor(who: Seer, { waits, log, alarms, answered = [] }: Parts, says: Sentences, zone: string, at: string): { reasons: readonly Reason[]; waits: number } {
  const now = waits.filter((one) => one.now.later === null && maySee(who, one));
  const mine = now.filter((one) => mayAnswer(who, one));
  const hour = (moment: string) => { const at = wallOf(moment, zone); return `${at.hour}:${String(at.minute).padStart(2, '0')}`; };
  /** Of another area only its name is said, for a notification lies open on a table. */
  const saysOf = ({ area, project, shown }: Pick<Item, 'area' | 'project' | 'shown'>) => area === who.areas[0] ? { title: project, text: [shown.short, shown.stands_short].filter(Boolean).join('\n') } : { title: area, text: says.waitsForYou };
  /** Only what was said to their latest answer to a question. */
  const latest = new Map(log.flatMap((one) => one.question ? [[one.question.item, { question: one.question, replies: one.replies ?? [], over: one.over !== undefined, cameBack: one.came_back }] as const] : []));
  /** What was said to another wording is not about the question as it waits now, and that one has to call. */
  const isReworded = ({ item, print }: { item: string; print: string }) => waits.some((one) => one.item === item && one.print !== print);
  const replied = [...latest.values()].filter(({ question, replies }) => maySee(who, question) && !isReworded(question) && (replies.at(-1)?.at ?? '') > later(at, -REPLY_CALLS_MS)).map(({ question, replies, over, cameBack }) => ({ row: question.item, mark: `${question.print} ${burstOf(replies, cameBack)}`, ...saysOf(over ? { ...question, shown: { ...question.shown, stands_short: null } } : question), urgent: false, alone: !mine.some((one) => one.item === question.item) }));
  const questions = mine.filter((one) => !replied.some(({ row }) => row === one.item)).map((one) => ({ row: one.item, mark: one.print, ...saysOf(one), urgent: one.shown.stands !== null, alone: false, again: log.some(({ key, replies = [], question }) => (Boolean(key) || replies.length > 0) && question?.item === one.item && question.print === one.print) }));
  /** The first line is what they read on the device. */
  const broken = alarms.filter(({ over, opened }) => over === null && opened === null).map(({ id, area, from, text, own }) => ({ row: id, mark: id, ...own ? { title: from, text: text.trim().split('\n')[0] ?? '' } : { title: area, text: says.broken.one }, urgent: true, alone: false, alarm: true as const }));
  /** Of another area only its name is said, as of a question there. */
  const talked = answered.map(({ mark, title, area = null, talk, burst }) => ({ row: `talk ${mark} ${talk}`, mark: burst, ...area === null ? { title, text: says.answeredYou } : { title: area, text: says.agentAnswered }, urgent: false, alone: true, inTalk: true as const }));
  return { reasons: [...replied, ...talked, ...questions, ...broken], waits: waits.filter((one) => maySee(who, one) && waitsFor(one, who.name)).length };
}
