import type { FileStore } from '../../shared/ports/file-store.ts';
import { isKnown, type Memory } from '../domain/memory.ts';
import { pageOf, printOf, type Page } from '../domain/page.ts';
import { unlikeOf } from '../domain/unlike.ts';
import { DOUBTS, readDoubts } from '../forms/doubts.ts';
import { readUnlike, UNLIKE, writeUnlike, type Seen } from '../forms/unlike.ts';
import type { PageFiles } from '../ports/page-files.ts';

/** A page as it was served, when it was not one that this computer knows. */
export type Strange = { page: string; print: string; served: Page };

/** Writes down how these pages differ from the one installed here, and returns all that is written now. What finds no room is tried again at the next look. */
export async function tellUnlike({ pageFiles, doubts }: { pageFiles: PageFiles; doubts: FileStore }, { memory, network }: { memory: Memory; network: string }, told: readonly Seen[], strange: readonly Strange[]): Promise<readonly Seen[]> {
  const fresh = strange.filter(({ page, print }) => !told.some((one) => one.page === page && one.print === print));
  if (fresh.length === 0) return told;
  const installation = await pageFiles.read();
  if (installation === 'could not ask') return told;
  const own = pageOf(installation, network);
  /** Files that were changed after this computer learned its page say nothing of the page that it knows. */
  if (!isKnown(memory, printOf(own))) return told;
  const all = [...told.filter((one) => !fresh.some(({ page }) => page === one.page)), ...fresh.map(({ page, print, served }) => ({ page, print, ...unlikeOf(own, served) }))];
  return await doubts.put(UNLIKE, writeUnlike(all)) === 'written' ? all : told;
}

/** How each of these pages differs now, as far as the carrier here has written it down. */
export async function unlikeNow(store: Pick<FileStore, 'get'>, pages: readonly string[]): Promise<readonly Seen[]> {
  const [lies, doubts] = [await store.get(UNLIKE), await store.get(DOUBTS)];
  const [told, read] = [typeof lies === 'string' ? null : readUnlike(lies.text), typeof doubts === 'string' ? null : readDoubts(doubts.text)];
  if (told === null || !read?.ok) return [];
  const isOpen = ({ page, print }: Seen) => read.value.pages.some((one) => one.page === page && one.differed.some((entry) => entry.print === print && entry.until === null));
  return told.filter((one) => pages.includes(one.page) && isOpen(one));
}
