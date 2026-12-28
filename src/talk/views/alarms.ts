import type { Seer } from '../../people/offers.ts';
import { idOf, newsOf } from '../domain/alarm.ts';
import type { Book } from '../domain/book.ts';

/** So many of those that are over stay on the page. */
const OVER_MOST = 50;
/** What is wrong and what was, the newest first, for the person who runs the page, from the areas that are open to them. `own`: it belongs to their own area. `opened`: when they read it as it stands now, or null. `news`: what they have read then. */
export function alarmsFor(who: Seer, { alarms }: Book, readAt: (news: string) => string | null) {
  if (!who.runsThePage) return [];
  const theirs = alarms.filter(({ area }) => who.areas.includes(area));
  const old = new Set(theirs.filter(({ over }) => over !== null).slice(0, -OVER_MOST));
  return theirs.filter((one) => !old.has(one)).toReversed().map((one) => { const news = newsOf(one); return { id: idOf(one), area: one.area, own: one.area === who.areas[0], from: one.from, since: one.since, at: one.at, text: one.text, night: one.night, over: one.over, opened: readAt(news), news }; });
}
