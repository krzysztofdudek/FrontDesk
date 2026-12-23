/**
 * The disk of an invented computer. Every change of it is one step. The computer can be cut in the middle of a step, as when
 * the power fails: half of that step is there, and nothing that was running ever hears an answer again.
 */
export type Disk = {
  files: Map<string, string>;
  full: boolean;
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
  /** Resolves when the computer is cut. */
  cut(): Promise<'cut'>;
  isCut(): boolean;
  mend(): void;
  change(path: string, whole: () => void, half?: () => void): Promise<'written' | 'no room' | 'could not ask'>;
};

const liesIn = (places: ReadonlySet<string>, path: string) => [...places].some((place) => path === place || path.startsWith(`${place}/`));

export function makeDisk(): Disk {
  const never = new Promise<never>(() => {});
  let [steps, cutAt, dead] = [0, Infinity, false];
  let gate = Promise.withResolvers<'cut'>();
  const disk: Disk = {
    files: new Map(),
    full: false,
    shut: new Set(),
    blind: new Set(),
    held: new Map(),
    isShut: (path) => liesIn(disk.shut, path),
    isBlind: (path) => liesIn(disk.blind, path),
    steps: () => steps,
    cutAt: (step) => { cutAt = steps + step; },
    cut: () => gate.promise,
    isCut: () => dead,
    mend() { [steps, cutAt, dead] = [0, Infinity, false]; gate = Promise.withResolvers(); },
    async change(path, whole, half) {
      if (dead) return never;
      steps += 1;
      if (steps === cutAt) {
        dead = true;
        half?.();
        gate.resolve('cut');
        return never;
      }
      if (disk.isShut(path)) return 'could not ask';
      if (disk.full) return 'no room';
      whole();
      return 'written';
    },
  };
  return disk;
}
