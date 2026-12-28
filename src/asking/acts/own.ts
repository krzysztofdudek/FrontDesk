import type { Journal } from '../../shared/ports/journal.ts';
import type { Own } from '../domain/judged.ts';
import { remembered } from './remember.ts';

/** All by which this computer judges an answer, from its own files alone. */
export async function ownOf({ asked }: { asked: Journal }, { desk, area, coordinator }: Pick<Own, 'desk' | 'area' | 'coordinator'>): Promise<Own> {
  return { memory: await remembered(asked), desk, area, coordinator };
}
