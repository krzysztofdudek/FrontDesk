import type { Key } from './book.ts';

/** What a computer says of a key: `why` is null while it counts it. One that has said nothing since the desk started has not `spoken`, and nobody knows whether it still counts the key. */
export type Says = { key: string; on: string; why: string | null; spoken: boolean };
export const ENDED = 'ended';

/** The computers that confirm the end of a key, or null as long as one of them may count it. */
export function confirmedBy(key: Key, says: readonly Says[]): readonly string[] | null {
  const said = says.filter((one) => one.key === key.entry.id);
  return key.ended !== null && said.every(({ why, spoken }) => spoken && why !== null) ? said.filter(({ why }) => why === ENDED).map(({ on }) => on) : null;
}
