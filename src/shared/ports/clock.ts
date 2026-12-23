export type Clock = {
  now(): string;
  /** How many thousandths of a second went by since this computer was started, asleep or awake. Whoever sets the clock does not change it. */
  passed(): number;
  /** Calls once this much time has passed, whatever the clock on the wall was set to meanwhile. */
  after(ms: number, what: () => Promise<void>): void;
};
