import assert from 'node:assert/strict';
import test from 'node:test';
import { invented } from '../../../sim/ports/shared/chance.ts';
import { randomChance } from '../../../src/shared/adapters/chance/random.ts';
import type { Chance } from '../../../src/shared/ports/chance.ts';

function contract(side: string, make: () => Chance) {
  test(`${side} chance: gives whole numbers from nought up to the limit, and not always the same`, () => {
    const chance = make();
    const given = Array.from({ length: 200 }, () => chance.below(1000));
    assert.ok(given.every((one) => Number.isInteger(one) && one >= 0 && one < 1000));
    assert.ok(new Set(given).size > 50);
    assert.equal(chance.below(1), 0);
  });
}

contract('simulated', () => invented());
contract('real', () => randomChance());
