export type Refusal = { ok: false; refused: string };
export type Result<T> = { ok: true; value: T } | Refusal;
export const refuse = (refused: string): Refusal => ({ ok: false, refused });
export const done = <T>(value: T): Result<T> => ({ ok: true, value });
