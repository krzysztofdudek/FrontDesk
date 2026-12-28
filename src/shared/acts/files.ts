import { done, refuse, type Result } from '../domain/result.ts';
import { summing, sumOf } from '../domain/sum.ts';
import type { FileStore } from '../ports/file-store.ts';
import type { Written } from '../ports/journal.ts';

/** A file that a person sends comes in pieces of this size, and lies here in the same pieces under the sum of the whole. */
export const PIECE = 8_000_000;
/** More than any phone sends in one go. */
const PIECES_MOST = 250;
/** `by`: a word for whoever brought it, as long as nothing that they may see names the file. Each has such pieces beside those of everybody else, so what comes of them never hangs on what lies here for others. */
export type Piece = { sha256: string; part: number; by: string | null };
type Whole = { sha256: string; bytes: number; by: string | null };

export const isSum = (one: unknown): one is string => typeof one === 'string' && /^[\da-f]{64}$/.test(one);
const nameOf = ({ sha256, part, by }: Piece) => by === null ? `${sha256}.${part}` : `${sha256}.${part}.${by}`;
/** The names under which the pieces of a whole file lie. */
export const piecesOf = ({ sha256, bytes }: { sha256: string; bytes: number }): readonly string[] => Array.from({ length: Math.ceil(bytes / PIECE) }, (_one, part) => nameOf({ sha256, part, by: null }));
const BY = /^[\da-f]{16}$/;
export const wordFor = (who: readonly (string | null)[]) => sumOf(JSON.stringify(who)).slice(0, 16);

/** So many bytes of files from one person may wait here at a time, until somebody has taken them. */
export const FILES_MOST = 500_000_000;
/** How much these files are together. The same one twice lies here once. */
export const together = (files: readonly { sha256: string; bytes: number }[]) => [...new Map(files.map(({ sha256, bytes }) => [sha256, bytes])).values()].reduce((sum, bytes) => sum + bytes, 0);

/** `isKept`: something that was taken names this file, so what lies here is right and nobody changes it any more. */
export async function takePiece(store: Pick<FileStore, 'bytes' | 'put'>, piece: Piece, bytes: Uint8Array, isKept = false): Promise<Result<null>> {
  if (!isSum(piece.sha256) || !Number.isInteger(piece.part) || piece.part < 0 || piece.part >= PIECES_MOST || bytes.length > PIECE) return refuse('bad-call');
  if (isKept && typeof await store.bytes(nameOf(piece)) !== 'string') return done(null);
  const came = await store.put(nameOf(piece), bytes);
  return came === 'written' ? done(null) : refuse(came === 'no room' ? 'no-room' : 'no-disk');
}
/** What a disk still takes: `short` when it takes words and no more files, `full` when hardly anything goes on it, `closed` when it refuses to be written. */
export type Room = 'enough' | 'short' | 'full' | 'closed';
/** Whether words still go on it. */
export const takesWords = (room: Room) => room === 'enough' || room === 'short';
/** So much stays free for what has to be written also then: that an answer went out, that a key has ended. */
const LEAST = 200_000_000;
/** Below this no file comes any more, and what people and agents write still does. */
export const LITTLE = 5_000_000_000;
/** How it stands with the disk now. One that took nothing a moment ago is tried, for a number alone does not say that it takes something again. */
export async function roomIn(store: FileStore, before: Room): Promise<Room> {
  const free = await store.room();
  if (typeof free === 'number' && free < LEAST) return 'full';
  const is = takesWords(before) ? 'enough' : ROOM[await store.put('tried', '')];
  return is === 'enough' && typeof free === 'number' && free < LITTLE ? 'short' : is;
}
export const ROOM: Readonly<Record<Written, Room>> = { written: 'enough', 'no room': 'full', 'could not ask': 'closed' };

/** Takes every piece of a file away for which nobody asks any more. What else lies there stays. */
export async function clearOut(store: Pick<FileStore, 'names' | 'drop'>, stays: (sha256: string, by: string | null) => boolean): Promise<void> {
  const names = await store.names();
  if (names === 'could not ask') return;
  for (const name of names) {
    const [sha256, part, by = null, more] = name.split('.');
    if (isSum(sha256) && /^\d+$/.test(part ?? '') && (by === null || BY.test(by)) && more === undefined && !stays(sha256, by)) await store.drop(name);
  }
}

/** Whether every piece is here and together they are the file that was signed. */
export async function hasFile(store: Pick<FileStore, 'bytes'>, { sha256, bytes, by }: Whole): Promise<boolean> {
  if (!isSum(sha256) || bytes > PIECE * PIECES_MOST) return false;
  const sum = summing();
  let came = 0;
  for (let part = 0; part < Math.ceil(bytes / PIECE); part += 1) {
    const piece = await store.bytes(nameOf({ sha256, part, by }));
    if (typeof piece === 'string') return false;
    sum.add(piece);
    came += piece.length;
  }
  return came === bytes && sum.whole() === sha256;
}
/** Puts a whole file that somebody has brought where it lies for everybody who may see what names it. It is written also when it lies there already, for the time that takes would tell. */
export async function settles(store: FileStore, { sha256, bytes, by }: Whole): Promise<boolean> {
  const all = Math.ceil(bytes / PIECE);
  let put = 0;
  for (; put < all; put += 1) {
    const piece = await store.bytes(nameOf({ sha256, part: put, by }));
    if (typeof piece === 'string' || await store.put(nameOf({ sha256, part: put, by: null }), piece) !== 'written') break;
    await store.drop(nameOf({ sha256, part: put, by }));
  }
  return put === all;
}
/** So many bytes of a file that lies here, from this place on, or null when it does not. At its end there are fewer. */
export async function partOf(store: Pick<FileStore, 'bytes'>, sha256: string, from: number, bytes: number): Promise<Uint8Array | null> {
  const parts: Uint8Array[] = [];
  for (let at = from; at < from + bytes; at = (Math.floor(at / PIECE) + 1) * PIECE) {
    const piece = await store.bytes(nameOf({ sha256, part: Math.floor(at / PIECE), by: null }));
    if (piece === 'could not ask' || (piece === 'nothing there' && parts.length === 0 && (at < PIECE || typeof await store.bytes(nameOf({ sha256, part: Math.floor(at / PIECE) - 1, by: null })) === 'string'))) return null;
    if (piece === 'nothing there') break;
    parts.push(piece.subarray(at % PIECE, Math.min(PIECE, from + bytes - (at - at % PIECE))));
    if (piece.length < PIECE) break;
  }
  return new Uint8Array(await new Blob(parts as Uint8Array<ArrayBuffer>[]).arrayBuffer());
}
