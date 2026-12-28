/** So long the desk may take for what a person hands in, and for a piece of a file on a poor line. */
const [SOON_MS, SLOW_MS] = [30_000, 120_000];

/**
 * The line to one desk. One request goes after the other. What comes back is null when nobody knows what became of the request,
 * and `nothing` when the desk knows no such door.
 */
export function openLine(base, { ask }) {
  let last = Promise.resolve();
  async function bytes(door, body, ms = SLOW_MS) {
    const came = await ask(`${base}/${door}`, { headers: { 'content-type': 'application/octet-stream' }, body, ms });
    return came?.status === 200 ? { bytes: came.bytes } : came?.status === 404 ? { nothing: true } : null;
  }
  async function say(door, what, ms = SOON_MS) {
    const came = await bytes(door, what instanceof Uint8Array ? what : new TextEncoder().encode(JSON.stringify(what)), ms);
    return came?.bytes ? JSON.parse(new TextDecoder().decode(came.bytes)) : came;
  }
  return {
    base, bytes, say,
    /** After everything that went before. */
    inTurn(work) { last = last.then(work, work); return last; },
  };
}
