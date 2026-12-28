import { bytesOf, textOf } from '../../shared/both/bytes.js';

/** The notifications of this device and the worker that shows them. An iPhone has them only in a page that was opened from its icon. */

const WORKER = '/worker.js';
const policy = globalThis.trustedTypes?.createPolicy('worker', { createScriptURL: () => '/worker.js' });
let worker = null;
/** Without a store of its own, or the browser would go on for a day with a worker that is older than the page. */
async function started() { worker ??= navigator.serviceWorker.register(policy ? policy.createScriptURL(WORKER) : WORKER, { updateViaCache: 'none' }); return worker; }

/** What this browser can do: `ready`, `blocked` by the person or the device, `iphone` in a tab, or `none`. */
export function standing() {
  if ('serviceWorker' in navigator && 'PushManager' in globalThis && 'Notification' in globalThis) return Notification.permission === 'denied' ? 'blocked' : 'ready';
  return navigator.standalone === false ? 'iphone' : 'none';
}
async function subscribed(key, anew) {
  const { pushManager } = await started();
  const has = await pushManager.getSubscription();
  if (Notification.permission !== 'granted' || !(has || anew)) return null;
  if (!anew && textOf(has.options.applicationServerKey) === key) return has.toJSON();
  await has?.unsubscribe();
  /** Only a worker that has begun can be called. */
  const { pushManager: begun } = await navigator.serviceWorker.ready;
  return (await begun.subscribe({ userVisibleOnly: true, applicationServerKey: bytesOf(key) })).toJSON();
}
/** Where this browser is called, or null when it is not. A desk with a new key gets a new place. */
export async function placeOf(key) { try { return standing() === 'ready' ? await subscribed(key, false) : null; } catch { return null; } }
/** Has to begin in the touch itself, or an iPhone does not ask. Null when the person or the browser said no. */
export async function switchOn(key) { try { return await Notification.requestPermission() === 'granted' ? await subscribed(key, true) : null; } catch { return null; } }
export async function switchOff() { try { await (await (await started()).pushManager.getSubscription())?.unsubscribe(); } catch { /* The desk hears of it all the same, and calls no more. */ } }

/** Sets the number on the icon, and takes away each notification that is about nothing any more. One that names nothing speaks of several, and goes with the last. */
export async function numbers({ waits, stands }) {
  try { await (waits > 0 ? navigator.setAppBadge?.(waits) : navigator.clearAppBadge?.()); } catch { /* This device shows no number. */ }
  try {
    const at = await navigator.serviceWorker?.getRegistration();
    for (const one of await at?.getNotifications() ?? []) { const item = one.data?.item ?? null; if (item === null ? stands.length === 0 : !stands.includes(item)) one.close(); }
  } catch { /* This device shows none. */ }
}

const AT = '#question/';
/** The question of the notification that opened this page, a link to a talk or to what was sent, as it stands, or null. It stands in the address only once. */
export function openedBy() {
  const { hash } = location;
  if (!hash.startsWith(AT) && !hash.startsWith('#agent/') && hash !== '#sent') return null;
  history.replaceState(history.state, '', '/');
  if (!hash.startsWith(AT)) return hash;
  try { return decodeURIComponent(hash.slice(AT.length)); } catch { return null; }
}
/** Somebody touched a notification, or followed a link to a question, while the page was open. */
export function onTouched(tell) {
  navigator.serviceWorker?.addEventListener('message', ({ data }) => { if (typeof data?.item === 'string') tell(data.item); });
  globalThis.addEventListener?.('hashchange', () => { const item = openedBy(); if (item !== null) tell(item); });
}
