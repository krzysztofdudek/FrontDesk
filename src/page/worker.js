/**
 * Runs without the page: shows what the desk sends to this device, and opens the question that was touched. It answers no request of
 * the page and keeps nothing, so the page always comes from the desk. A plain script, for not every browser runs a worker made of modules.
 *
 * A call is `{ title, text, item, waits, over }`: the question it is about, how many wait, and those that were answered meanwhile.
 */
const UNREADABLE = { title: 'Front Desk', text: 'Something waits. Open the page.' };

function callIn(data) {
  try { const call = data.json(); return typeof call?.title === 'string' ? call : UNREADABLE; } catch { return UNREADABLE; }
}
async function count(waits) {
  if (!Number.isSafeInteger(waits)) return;
  try { await (waits > 0 ? navigator.setAppBadge?.(waits) : navigator.clearAppBadge?.()); } catch { /* This device shows no number. */ }
}
/** An iPhone takes the right to call away from a page that shows nothing for a call. So whatever came, something is shown. */
async function called(data) {
  const { title, text, item = null, waits, over } = callIn(data);
  await count(waits);
  if (Array.isArray(over)) for (const one of await registration.getNotifications()) if (over.includes(one.data?.item)) one.close();
  await registration.showNotification(title, { body: text, tag: item ?? 'front-desk', data: { item } });
}
async function touched(item) {
  const [page] = await clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (!page) return clients.openWindow(item === null ? '/' : `/#question/${encodeURIComponent(item)}`);
  try { await page.focus(); } catch { /* It may not come to the front; it still goes to the question. */ }
  if (item !== null) page.postMessage({ item });
}

/** The new worker does not wait until the last page of the old one was closed: an app on the Home Screen is hardly ever closed. */
addEventListener('install', () => { skipWaiting(); });
addEventListener('activate', (event) => event.waitUntil(clients.claim()));
addEventListener('push', (event) => event.waitUntil(called(event.data)));
addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(touched(event.notification.data?.item ?? null));
});
