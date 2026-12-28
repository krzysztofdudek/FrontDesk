import type { Written } from './journal.ts';

/** Why there is no key to use. A key that others on this computer can read is none: any of them could speak in its name. */
export type NoKey = 'nothing there' | 'open to others' | 'no key' | 'could not ask';
/** `public` is a point on the curve P-256, 65 bytes in base64url: the name by which a desk knows this computer. */
export type OpenKey = { public: string; /** ECDSA with SHA-256 over these letters: r and s, 64 bytes in base64url. */ vouch(text: string): Promise<string> };
/** The key of this computer, in a file for one account. It speaks for the computer and never for a person. */
export type ComputerKey = {
  open(): Promise<OpenKey | NoKey>;
  /** Makes a key where there is none. One that is there stays, whatever is wrong with it. */
  make(): Promise<Written | 'there already'>;
};
