import type { FileStore } from '../../shared/ports/file-store.ts';
import type { Where } from '../domain/computer.ts';
import { COMPUTER, readComputer } from '../forms/computer.ts';

/** Reads where the questions of this computer go. */
export async function whereTo(settings: FileStore): Promise<Where> {
  const lies = await settings.get(COMPUTER);
  if (lies === 'nothing there') return { is: 'no-file' };
  if (lies === 'could not ask') return { is: 'closed-file' };
  const read = readComputer(lies.text);
  if (!read.ok) return { is: 'bad-file', bad: { field: read.field, why: read.why } };
  const { value: { server, ...rest }, passedOver } = read;
  return server ? { is: 'desk', computer: { server, ...rest }, passedOver } : { is: 'no-server', passedOver };
}
