/** What the desk and the page both hold of one setting of Engine Room: which values it takes, and whether it can be changed at all. */

const UNITS = ['cores', 'computers', 'minutes', 'percent', 'money'];
const SWITCH = 'switch';

/** How many digits may stand after the point. Engine Room takes money to the cent and other numbers whole, unless its step or `decimals` says otherwise. */
export function placesOf({ unit, decimals, step }) {
  if (unit === 'money') return decimals ?? 2;
  return decimals ?? (String(step ?? 1).split('.')[1] ?? '').length;
}

/** An unknown kind or unit is only shown. */
export function isChangeable({ can, kind, unit, value, choices }) {
  if (can !== true) return false;
  if (kind === SWITCH) return value === null || typeof value === 'boolean';
  if (kind === 'choice') return Array.isArray(choices) && choices.length > 0;
  return kind === 'number' && (unit === undefined || unit === null || UNITS.includes(unit)) && (value === null || typeof value === 'number');
}

export function fits(setting, value) {
  if (!isChangeable(setting)) return false;
  if (setting.kind === SWITCH) return typeof value === 'boolean';
  if (setting.kind === 'choice') return setting.choices.some((one) => one.value === value);
  const scaled = value * 10 ** placesOf(setting);
  return Number.isFinite(value) && value >= (setting.min ?? 0) && value <= (setting.max ?? Infinity) && Math.abs(scaled - Math.round(scaled)) < 1e-6;
}

/**
 * Whether this may let more be spent: above what holds, and a switch that goes on or any choice. Where an end holds, every value may, for saving drops
 * it together with the ends that Engine Room keeps under it and does not list.
 */
export function isRaise({ spends, kind, value: holds, until = null }, value) {
  if (spends !== true) return false;
  if (until !== null) return true;
  if (kind === 'choice') return value !== holds;
  if (typeof value === 'boolean') return value && holds !== true;
  return typeof value === 'number' && (typeof holds !== 'number' || value > holds);
}

export const keyOf = ({ id, of }) => JSON.stringify([of.kind, of.name, id]);
