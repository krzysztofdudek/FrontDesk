import type { FileStore } from '../../shared/ports/file-store.ts';
import { NO_WORDING, type Wording } from '../domain/unfit.ts';
import { readWording, WORDING } from '../forms/wording.ts';

/** What this computer says of its own about the words that go to a person, or the place in its file that nobody can use. */
export async function wordingOf(settings: FileStore): Promise<{ ok: true; value: Wording } | { ok: false; at: string | null }> {
  const lies = await settings.get(WORDING);
  if (lies === 'nothing there') return { ok: true, value: NO_WORDING };
  return lies === 'could not ask' ? { ok: false, at: null } : readWording(lies.text);
}
