import { randomInt } from 'node:crypto';
import type { Chance } from '../../ports/chance.ts';

export const randomChance = (): Chance => ({ below: (limit) => randomInt(limit) });
