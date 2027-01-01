/** The hours and days of a person, by the zone of their device. A moment itself is always in UTC. */

const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

const QUARTER = 15 * MINUTE;
/** How far the clock there is from UTC. No zone moves its clock inside a quarter of an hour, and asking the browser is slow, so it is asked once for each. */
const offsets = new Map();
/** More than anybody answers in a year. Fewer than stand in one talk would be asked anew at each drawing. */
const OFFSETS_MOST = 20_000;
const formats = new Map();
function formatOf(zone) {
  if (!formats.has(zone)) formats.set(zone, new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
  return formats.get(zone);
}
function offsetOf(at, zone) {
  const quarter = Math.floor(at / QUARTER);
  const name = `${quarter} ${zone}`;
  if (!offsets.has(name)) {
    if (offsets.size >= OFFSETS_MOST) offsets.clear();
    const parts = formatOf(zone).formatToParts(new Date(quarter * QUARTER));
    const of = (type) => Number(parts.find((part) => part.type === type)?.value);
    offsets.set(name, Date.UTC(of('year'), of('month') - 1, of('day'), of('hour'), of('minute')) - quarter * QUARTER);
  }
  return offsets.get(name);
}

/** The numbers that a clock on the wall shows there. */
export function wallOf(moment, zone) {
  const at = new Date(moment).getTime();
  const there = new Date(at + offsetOf(at, zone));
  return { year: there.getUTCFullYear(), month: there.getUTCMonth() + 1, day: there.getUTCDate(), hour: there.getUTCHours(), minute: there.getUTCMinutes() };
}

/** Where the clocks go back a time on the wall comes twice, and Engine Room takes it for the first of the two. */
export function isSecondTime(moment, zone) {
  const [now, before] = [wallOf(moment, zone), wallOf(new Date(moment).getTime() - HOUR, zone)];
  return now.hour === before.hour && now.minute === before.minute;
}

/** Days are counted from one beginning, so that two of them can be compared. */
export function dayOf(moment, zone) {
  const { year, month, day } = wallOf(moment, zone);
  return Date.UTC(year, month - 1, day) / DAY;
}

/** The moment at which the clock there shows this hour, so many days after the day of `moment`. */
export function momentAt(moment, zone, days, hour) {
  const wanted = (dayOf(moment, zone) + days) * DAY + hour * HOUR;
  const shown = (at) => { const { hour: h, minute } = wallOf(at, zone); return dayOf(at, zone) * DAY + h * HOUR + minute * MINUTE; };
  /** Twice, because the clocks may be moved between the first guess and the hour that was meant. */
  const once = wanted - (shown(wanted) - wanted);
  return new Date(Math.round((once + (wanted - shown(once))) / MINUTE) * MINUTE).toISOString();
}

/** The days by their English names, Sunday first, as Engine Room takes them. */
export const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
/**
 * 1970 began on a Thursday.
 * @type {(moment: number | string, zone: string) => string}
 */
export const weekdayOf = (moment, zone) => `${WEEKDAYS[(dayOf(moment, zone) + 4) % 7]}`;
