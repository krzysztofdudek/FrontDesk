import type { Installation } from '../domain/page.ts';

export type PageFiles = {
  /** The files of the page in the installation of this computer: everything that lies in the folders of the page. */
  read(): Promise<Installation | 'could not ask'>;
};
