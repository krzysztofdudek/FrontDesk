import type { FileStore } from '../../shared/ports/file-store.ts';

/** Files in one folder, as `FileStore` has them. Nobody holds one here. */
export type Store = Pick<FileStore, 'put' | 'get' | 'bytes' | 'names' | 'drop'>;
/** The folders in one folder that somebody has made by hand, most often on another disk. Nothing here ever makes that one: while its disk is taken out, whatever is written would lie on the wrong one. */
export type Folders = {
  /** Whether it is there, and whether anything lies in it. */
  stands(): Promise<'empty' | 'filled' | 'nothing there' | 'could not ask'>;
  /** The folders that lie in it, by their names, and no files. */
  names(): Promise<readonly string[] | 'nothing there' | 'could not ask'>;
  /** So many bytes may still be written there. */
  room(): Promise<number | 'could not ask'>;
  /** The files of one of them. The first `put` makes that folder and none above it. */
  store(name: string): Store;
  /** In one step. A name that is taken stays with what has it. */
  rename(from: string, to: string): Promise<'renamed' | 'taken' | 'could not ask'>;
  /** Afterwards no folder of this name lies there, also when none did before. */
  drop(name: string): Promise<'gone' | 'could not ask'>;
};
/** By the whole path of the folder. */
export type FoldersAt = (path: string) => Folders;
