import type { Asked, Desk } from '../apps/desk.ts';
import { listen, takesIn, type Allows, type Head, type Heard, type Hears, type Reply } from '../careful/hears.ts';
import { doorOf, DOORS } from './list.ts';

/** What stands behind the doors: the desk, and the files of the page. */
export type Behind = { desk: Desk; page: { at(address: string): { status: number; headers: readonly (readonly [string, string])[]; bytes: Uint8Array } | null }; /** Hears of each call that the desk was long at. Without it nobody is told. */ watch?: { now(): string; slow(door: string, does: string | null | undefined, ms: number): void } };
type Answer = { status: number; json?: unknown; bytes?: Uint8Array; headers?: readonly (readonly [string, string])[] };

/** For the page and for a computer that the desk knows: a piece of a file with the line above it, or a question with everything that belongs to it. */
const LARGE = { bytes: 9_000_000, atOnce: 8, ms: 120_000 };
/** Nobody has said yet who all the others are, and a computer that the desk does not know has nothing to bring. */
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
/** A call that the desk is longer at than this is worth a line in the log. */
const SLOW_MS = 2000;
/** What a call of a computer that the desk took asked for. The desk reads the form of a call before anything else and refuses at `do` whatever names no call: then null, for what stands there is the caller's own text, and none of it goes into the log. Undefined where nothing of that is to be told. */
function doneBy(door: string, body: Uint8Array, answer: Answer | null): string | null | undefined {
  if (door !== 'computer' || answer?.status !== 200) return undefined;
  return (answer.json as { at?: unknown }).at === 'do' ? null : (JSON.parse(new TextDecoder().decode(body)) as { do: string }).do;
}
const found = (json: unknown): Answer => json === null ? NOTHING : { status: 200, json };

/** Whether this call gets past the head. The page, its files and its doors are shown only as the desk says; a door that was never there is as closed as they are. */
function shown(desk: Pick<Desk, 'opens'>, { method, address, headers }: Head): boolean {
  const door = doorOf(method, address)?.door;
  return door?.who === 'computer' || door?.name === 'health' || desk.opens({ method, forwarded: headers['x-forwarded-for'] ?? null, origin: headers['origin'] ?? null });
}

/** Answers a request. Who may ask, the door says to the desk, and the desk asks it of the key every time. */
export function answering({ desk, page, watch }: Behind): (heard: Heard) => Promise<Reply> {
  const DOES: Record<(typeof DOORS)[number]['name'], (asked: Asked, rest: string) => Promise<Answer>> = {
    async page(_asked, rest) { const file = page.at(rest); return file ?? NOTHING; },
    health: async () => ({ status: 200, json: await desk.health() }),
    look: async (asked) => found(await desk.look(asked)),
    'hand-in': async (asked) => found(await desk.handIn(asked)),
    bring: async (asked) => found(await desk.bring(asked)),
    async piece(asked) { const bytes = await desk.piece(asked); return bytes === null ? NOTHING : { status: 200, bytes }; },
    ticket: async (asked) => found(await desk.ticket(asked)),
    computers: async (asked) => found(await desk.machines(asked)),
    computer: async (asked) => found(await desk.computer(asked)),
    waiting: async (asked) => found(await desk.waiting(asked)),
    answer: async (asked) => found(await desk.answer(asked)),
    agents: async (asked) => found(await desk.agents(asked)),
    'computer-bring': async (asked) => found(await desk.computerBrings(asked)),
    async 'computer-piece'(asked) { const bytes = await desk.computerPiece(asked); return bytes === null ? NOTHING : { status: 200, bytes }; },
    async clicked(_asked, rest) { const bytes = await desk.clicked(rest); return bytes === null ? NOTHING : { status: 200, bytes, headers: [...PLAIN, ...LOCKED] }; },
  };
  return async ({ method, address, headers, body }) => {
    const came = doorOf(method, address);
    if (!came || !shown(desk, { method, address, headers })) return written(NOTHING);
    const [device, at, signature] = SIGNED_BY.map((name) => headers[name] ?? '') as [string, string, string];
    const began = watch?.now();
    let answer: Answer | null = null;
    try { answer = await DOES[came.door.name]({ door: came.door.name, who: came.door.who, device, at, signature, body, forwarded: headers['x-forwarded-for'], does: headers['front-desk-does'], thread: headers['front-desk-thread'] }, came.rest); } finally {
      const ms = watch && began !== undefined ? Date.parse(watch.now()) - Date.parse(began) : 0;
      if (ms > SLOW_MS) watch?.slow(came.door.name, doneBy(came.door.name, body, answer), ms);
    }
    return written(answer);
  };
}

/** How much may come in before anybody knows who sent it. A call to a door of the page is counted by the address from which it came, as the program in front of the desk says it last; one of a computer by the key that it names, and who sent it, its signature says once the body is there. */
export const allowing = (desk: Pick<Desk, 'knows' | 'opens'>) => (head: Head): Allows | Reply => {
  const { method, address, headers } = head;
  if (!shown(desk, head)) return written(NOTHING);
  const device = headers[SIGNED_BY[0]] ?? '';
  if (doorOf(method, address)?.door.who === 'page') return { as: `page ${headers['x-forwarded-for']?.split(',').at(-1)?.trim() ?? ''}`, ...LARGE };
  return desk.knows(device) ? { as: device, ...LARGE } : OF_STRANGERS;
};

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
