/** The hour of this device, which may be wrong. The desk says how much. */
export const now = () => Date.now();
export const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
export const after = (ms, what) => { setTimeout(what, ms); };
/** Whether somebody can see the page. One that nobody sees asks for nothing. */
export const inSight = () => document.visibilityState === 'visible';
export function onSight(tell) {
  document.addEventListener('visibilitychange', () => { if (inSight()) tell(); });
  addEventListener('pageshow', ({ persisted }) => { if (persisted) tell(); });
}
