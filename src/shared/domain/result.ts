/** `hours`: what a text whose hour cannot be right is dated after next: the hour of the desk, and that of another answer which stands in the way. */
export type Refusal = { ok: false; refused: string; hours?: { at: string; after: string | null } };
export type Result<T> = { ok: true; value: T } | Refusal;
export const refuse = (refused: string): Refusal => ({ ok: false, refused });
export const done = <T>(value: T): Result<T> => ({ ok: true, value });
