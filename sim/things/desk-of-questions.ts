/** A request as it comes to a door of a desk, and what the desk gives back. Null: nobody heard an answer. */
type Takes = (heard: { address: string; method: string; headers: Record<string, string>; body: Uint8Array }) => Promise<{ status: number; bytes: Uint8Array } | null>;
/** The desk of an invented area, as a computer where agents work sees it. */
export type InventedDesk = {
  silent: boolean;
  /** Whether the computer on which it runs is off. */
  isOff?(): boolean;
  /** Hears each question whether it is up, and whether that one is asked only once. */
  tried?(once: boolean): void;
  /** Why this computer cannot reach it, though it may well be up. */
  lost: 'no such name' | 'unknown certificate' | null;
  /** What its clock shows. */
  now(): string;
  /** Says something else than a desk would. */
  odd: string | null;
  /** What its doors for computers do with a call. */
  takes: Takes;
};
/** A desk without any question, for what needs no more of it. */
const empty = (now: () => string): Takes => async ({ body }) => {
  const SAYS: Readonly<Record<string, object>> = { status: { at: now(), desk: 'attic', area: 'Home', computer: 'Studio', open: true, waits: 0 }, list: { more: false, questions: [] } };
  const says = SAYS[String((JSON.parse(new TextDecoder().decode(body)) as { do: string }).do)];
  return says ? { status: 200, bytes: new TextEncoder().encode(JSON.stringify({ form: 1, ok: true, ...says })) } : { status: 404, bytes: new Uint8Array() };
};
export const makeDeskOfQuestions = (now: () => string, takes = empty(now), isOff = () => false): InventedDesk => ({ silent: false, isOff, lost: null, now, odd: null, takes });
