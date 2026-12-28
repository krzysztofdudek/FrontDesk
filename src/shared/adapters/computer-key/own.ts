import type { ComputerKey } from '../../ports/computer-key.ts';
import { led } from '../file-store/own.ts';
import { keyFile } from './file.ts';

/** The key in the file that a path names, wherever that leads now. Making one is part of setting a computer up, so its folder is made. */
export function ownKey(home: string, written: string): ComputerKey {
  return {
    async open() {
      const path = await led(home, written);
      const came = await keyFile(path).open();
      if (came !== 'nothing there' && came !== 'could not ask') return came;
      const now = await led(home, written);
      return now === path ? came : keyFile(now).open();
    },
    async make() { return keyFile(await led(home, written)).make(); },
  };
}
