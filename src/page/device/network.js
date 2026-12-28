const WAITS_MS = 20_000;

/** What came back, or null when nobody answered. Whether the call did its work, nobody knows then. */
export async function ask(address, { headers = {}, body = null, ms = WAITS_MS } = {}) {
  try {
    const answer = await fetch(address, { method: body === null ? 'GET' : 'POST', headers, body, cache: 'no-store', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(ms) });
    return { status: answer.status, bytes: new Uint8Array(await answer.arrayBuffer()) };
  } catch { return null; }
}
/** Whether this device has a network at all. */
export const isThere = () => navigator.onLine === true;
export function onNetwork(tell) { for (const name of ['online', 'offline']) addEventListener(name, () => tell(isThere())); }
