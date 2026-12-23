import { request } from 'node:https';

export type Limits = { limitMs: number; largest: number };
export type Answer = { status: number; headers: readonly (readonly [string, string])[]; bytes: Uint8Array; whole: boolean };

type Response = Parameters<NonNullable<Parameters<typeof request>[2]>>[0];
const pairsOf = (raw: readonly string[]) => raw.flatMap((name, at) => (at % 2 ? [] : [[name.toLowerCase(), raw[at + 1] ?? ''] as const]));

/**
 * Asks another computer, with a limit for the whole answer and a largest size, and with these headers and no more than the
 * connection needs. It goes nowhere that the answer sends it, and unpacks nothing. What came ahead of the answer counts as
 * its header, for a browser listens to it. Throws when nobody answers.
 */
export async function ask(address: string, headers: Readonly<Record<string, string>>, { limitMs, largest }: Limits): Promise<Answer> {
  const ahead: (readonly [string, string])[] = [];
  let limit: AbortSignal | undefined;
  const response = await new Promise<Response>((resolve, reject) => {
    const asked = request(address, { headers, signal: limit = AbortSignal.timeout(limitMs) }, (response) => { if (!asked.destroyed) resolve(response); });
    const end = (why: string) => asked.destroy(new Error(why));
    asked.on('information', ({ rawHeaders }) => { ahead.push(...pairsOf(rawHeaders)); if (JSON.stringify(ahead).length > largest) end('too much ahead of the answer'); });
    /** Another way to talk is no answer. Node ends such a request without a word, so its end counts too. */
    asked.once('upgrade', () => end('another way to talk')).once('close', () => reject(new Error('it ended without an answer'))).once('error', reject).end();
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
