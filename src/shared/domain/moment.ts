/** A moment is a text such as 2031-03-10T09:00:00.000Z, always in UTC, so two of them compare as texts. */
export const [SECOND, HOUR] = [1000, 3_600_000];
export const BEGINNING = '1970-01-01T00:00:00.000Z';
export const dayOf = (moment: string) => moment.slice(0, 10);
export const later = (moment: string, ms: number) => new Date(Date.parse(moment) + ms).toISOString();
export const between = (from: string, to: string) => Date.parse(to) - Date.parse(from);
export const earliest = (one: string, other: string) => (one < other ? one : other);
export const latest = (one: string, other: string) => (one > other ? one : other);
export const isMoment = (text: unknown): text is string => typeof text === 'string' && !Number.isNaN(Date.parse(text)) && later(text, 0) === text;
