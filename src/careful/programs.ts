import { execFile } from 'node:child_process';

export type Limits = { limitMs: number; largest: number };
/** `aside`: what it wrote beside its answer, where a command says why it did nothing. */
export type Ended = { code: number; said: Uint8Array; aside?: Uint8Array };

/** Starts a program, hands it this text and waits for its end. Throws when it does not start, takes too long, says too much or is stopped from outside, for then nobody knows what it did. */
export const run = (program: string, given: readonly string[], { limitMs, largest }: Limits, handed = ''): Promise<Ended> => new Promise((resolve, reject) => {
  const started = execFile(program, given, { encoding: 'buffer', timeout: limitMs, maxBuffer: largest, killSignal: 'SIGKILL', windowsHide: true }, (error, said, aside) => {
    if (error && typeof error.code !== 'number') reject(error);
    else resolve({ code: typeof error?.code === 'number' ? error.code : 0, said: new Uint8Array(said), aside: new Uint8Array(aside) });
  });
  /** One that ends before it has read all of it is judged by its end. */
  started.stdin?.on('error', () => {});
  started.stdin?.end(handed);
});
