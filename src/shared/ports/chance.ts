export type Chance = {
  /** A whole number from 0 up to the limit, without it. */
  below(limit: number): number;
};
