import { hasRight, type Seer } from '../../people/offers.ts';

/** What a copy of the whole desk consists of, for the one computer that the settings name for it. A question of every area is in it, so nobody opens a journal before the right was asked for. */
export const copyFor = <Said>(who: Seer, reads: () => Promise<Said>): Promise<Said> | null => hasRight(who, 'copies') ? reads() : null;
/** A piece of it, for the same one. To every other computer nothing is there. */
export const pieceOfAll = (who: Seer, reads: () => Promise<Uint8Array | null>): Promise<Uint8Array | null> | null => hasRight(who, 'copies') ? reads() : null;
