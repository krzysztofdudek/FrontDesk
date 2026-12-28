import type { WentBack } from '../../shared/domain/went-back.ts';
import type { FileStore } from '../../shared/ports/file-store.ts';
import { readWentBack, WENT_BACK_FILE, writeWentBack, type HeardBack } from '../forms/went-back.ts';

type Settings = Pick<FileStore, 'get' | 'put'>;
/** `old-desk`: what answers there knows nothing of the return that this computer has heard of, or only of an earlier one. `closed-return`: nobody can read or write here what was heard of it. */
export type Unbelieved = { is: 'old-desk'; went: WentBack } | { is: 'closed-return' };

/** What this computer has heard of a return of its desk, or null. A file about a desk of another name says nothing about this one. */
export async function heardBack(settings: Pick<FileStore, 'get'>, desk: string): Promise<HeardBack | null | 'could not ask'> {
  const lies = await settings.get(WENT_BACK_FILE);
  if (typeof lies === 'string') return lies === 'nothing there' ? null : lies;
  const read = readWentBack(lies.text);
  return read === null ? 'could not ask' : read.desk === desk ? read : null;
}
/**
 * Whether the desk that says this of its last return is the one whose word counts here. A return is written down before anything is done with the reply that told of it.
 * Without the name of its desk this computer takes no answer for signed anyhow.
 */
export async function believed(settings: Settings, desk: string | null, said: WentBack | null): Promise<null | Unbelieved> {
  if (desk === null) return null;
  const known = await heardBack(settings, desk);
  if (known === 'could not ask') return { is: 'closed-return' };
  if (known !== null && (said === null || said.at < known.at)) return { is: 'old-desk', went: { at: known.at, copy: known.copy } };
  if (said === null || said.at === known?.at) return null;
  return await settings.put(WENT_BACK_FILE, writeWentBack({ desk, at: said.at, copy: said.copy, told: [] })) === 'written' ? null : { is: 'closed-return' };
}
/** Writes down that these threads have heard what this return took from them. It is read once more, for a command may have heard of a later one meanwhile. */
export async function notesTold(settings: Settings, desk: string, at: string, threads: readonly (string | null)[]): Promise<'written' | 'not remembered'> {
  const known = await heardBack(settings, desk);
  if (known === null || known === 'could not ask' || known.at !== at) return 'not remembered';
  return await settings.put(WENT_BACK_FILE, writeWentBack({ ...known, told: [...new Set([...known.told, ...threads])] })) === 'written' ? 'written' : 'not remembered';
}
