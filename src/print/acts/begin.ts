import { BEGINNING } from '../../shared/domain/moment.ts';
import { done, refuse, type Result } from '../../shared/domain/result.ts';
import { DOCUMENT } from '../domain/headers.ts';
import type { Compared } from '../domain/doubt.ts';
import { after, NOTHING, takenOver, versionIn, type Line } from '../domain/memory.ts';
import { pageOf, printOf } from '../domain/page.ts';
import { DOUBTS, readDoubts } from '../forms/doubts.ts';
import { readLine } from '../forms/prints.ts';
import type { PageFiles } from '../ports/page-files.ts';
import { versionLine } from './read-again.ts';
import { writeOrRefuse, type Book, type Notes } from './write-down.ts';

/**
 * Reads what this computer knows. A version that starts here for the first time is learned from its files; later only what was
 * written then is believed.
 */
export async function begin(ports: Notes & { pageFiles: PageFiles }, pages: readonly string[], network: string): Promise<Result<Book>> {
  const installation = await ports.pageFiles.read();
  if (installation === 'could not ask') return refuse('no-installation');
  const page = pageOf(installation, network);
  if (!page.has(DOCUMENT)) return refuse('no-installation');
  const written = await ports.journal.lines();
  if (written === 'could not ask') return refuse('no-journal');
  let memory = NOTHING;
  for (const [index, text] of (written === 'nothing there' ? [] : written).entries()) {
    const line = readLine(text);
    if (!line.ok) return refuse(`${line.refused}:${index + 1}`);
    memory = after(memory, line.value);
  }
  const told = await toldBefore(ports);
  if (!told.ok && memory.began === null) return told;
  const now = { at: ports.clock.now(), passed: ports.clock.passed() };
  const add = (lines: readonly Line[]) => { memory = lines.reduce(after, memory); };
  /** With an older file for Minions this is not the first start, and nobody knows any more when that was. */
  if (memory.began === null) add([{ kind: 'first-start', at: told.ok && told.value ? BEGINNING : now.at, high: now.at }]);
  add([{ kind: 'clock', ...now }]);
  if (told.ok && told.value) add(takenOver(memory, told.value, now.at));
  const { version } = installation;
  const known = versionIn(memory, version, network);
  if (known === null || known !== memory.versions.at(-1)) add([versionLine(now.at, installation, network, known?.print ?? printOf(page))]);
  /** Written anew as a whole, so a journal that takes no line is found now and not at the first doubt. */
  return writeOrRefuse(ports, { memory, lines: 0, behind: true, trouble: null }, pages, []);
}

/** What the file for Minions says, or null without one. */
async function toldBefore({ doubts }: Pick<Notes, 'doubts'>): Promise<Result<readonly Compared[] | null>> {
  const lies = await doubts.get(DOUBTS);
  if (lies === 'could not ask') return refuse('no-doubts');
  return lies === 'nothing there' ? done(null) : readDoubts(lies.text);
}
