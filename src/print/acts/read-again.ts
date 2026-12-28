import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { DOCUMENT } from '../domain/headers.ts';
import { versionIn, type Line } from '../domain/memory.ts';
import { pageOf, printOf, type Installation } from '../domain/page.ts';
import type { PageFiles } from '../ports/page-files.ts';
import { writeOrRefuse, type Book, type Notes } from './write-down.ts';

export const versionLine = (at: string, { version }: Installation, network: string, print: string) => ({ kind: 'version', at, version, network, print }) as const satisfies Line;

/** The print of the installed version, before and now. `before` is null when this version has none yet. */
export type ReadAgain = { version: string; print: { before: string | null; now: string } };

/**
 * Believes the files of the installed version once more. A program that started while they were still being copied knows a page
 * that never was. Only whoever installs asks for this: a carrier that did it alone would believe a file that somebody changed.
 */
export async function readAgain(ports: Notes & { pageFiles: PageFiles }, book: Book, { pages, network }: { pages: readonly string[]; network: string }): Promise<Result<{ book: Book; said: ReadAgain }>> {
  const installation = await ports.pageFiles.read();
  if (installation === 'could not ask') return refuse('no-installation');
  const page = pageOf(installation, network);
  if (!page.has(DOCUMENT)) return refuse('no-installation');
  const now = printOf(page);
  const before = versionIn(book.memory, installation.version, network)?.print ?? null;
  const written = await writeOrRefuse(ports, { ...book, again: null }, pages, before === now ? [] : [versionLine(ports.clock.now(), installation, network, now)]);
  return written.ok ? done({ book: written.value, said: { version: installation.version, print: { before, now } } }) : written;
}
