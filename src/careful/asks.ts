import { request as askHere } from 'node:http';
import { request } from 'node:https';

export type Limits = { limitMs: number; largest: number };
export type Answer = { status: number; headers: readonly (readonly [string, string])[]; bytes: Uint8Array; whole: boolean };

type Response = Parameters<NonNullable<Parameters<typeof request>[2]>>[0];
const pairsOf = (raw: readonly string[]) => raw.flatMap((name, at) => (at % 2 ? [] : [[name.toLowerCase(), raw[at + 1] ?? ''] as const]));

/** The desk of a computer that is alone, by its port and what is asked of it there. Null for every other address, and then one without a certificate throws. */
function hereIn(address: string): { port: string; path: string } | null {
  const [, port, path] = /^http:\/\/localhost:(\d+)(\/.*)?$/.exec(address) ?? [];
  return port === undefined ? null : { port, path: path ?? '/' };
}

/**
 * Asks another computer, with a limit for the whole answer and a largest size, and with these headers and no more than the
 * connection needs. It goes nowhere that the answer sends it, and unpacks nothing. What came ahead of the answer counts as
 * its header, for a browser listens to it. With something to send it sends that. Throws when nobody answers.
 */
export async function ask(address: string, headers: Readonly<Record<string, string>>, { limitMs, largest }: Limits, sent?: Uint8Array): Promise<Answer> {
  const ahead: (readonly [string, string])[] = [];
  let limit: AbortSignal | undefined;
  const here = hereIn(address);
  const response = await new Promise<Response>((resolve, reject) => {
    const comes = (response: Response) => { if (!asked.destroyed) resolve(response); };
    /** At its number, for the name may lead to another program at the other address of this computer, and past every proxy, for nothing locks what is said here. */
    const asked = here
      ? askHere({ host: '127.0.0.1', agent: false, port: here.port, path: here.path, method: sent ? 'POST' : 'GET', headers: { ...headers, host: `localhost:${here.port}` }, signal: limit = AbortSignal.timeout(limitMs) }, comes)
      : request(address, { method: sent ? 'POST' : 'GET', headers, signal: limit = AbortSignal.timeout(limitMs) }, comes);
    const end = (why: string) => asked.destroy(new Error(why));
    asked.on('information', ({ rawHeaders }) => { ahead.push(...pairsOf(rawHeaders)); if (JSON.stringify(ahead).length > largest) end('too much ahead of the answer'); });
    /** Another way to talk is no answer. Node ends such a request without a word, so its end counts too. */
    asked.once('upgrade', () => end('another way to talk')).once('close', () => reject(new Error('it ended without an answer'))).once('error', reject).end(sent);
  });
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of response) {
    parts.push(part);
    size += part.length;
    if (size > largest) break;
  }
  /** An answer that never said its length ends without a word when the limit cuts it, and would pass for whole. */
  limit?.throwIfAborted();
  return { status: response.statusCode ?? 0, headers: [...ahead, ...pairsOf(response.rawHeaders)], bytes: new Uint8Array(Buffer.concat(parts).subarray(0, largest)), whole: size <= largest };
}
