import type { Written } from './journal.ts';

/** Files that others read. Whoever looks finds the one before or the new one, never a part. */
export type FileStore = {
  /** Says that this program alone writes this file, until it ends, however that comes. Every program that writes the same file asks the same way. */
  hold(name: string): Promise<'held' | 'held by another' | 'could not ask'>;
  put(name: string, text: string): Promise<Written>;
  get(name: string): Promise<{ text: string } | 'nothing there' | 'could not ask'>;
};
