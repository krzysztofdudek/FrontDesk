import type { Asked, Desk } from '../apps/desk.ts';
import { listen, takesIn, type Allows, type Head, type Heard, type Hears, type Reply } from '../careful/hears.ts';
import { doorOf, DOORS } from './list.ts';

/** What stands behind the doors: the desk, and the files of the page. */
export type Behind = { desk: Desk; page: { at(address: string): { status: number; headers: readonly (readonly [string, string])[]; bytes: Uint8Array } | null } };
type Answer = { status: number; json?: unknown; bytes?: Uint8Array; headers?: readonly (readonly [string, string])[] };

/** For a device of somebody who is in: a piece of a file with the line above it, or a question with everything that belongs to it. */
const OF_A_DEVICE = { bytes: 9_000_000, atOnce: 8, ms: 120_000 };
/** Nobody has said yet who all the others are. The largest thing that one of them may bring is a new key. */
const OF_STRANGERS: Allows = { as: 'strangers', bytes: 8_000, atOnce: 40, ms: 10_000 };
/** The same bytes for whatever is not there and for whatever somebody may not see. */
const NOTHING: Answer = { status: 404 };
const PLAIN = [['x-content-type-options', 'nosniff'], ['referrer-policy', 'no-referrer'], ['cache-control', 'no-store']] as const;
/** The page of an agent may show itself and run its own script. It loads nothing, and only this page may hold it in a frame. */
const LOCKED = [['content-security-policy', "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; frame-ancestors 'self'"], ['content-type', 'text/html; charset=utf-8']] as const;
const SIGNED_BY = ['front-desk-device', 'front-desk-at', 'front-desk-signature'] as const;

const text = (said: string) => new TextEncoder().encode(said);
const typed = (type: string, body: Uint8Array) => ({ body, headers: [...PLAIN, ['content-type', type] as const] });
function written({ status, json, bytes, headers }: Answer): Reply {
  if (headers && bytes) return { status, headers, body: bytes };
  if (json !== undefined) return { status, ...typed('application/json', text(JSON.stringify(json))) };
  if (bytes) return { status, ...typed('application/octet-stream', bytes) };
  return { status, ...typed('text/plain; charset=utf-8', text(status === 500 ? 'failed' : 'nothing here')) };
}
const found = (json: unknown): Answer => json === null ? NOTHING : { status: 200, json };

/** Answers a request. Who may ask, the door says to the desk, and the desk asks it of the key every time. */
export function answering({ desk, page }: Behind): (heard: Heard) => Promise<Reply> {
  const DOES: Record<(typeof DOORS)[number]['name'], (asked: Asked, rest: string) => Promise<Answer>> = {
    async page(_asked, rest) { const file = page.at(rest); return file ?? NOTHING; },
    health: async () => ({ status: 200, json: await desk.health() }),
    enter: async (asked) => found(await desk.enter(asked)),
    'ask-to-join': async (asked) => found(await desk.join(asked)),
    'first-key': async (asked) => found(await desk.firstKey(asked)),
    look: async (asked) => found(await desk.look(asked)),
    'hand-in': async (asked) => found(await desk.handIn(asked)),
    bring: async (asked) => found(await desk.bring(asked)),
    async piece(asked) { const bytes = await desk.piece(asked); return bytes === null ? NOTHING : { status: 200, bytes }; },
    ticket: async (asked) => found(await desk.ticket(asked)),
    computers: async (asked) => found(await desk.machines(asked)),
    computer: async (asked) => found(await desk.computer(asked)),
    'computer-bring': async (asked) => found(await desk.computerBrings(asked)),
    async 'computer-piece'(asked) { const bytes = await desk.computerPiece(asked); return bytes === null ? NOTHING : { status: 200, bytes }; },
    async clicked(_asked, rest) { const bytes = await desk.clicked(rest); return bytes === null ? NOTHING : { status: 200, bytes, headers: [...PLAIN, ...LOCKED] }; },
  };
  return async ({ method, address, headers, body }) => {
    const came = doorOf(method, address);
    if (!came) return written(NOTHING);
    const [device, at, signature] = SIGNED_BY.map((name) => headers[name] ?? '') as [string, string, string];
    return written(await DOES[came.door.name]({ door: came.door.name, who: came.door.who, device, at, signature, body }, came.rest));
  };
}

/** How much may come in before anybody knows who sent it. The device is only named here; who it is, its signature says once the body is there. */
export const allowing = (desk: Pick<Desk, 'knows'>) => ({ headers }: Head): Allows => { const device = headers[SIGNED_BY[0]] ?? ''; return desk.knows(device) ? { as: device, ...OF_A_DEVICE } : OF_STRANGERS; };

const hearing = (behind: Behind, failed: (error: unknown) => void): Hears =>
  ({ allows: allowing(behind.desk), answer: answering(behind), failed(error) { failed(error); return written({ status: 500 }); } });
/** The doors without the computer around them. */
export const doorsOf = (behind: Behind, failed: (error: unknown) => void, allows = allowing(behind.desk)) => takesIn({ ...hearing(behind, failed), allows });
/** Opens the doors on this computer. `failed` hears what went wrong, and outside it says only that something did. With `isAlone` no web server stands in front, so only what a browser sends to `localhost` is answered: a page of a stranger may lead its own name to this computer. */
export function openDoors(port: number, behind: Behind | Promise<Behind>, failed: (error: unknown) => void, { isAlone }: { isAlone: boolean }) {
  let [known, its]: [Hears | null, number] = [null, port];
  /** The port may be taken before the desk stands behind it. Whoever knocks meanwhile waits for it. */
  const opens = Promise.resolve(behind).then((one) => known = hearing(one, failed));
  const doors = listen(port, { allows: (head) => known?.allows(head) ?? OF_STRANGERS, answer: async (heard) => isAlone && heard.headers['host'] !== `localhost:${its}` ? written(NOTHING) : (await opens).answer(heard), failed(error) { failed(error); return written({ status: 500 }); } }, { isAlone });
  return doors.then((one) => { its = one.port; return one; });
}
