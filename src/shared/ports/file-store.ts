import type { Written } from './journal.ts';

/** Files that others read. Whoever looks finds the one before or the new one, never a part. */
export type FileStore = {
  /** Says that this program alone writes this file, until it ends, however that comes. Every program that writes the same file asks the same way. */
  hold(name: string): Promise<'held' | 'held by another' | 'could not ask'>;
  /** Whether a program holds it now, this one too. It takes nothing, so whoever wants to hold it finds it free. */
  isHeld(name: string): Promise<boolean | 'could not ask'>;
  put(name: string, what: string | Uint8Array): Promise<Written>;
  get(name: string): Promise<{ text: string } | 'nothing there' | 'could not ask'>;
  /** The same for a file that is no text. */
  bytes(name: string): Promise<Uint8Array | 'nothing there' | 'could not ask'>;
  /** The name of everything that lies there. */
  names(): Promise<readonly string[] | 'could not ask'>;
  /** Afterwards nothing of this name lies there, also when nothing did before. */
  drop(name: string): Promise<'gone' | 'could not ask'>;
  /** So many bytes this program may still write there. */
  room(): Promise<number | 'could not ask'>;
};
