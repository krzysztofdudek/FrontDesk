import { join } from 'node:path';
import type { Journal } from '../../ports/journal.ts';
import { atPlace } from '../file-store/own.ts';
import { fileJournal } from './file.ts';

/** A journal of this computer, wherever it lies now. It makes no folder: only `setup` and the way back do. */
export function ownJournal(home: string, name: string, rest?: () => Promise<void>): Journal {
  const at = <T>(does: (journal: Journal) => Promise<T>) => atPlace<T | 'could not ask'>(home, 'could not ask', (came) => came === 'could not ask' || came === 'nothing there', (folder) => does(fileJournal(join(folder(name), name), rest, 'left')));
  return {
    add: (line) => at((journal) => journal.add(line)),
    lines: () => at((journal) => journal.lines()),
    keep: (lines) => at((journal) => journal.keep(lines)),
  };
}
