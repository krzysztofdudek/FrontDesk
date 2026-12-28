/** A desk at this address has none to give as its contact, and the service behind Safari may refuse a call without one. */
const [ALONE, APPLES] = [/^localhost(?::\d+)?$/, '.push.apple.com'];
const mayBeRefused = ({ address, notice: { service } }) => ALONE.test(address) && service?.endsWith(APPLES) === true;
/** The switch stands on only when the desk has this very place, so it never says more than the desk does. */
export function noticeSeen(state) {
  const { given: { calls }, notice } = state;
  if (calls === null || notice === null) return null;
  if (notice.is !== 'ready') return notice.is;
  return notice.sum !== null && notice.sum === calls.has ? mayBeRefused(state) ? 'unsure' : 'on' : 'off';
}
