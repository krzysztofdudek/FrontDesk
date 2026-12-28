/**
 * The disk of an invented computer. Every change of it is one step. The computer can be cut in the middle of a step, as when
 * the power fails: half of that step is there, and nothing that was running ever hears an answer again.
 */
export type Disk = {
  files: Map<string, string>;
  /** Folders that somebody has made, also while nothing lies in them. One with a file in it is there without that. */
  folders: Set<string>;
  /** What lies on another disk that somebody has taken out: neither its files nor its folders are there until it is back. */
  out: Set<string>;
  isOut(path: string): boolean;
  isThere(folder: string): boolean;
  full: boolean;
  /** So many bytes are free on it while it is not full. */
  free: number;
  /** Folders that this program has no right to any more. */
  shut: Set<string>;
  isShut(path: string): boolean;
  /** What cannot be read, a file or a folder, though it can be written. */
  blind: Set<string>;
  isBlind(path: string): boolean;
  /** Which program holds a file. It ends with the program, and who starts one anew says so. */
  held: Map<string, object>;
  /** How many steps were asked for since the computer was last mended. */
  steps(): number;
  cutAt(step: number): void;
  /** The end of this work, or that the computer was cut meanwhile. */
  orCut<T>(work: Promise<T>): Promise<T | 'cut'>;
  isCut(): boolean;
  mend(): void;
  /** Takes a file away, which needs no room. */
  drop(path: string): Promise<'gone' | 'could not ask'>;
  /** `frees`: a step that needs no room. */
  change(path: string, whole: () => void, half?: () => void, frees?: boolean): Promise<'written' | 'no room' | 'could not ask'>;
};

const liesIn = (places: ReadonlySet<string>, path: string) => [...places].some((place) => path === place || path.startsWith(`${place}/`));

export function makeDisk(): Disk {
  const never = new Promise<never>(() => {});
  let [steps, cutAt, dead] = [0, Infinity, false];
  /** Whoever works now. Work that has ended is not kept here, however long the computer runs. */
  const working = new Set<() => void>();
  const disk: Disk = {
    files: new Map(),
    folders: new Set(),
    out: new Set(),
    isOut: (path) => liesIn(disk.out, path),
    isThere: (folder) => !disk.isOut(folder) && (disk.folders.has(folder) || [...disk.files.keys(), ...disk.folders].some((path) => path.startsWith(`${folder}/`))),
    full: false,
    free: 100_000_000_000,
    shut: new Set(),
    blind: new Set(),
    held: new Map(),
    isShut: (path) => liesIn(disk.shut, path),
    isBlind: (path) => liesIn(disk.blind, path),
    steps: () => steps,
    cutAt: (step) => { cutAt = steps + step; },
    orCut: (work) => dead ? Promise.resolve('cut') : new Promise((resolve, reject) => {
      const isCut = () => { resolve('cut'); };
      working.add(isCut);
      work.then(resolve, reject).finally(() => { working.delete(isCut); });
    }),
    isCut: () => dead,
    mend() { [steps, cutAt, dead] = [0, Infinity, false]; },
    async drop(path) { if (dead) return never; if (disk.isShut(path)) return 'could not ask'; disk.files.delete(path); return 'gone'; },
    async change(path, whole, half, frees = false) {
      if (dead) return never;
      steps += 1;
      if (steps === cutAt) {
        dead = true;
        half?.();
        for (const isCut of working) isCut();
        working.clear();
        return never;
      }
      if (disk.isShut(path)) return 'could not ask';
      if (disk.full && !frees) return 'no room';
      whole();
      return 'written';
    },
  };
  return disk;
}
