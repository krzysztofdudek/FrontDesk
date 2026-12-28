import { isUnread } from './alarms.js';
import { waitingOf } from './waits.js';

/**
 * What the icon of the page says: how many questions wait, and in `stands` everything that a notification may still be about.
 * Null while the page does not know it: the person is not in, or the desk was not heard since the page came back into sight.
 */
export function iconOf(state) {
  const { given, network, desk, woke } = state;
  if (woke || network !== true || desk !== 'answers' || (given?.waits ?? null) === null) return null;
  const rows = waitingOf(state);
  const broken = given.alarms.filter((one) => one.over === null && isUnread(state, one));
  return { waits: rows.length, stands: [...rows, ...broken].map(({ id }) => id) };
}
