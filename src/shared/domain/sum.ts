import { createHash } from 'node:crypto';

/** The same over what comes one piece after the other. */
export function summing() { const all = createHash('sha256'); return { add(one: Uint8Array) { all.update(one); }, whole: () => all.digest('hex') }; }
/** SHA-256 in hex, over one piece or over many in their order. */
export const sumOf = (...parts: readonly (string | Uint8Array)[]) => parts.reduce<ReturnType<typeof createHash>>((all, one) => all.update(one), createHash('sha256')).digest('hex');
