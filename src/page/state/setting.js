/** A number or an amount that a person sets, by what it is handed: its bounds and its step, which is a power of a tenth. Nothing here knows what it is of. A value is a whole count of steps. */
export const placesOf = (step) => (String(step).split('.')[1] ?? '').length;
const inSteps = (amount, step) => Math.round(amount * 10 ** placesOf(step));

/** What was written, with a comma or a point as the decimal sign, or why it cannot be taken. */
export function readValue(text, { min, max, step }) {
  if (text.trim() === '') return { wrong: 'empty' };
  const [, whole, part = ''] = /^\s*\$?\s*(\d+)(?:[.,](\d*))?\s*$/.exec(text) ?? [];
  if (whole === undefined) return { wrong: 'form' };
  const places = placesOf(step);
  if (part.length > places) return { wrong: 'places' };
  const value = Number(whole) * 10 ** places + Number(part.padEnd(places, '0'));
  return value > inSteps(max, step) ? { wrong: 'high' } : value < inSteps(min, step) ? { wrong: 'low' } : { value };
}
/** As a field begins with it: nothing behind a whole amount. */
export function writtenOf(value, step) {
  if (value === null) return '';
  const places = placesOf(step);
  const whole = Math.trunc(value / 10 ** places);
  const part = value % 10 ** places;
  return part === 0 ? String(whole) : `${whole}.${String(part).padStart(places, '0')}`;
}
export const stepped = (value, by, { min, max, step }) => Math.min(inSteps(max, step), Math.max(inSteps(min, step), value + by));
