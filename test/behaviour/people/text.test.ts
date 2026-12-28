import assert from 'node:assert/strict';
import test from 'node:test';
import { canonical, sentText } from '../../../src/shared/both/text.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';
import saved from '../../saved/people/signed/2.json' with { type: 'json' };

type Example = { name: string; what: string; canonical?: string; agreed?: string; sent: { text: string; place: string; to: string; files: string[] }; value: unknown; text: object };
const spelled = (value: unknown) => { try { return canonical(value); } catch { return null; } };

/** A version before signed these texts, and its answers are kept, so their sums have to come out as then. */
test('an answer and all that goes out are spelled as the saved examples spell them', () => {
  const examples = saved.examples as unknown as Example[];
  for (const one of examples) {
    if (one.what === 'canonical') assert.equal(spelled(one.value), one.canonical ?? null, one.name);
    if (one.what === 'sends' && one.agreed) assert.equal(sumOf(sentText(one.sent)), one.agreed, one.name);
    if (one.what === 'answer' && one.canonical) assert.equal(canonical(one.text), one.canonical, one.name);
  }
  assert.ok(['canonical', 'sends', 'answer'].every((what) => examples.some((one) => one.what === what)));
});
