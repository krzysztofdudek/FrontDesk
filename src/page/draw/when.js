import { dayOf, wallOf } from '../../shared/both/hours.js';
import { when } from '../../words/sentences/common.js';
import { plain } from './say.js';

/** Hours and days as a person says them, by the clock of the device. `now` is `{ at, zone }`. */

export function hourOf(moment, { zone }) {
  const { hour, minute } = wallOf(moment, zone);
  return `${hour}:${String(minute).padStart(2, '0')}`;
}
/** Each is dear to make and is asked for again every second. */
const FORMATS = { date: { day: 'numeric', month: 'long' }, weekday: { weekday: 'long' } };
const made = new Map();
function formatted(name, moment, { zone }) {
  const key = `${name} ${zone}`;
  if (!made.has(key)) made.set(key, new Intl.DateTimeFormat('en-GB', { timeZone: zone, ...FORMATS[name] }));
  return made.get(key).format(new Date(moment));
}
export const dateOf = (moment, now) => formatted('date', moment, now);
const daysTo = (moment, { at, zone }) => dayOf(moment, zone) - dayOf(at, zone);

/** Since when a question waits: the hour, the day of the week, or the date. */
export function sinceOf(moment, now) {
  const days = daysTo(moment, now);
  if (days === 0) return hourOf(moment, now);
  if (days === -1) return when.yesterday;
  return days < 0 && days > -7 ? formatted('weekday', moment, now) : dateOf(moment, now);
}
/** The day alone, of something that is done. */
export function dayWords(moment, now) {
  const days = daysTo(moment, now);
  return days === 0 ? when.thisDay : days === -1 ? when.yesterday : dateOf(moment, now);
}
/** A moment with its hour. Only another day is named. */
export function atOf(moment, now) {
  const time = hourOf(moment, now);
  const days = daysTo(moment, now);
  if (days === 0) return time;
  if (days === -1) return plain(when.yesterdayAt, { time });
  return days === 1 ? plain(when.tomorrow, { time }) : plain(when.dayAt, { day: dateOf(moment, now), time });
}
export const untilOf = (until, now) => until === 'computer' ? when.atComputer : atOf(until, now);
/** The same, and today is named too. */
export const fullOf = (moment, now) => daysTo(moment, now) === 0 ? plain(when.today, { time: hourOf(moment, now) }) : atOf(moment, now);
export const isMidnight = (moment, now) => hourOf(moment, now) === '0:00';
export const isToday = (moment, now) => daysTo(moment, now) === 0;
export function stampOf(moment, now) {
  const days = daysTo(moment, now);
  return days === 0 ? when.todayStamp : days === -1 ? when.yesterdayStamp : dateOf(moment, now);
}
/** The same, and a day of the week that is coming is called by its name. */
export function byDayOf(moment, now) {
  const days = daysTo(moment, now);
  return days > 1 && days < 7 ? plain(when.dayAt, { day: formatted('weekday', moment, now), time: hourOf(moment, now) }) : atOf(moment, now);
}
export const weekdayName = (moment, now) => formatted('weekday', moment, now);
