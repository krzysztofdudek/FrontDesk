import { createPublicKey, verify } from 'node:crypto';
import { readingText } from '../../shared/both/text.js';
import { between, isMoment } from '../../shared/domain/moment.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import type { Book } from './book.ts';
import { computerSeer, runnerSeer, stranger, type Computer, type Person, type Seer } from './may.ts';

/** One request as it came in at a door, with what a computer signed it by. */
export type Asked = { door: string; who: string; device: string; at: string; signature: string; body: Uint8Array; /** The whole of X-Forwarded-For, when the call had one. */ forwarded?: string | undefined; /** What this computer says that it can do beside the call. A desk that does not look for it passes it over. */ does?: string | undefined; /** The thread of this call and how it stands. */ thread?: string | undefined };

/** A request is good for five minutes, before and after: a computer may have slept, and its clock may be wrong. It tries again with the hour of the desk. */
const GOOD_MS = 5 * 60_000;
const isNow = (at: string, now: string) => isMoment(at) && Math.abs(between(at, now)) <= GOOD_MS;

const POINT = Buffer.from('3059301306072a8648ce3d020106082a8648ce3d030107034200', 'hex');
function isFrom({ device, signature, door, at }: Omit<Asked, 'body' | 'who'>, body: Uint8Array): boolean {
  const point = Buffer.from(device, 'base64url');
  if (point.length !== 65 || point[0] !== 4) return false;
  try {
    const key = createPublicKey({ key: Buffer.concat([POINT, point]), format: 'der', type: 'spki' });
    return verify('sha256', Buffer.from(readingText({ device, door, body: sumOf(body), at })), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url'));
  } catch (error) {
    if (String((error as { code?: unknown }).code).startsWith('ERR_')) return false;
    throw error;
  }
}
/** Who asks at a door of the page. There is one person of the page, and whoever calls there is that one. At any other door nobody asks as a person. */
export const whoAsks = (people: readonly Person[], { who }: Pick<Asked, 'who'>) => who === 'page' ? runnerSeer(people) : stranger();
/** When they read this as it stands now, or null. What was read under the name of somebody else, from when others had a page, they have read too. */
export function readAt({ read }: Book, who: Seer, news: string): string | null {
  const by = read.get(news);
  return (who.whole === true ? by?.values().next().value : by?.get(who.name ?? '')) ?? null;
}
/** Which computer is behind this key, whether it has asked or not. `computers` holds each by the public half of its key. */
export function askerOf(computers: ReadonlyMap<string, Computer>, id: string) {
  const computer = computers.get(id);
  return computer === undefined ? stranger() : computerSeer(computer);
}
/** Which computer asks. */
export function whichComputer(computers: ReadonlyMap<string, Computer>, { body, ...asked }: Asked, now: string) {
  return asked.who === 'computer' && isNow(asked.at, now) && isFrom(asked, body) ? askerOf(computers, asked.device) : stranger();
}
