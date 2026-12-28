import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

/** A request as it came, read to its end. The names of the headers are in small letters. */
export type Heard = { method: string; address: string; headers: Readonly<Record<string, string>>; body: Uint8Array };
export type Reply = { status: number; headers: readonly (readonly [string, string])[]; body: Uint8Array };

/** What is known of a request before its body is read. */
export type Head = Omit<Heard, 'body'>;
/** What whoever asks may send: so many bytes in one body, so many bodies at a time, and each within so long. `as` is the name under which they are counted together. */
export type Allows = { as: string; bytes: number; atOnce: number; ms: number };
export type Hears = { /** A reply in the place of the limits ends the request at its head, and nothing of its body is read. */ allows(head: Head): Allows | Reply; answer(heard: Heard): Promise<Reply>; /** Hears of a failure of whoever answers, and says what goes out in its place. */ failed(error: unknown): Reply };
type Asked = AsyncIterable<Uint8Array> & Pick<IncomingMessage, 'method' | 'url' | 'headers'>;
type Out = Pick<ServerResponse, 'destroy'> & { writeHead(status: number, headers: string[]): unknown; end(body?: Uint8Array): unknown };

/** A long talk is a fifth of its size in this form, and a phone gets the whole of it each time the page opens. The files of the page go out as they are, for they are compared. */
const PACKED_FROM = 16_000;
const packs = promisify(gzip);
async function packed(headers: Heard['headers'], reply: Reply): Promise<Reply> {
  const isJson = reply.headers.some(([name, value]) => name === 'content-type' && value === 'application/json');
  if (!isJson || reply.body.length < PACKED_FROM || !/(^|[ ,])gzip($|[ ,])/.test(headers['accept-encoding'] ?? '')) return reply;
  return { ...reply, headers: [...reply.headers, ['content-encoding', 'gzip']], body: await packs(reply.body) };
}

/** No head and no body may take longer than this, whoever sends it. */
const COMES_MS = 120_000;

async function bodyOf(asked: Asked, most: number): Promise<Uint8Array | null> {
  const parts: Uint8Array[] = [];
  let bytes = 0;
  for await (const part of asked) {
    bytes += part.length;
    if (bytes > most) return null;
    parts.push(part);
  }
  return new Uint8Array(Buffer.concat(parts));
}
const headersOf = ({ headers }: Asked) => Object.fromEntries(Object.entries(headers).flatMap(([name, value]) => typeof value === 'string' ? [[name, value] as const] : []));

const sendsBody = ({ headers }: Asked) => headers['transfer-encoding'] !== undefined || Number(headers['content-length'] ?? 0) > 0;

/** Takes in one request after the other. A body that is larger, later or one more than `allows` says ends its connection, and nobody has asked anything. */
export function takesIn({ allows, answer, failed }: Hears): (asked: Asked, out: Out) => Promise<void> {
  const here = new Map<string, number>();
  async function replies(asked: Asked, out: Out, head: Head, body: Uint8Array) {
    let reply: Reply;
    try { reply = await packed(head.headers, await answer({ ...head, body })); } catch (error) { reply = failed(error); }
    sends(asked, out, reply);
  }
  function sends(asked: Asked, out: Out, reply: Reply) {
    out.writeHead(reply.status, [...reply.headers, ['content-length', `${reply.body.length}`]].flat() as string[]);
    out.end(asked.method === 'HEAD' ? undefined : reply.body);
  }
  async function hears(asked: Asked, out: Out) {
    const head = { method: asked.method ?? '', address: asked.url ?? '', headers: headersOf(asked) };
    if (!sendsBody(asked)) return replies(asked, out, head, new Uint8Array());
    const allowed = allows(head);
    if ('status' in allowed) return sends(asked, out, allowed);
    const { as, bytes, atOnce, ms } = allowed;
    const others = here.get(as) ?? 0;
    if (others >= atOnce || Number(asked.headers['content-length'] ?? 0) > bytes) { out.destroy(); return; }
    here.set(as, others + 1);
    const late = setTimeout(() => { out.destroy(); }, ms);
    try {
      const body = await bodyOf(asked, bytes);
      clearTimeout(late);
      if (body === null) out.destroy(); else await replies(asked, out, head, body);
    } finally {
      clearTimeout(late);
      const left = (here.get(as) ?? 1) - 1;
      if (left > 0) here.set(as, left); else here.delete(as);
    }
  }
  /** Whoever goes away in the middle is no failure of this program. */
  return async (asked, out) => { try { await hears(asked, out); } catch { out.destroy(); } };
}

type Server = ReturnType<typeof createServer>;
const opens = (server: Server, listens: (server: Server, done: () => void) => void) => new Promise<void>((resolve, reject) => { server.once('error', reject); listens(server, resolve); });
const closes = (server: Server) => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()); });
/** This computer has no second address for itself. */
const HAS_NONE = ['EADDRNOTAVAIL', 'EAFNOSUPPORT'];

/**
 * Listens on this computer alone. The program of the network stands in front of it, with the certificate. With `isAlone` nothing does: a browser that opens
 * `localhost` goes to either address of this computer, so both are held, or neither. What another program had at one of them would be the page for that browser.
 */
export async function listen(port: number, hears: Hears, { isAlone }: { isAlone: boolean }): Promise<{ port: number; close(): Promise<void> }> {
  const [server, second] = [createServer({ requestTimeout: COMES_MS }, takesIn(hears)), createServer({ requestTimeout: COMES_MS }, takesIn(hears))];
  await opens(server, (one, done) => { one.listen(port, '127.0.0.1', done); });
  const at = server.address();
  const its = typeof at === 'object' && at ? at.port : port;
  if (isAlone) try { await opens(second, (one, done) => { one.listen(its, '::1', done); }); } catch (error) {
    if (!HAS_NONE.includes(String((error as { code?: unknown }).code))) { await closes(server); throw error; }
  }
  return { port: its, async close() { await Promise.all([server, second].filter((one) => one.listening).map(closes)); } };
}
