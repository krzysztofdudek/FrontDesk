import { DESK } from '../../people/offers.ts';
import type { COPY_PIECE, ReplyTo } from '../../questions/offers.ts';
import { isSum, partOf, piecesOf } from '../../shared/acts/files.ts';
import type { Of } from '../../shared/domain/closed.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { sumOf } from '../../shared/domain/sum.ts';
import { COPIED, type CopiedPart } from '../../shared/domain/whole-copy.ts';
import type { FileStore } from '../../shared/ports/file-store.ts';

type File = { sha256: string; bytes: number };
/** Everything that the desk keeps. `folder` holds its journals and its settings, `files` the files, and `named` is what its questions, its answers and its talk name now. */
export type WholeDesk = { folder: Pick<FileStore, 'bytes'>; files: Pick<FileStore, 'names' | 'bytes'>; named(): readonly File[] };
/** The file of each part, in the folder of the desk and in that of a copy. */
export const FILE_OF: Readonly<Record<CopiedPart, string>> = { talk: 'talk.jsonl', answers: 'answers.jsonl', questions: 'questions.jsonl', people: 'people.jsonl', settings: DESK };

const END_OF_LINE = 10;
/** One part as it lies on the disk now, and a journal only up to its last whole line: what stands behind it is being written. */
async function partNow(folder: WholeDesk['folder'], of: CopiedPart): Promise<Uint8Array | 'nothing there' | 'could not ask'> {
  const bytes = await folder.bytes(FILE_OF[of]);
  return typeof bytes === 'string' || of === 'settings' ? bytes : bytes.subarray(0, bytes.lastIndexOf(END_OF_LINE) + 1);
}
const linesIn = (bytes: Uint8Array) => bytes.reduce((lines, one) => one === END_OF_LINE ? lines + 1 : lines, 0);

/** What a copy consists of now. The journals are read in the order of `COPIED`, so whatever a line names is there. A journal that nobody has begun has no lines, and a desk without settings gives no copy. */
export async function consistsOf({ folder, files, named }: WholeDesk, at: string): Promise<Result<Omit<ReplyTo<'copy'>, 'form' | 'ok'>>> {
  /** A question that changes meanwhile names other files, and the lines of both are in the copy. */
  const before = named();
  const parts = [];
  for (const of of COPIED) {
    const now = await partNow(folder, of);
    if (now === 'could not ask' || (now === 'nothing there' && of === 'settings')) return refuse('no-disk');
    const bytes = now === 'nothing there' ? new Uint8Array() : now;
    parts.push({ of, bytes: bytes.length, lines: of === 'settings' ? null : linesIn(bytes), sha256: sumOf(bytes) });
  }
  const names = await files.names();
  if (names === 'could not ask') return refuse('no-disk');
  const lies = new Set(names);
  /** Whether its bytes are right, whoever fetches them finds out. A damaged one is named all the same: a copy without it would look whole. */
  const all = [...new Map([...before, ...named()].map(({ sha256, bytes }) => [sha256, { sha256, bytes }])).values()];
  return done({ at, parts, files: all.filter((one) => piecesOf(one).every((name) => lies.has(name))) });
}
/** A piece of one part or of one file as they lie there now, or null when there is none. Whoever puts the pieces together finds by the sum that a journal changed meanwhile. */
export async function pieceNow({ folder, files }: Omit<WholeDesk, 'named'>, { of, sha256, from, bytes }: Of<typeof COPY_PIECE>): Promise<Uint8Array | null> {
  if (of === 'file') return isSum(sha256) ? partOf(files, sha256, from, bytes) : null;
  const now = await partNow(folder, of);
  return typeof now === 'string' ? null : now.slice(from, from + bytes);
}
