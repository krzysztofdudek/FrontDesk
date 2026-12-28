import type { FileStore } from '../../shared/ports/file-store.ts';
import { copyOf, type Copy } from '../domain/copy.ts';
import { BESIDE, readBeside, writeBeside, type Beside } from '../forms/beside.ts';
import { COPIED, readCopied } from '../forms/copied.ts';
import { DESK, readDesk } from '../forms/desk.ts';

/** The desk of this computer. `folder`: null when the file that names it cannot be read, so nobody finds its copy either. `keeper`: the computer that its settings name for the copy, as they stand there now, or null. */
export type DeskHere = { folder: string | null; added: Beside['added']; copy: Copy; keeper: string | null };

/**
 * What `front-desk status` on this computer has to know of its desk. It is the one to which the questions of this computer go, so one that somebody tries out here at another address leaves the file alone,
 * and of two at the same address the first one has it. `asks`: the addresses that this computer knows as its desk, or null where nobody can read them. `beside`: null for a service without a desk, after which none stands here any more.
 */
export async function tellDesk(settings: Pick<FileStore, 'hold' | 'isHeld' | 'put' | 'drop'>, beside: Beside | null, { address, asks }: { address: string | null; asks: readonly string[] | null }): Promise<'told' | 'left alone'> {
  const writes = 'beside';
  if (beside === null) return await settings.isHeld(writes) === false && await settings.drop(BESIDE) === 'gone' ? 'told' : 'left alone';
  if (address !== null && asks?.includes(address) === false) return 'left alone';
  return await settings.hold(writes) === 'held' && await settings.put(BESIDE, writeBeside(beside)) === 'written' ? 'told' : 'left alone';
}

/** Null on a computer where no desk stands. */
export async function deskHere(settings: Pick<FileStore, 'get'>, folderAt: (path: string) => Pick<FileStore, 'get'>, now: string): Promise<DeskHere | null> {
  const lies = await settings.get(BESIDE);
  if (lies === 'nothing there') return null;
  const beside = lies === 'could not ask' ? lies : readBeside(lies.text);
  if (beside === 'could not ask' || beside === null) return { folder: null, added: null, keeper: null, copy: { is: 'unknown', why: beside === null ? 'damaged' : 'closed' } };
  const [said, written] = [await folderAt(beside.desk).get(COPIED), await folderAt(beside.desk).get(DESK)];
  const read = typeof written === 'string' ? null : readDesk(written.text);
  return { folder: beside.desk, added: beside.added, keeper: read?.ok ? read.value.copies : null, copy: copyOf(typeof said === 'string' ? said : readCopied(said.text), now) };
}
