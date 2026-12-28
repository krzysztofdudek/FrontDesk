import { textOf } from '../../../src/shared/both/bytes.js';
import type { ComputerKey, OpenKey } from '../../../src/shared/ports/computer-key.ts';
import { makeDisk, type Disk } from '../../things/disk.ts';
import { pairFor, publicOf, signedWith } from '../../things/computer-keys.ts';

const BEGINS = 'the computer ';
async function opened(name: string): Promise<OpenKey> {
  const pair = await pairFor(name);
  return {
    public: publicOf(pair),
    vouch: async (text) => textOf(signedWith(pair, new TextEncoder().encode(text))),
  };
}
/** On the invented disk lies the name of a pair, `word` when it is made here. `open` holds the files that other accounts can read. */
export const invented = (disk: Disk = makeDisk(), path = 'key', { word = path, open = new Set<string>() }: { word?: string; open?: ReadonlySet<string> } = {}): ComputerKey => {
  const isShut = () => disk.isBlind(path) || disk.isShut(path);
  return {
    async open() {
      const text = disk.files.get(path);
      if (isShut()) return 'could not ask';
      if (text === undefined) return 'nothing there';
      if (open.has(path)) return 'open to others';
      return text.startsWith(BEGINS) ? opened(text) : 'no key';
    },
    async make() { return isShut() ? 'could not ask' : disk.files.has(path) ? 'there already' : disk.change(path, () => { disk.files.set(path, `${BEGINS}${word}`); }); },
  };
};
