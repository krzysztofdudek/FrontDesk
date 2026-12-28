import { readingText } from '../../shared/both/signed.js';

const MINUTE = 60_000;
/** So long the desk may take for what a person hands in, and for a piece of a file on a poor line. */
const [SOON_MS, SLOW_MS] = [30_000, 120_000];

/**
 * The line to one desk. The key of this device signs each request, by the hour of that desk, and one goes after the other. What comes
 * back is null when nobody knows what became of the request, and `nothing` when the desk knows nothing of it or of this device.
 */
export function openLine(base, { ask, device, now, sum }) {
  /** How far the clock of this device is ahead of the desk, and what the desk says of itself. */
  let ahead = 0;
  let facts = null;
  let last = Promise.resolve();
  const hour = () => now() - ahead;
  /** Whatever the desk says with its hour sets the hour here, not only its first word: the clock of a device may be set anew while the page stands open. */
  function sets(at) { if (Number.isFinite(Date.parse(at))) ahead = now() - Date.parse(at); }

  async function health() {
    const came = await ask(`${base}/health`);
    if (came?.status !== 200) return false;
    facts = JSON.parse(new TextDecoder().decode(came.bytes));
    const before = ahead;
    sets(facts.at);
    return Math.abs(ahead - before) > MINUTE;
  }
  async function asked(door, body, ms) {
    const at = new Date(hour()).toISOString();
    const signature = await device.signatureOf(readingText({ device: device.public, door, body: await sum(body), at }));
    return ask(`${base}/${door}`, { headers: { 'front-desk-device': device.public, 'front-desk-at': at, 'front-desk-signature': signature, 'content-type': 'application/octet-stream' }, body, ms });
  }
  async function bytes(door, body, ms = SLOW_MS) {
    if (facts === null) await health();
    let came = await asked(door, body, ms);
    /** A request with a wrong hour gets the same answer as one from a stranger. */
    if (came?.status === 404 && await health()) came = await asked(door, body, ms);
    return came?.status === 200 ? { bytes: came.bytes } : came?.status === 404 ? { nothing: true } : null;
  }
  async function say(door, what, ms = SOON_MS) {
    const came = await bytes(door, what instanceof Uint8Array ? what : new TextEncoder().encode(JSON.stringify(what)), ms);
    if (!came?.bytes) return came;
    const said = JSON.parse(new TextDecoder().decode(came.bytes));
    sets(said?.at);
    return said;
  }
  return {
    base, health, bytes, say, hour,
    get facts() { return facts; },
    /** After everything that went before. */
    inTurn(work) { last = last.then(work, work); return last; },
  };
}
