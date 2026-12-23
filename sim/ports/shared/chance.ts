import type { Chance } from '../../../src/shared/ports/chance.ts';

/** The same seed gives the same numbers. */
export function invented(seed = 1): Chance {
  let last = seed;
  return { below: (limit) => { last = (last * 48_271) % 2_147_483_647; return last % limit; } };
}
