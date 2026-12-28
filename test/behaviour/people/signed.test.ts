import assert from 'node:assert/strict';
import test from 'node:test';
import * as checker from '../../../src/people/domain/signed-checker.mjs';
import { canonical, comparingText, digitsFrom, sentText } from '../../../src/shared/both/signed.js';
import { sumOf } from '../../../src/shared/domain/sum.ts';
import first from '../../saved/people/signed/1.json' with { type: 'json' };
import saved from '../../saved/people/signed/2.json' with { type: 'json' };

type Example = { name: string; what: string; expect: string; strength?: string; page?: string; person: string; digits?: string; agreed?: string; canonical?: string; sent: { text: string; place: string; to: string; files: string[] }; value: unknown; text: object; signed: object; entry: { id: string; public: string; site: string; pages: string[]; ended?: object }; end: object; people?: object; counting: object };
type Word = { word: string; strength?: string; page?: string; digits?: string; agreed?: string };
const EXAMPLES = saved.examples as unknown as Example[];
const listOf = ({ people = saved.people }: Example) => people;
const CHECKS: Record<string, (one: Example) => Word> = {
  answer: (one) => checker.checkAnswer(one.text, one.signed, listOf(one)) as Word,
  key: (one) => checker.checkKey(one.person, one.entry, listOf(one)) as Word,
  end: (one) => checker.checkEnd(one.person, one.end, listOf(one), one.counting) as Word,
  ended: (one) => checker.checkEnded(one.person, one.entry, listOf(one)) as Word,
  sends: (one) => checker.agreedOf(one.sent) as Word,
  digits: (one) => checker.digits(one.person, one.entry, one.people ?? { people: [] }) as Word,
};
const spelled = (spell: (value: unknown) => string, value: unknown) => { try { return spell(value); } catch { return null; } };

test('every good and every bad example of a signature gets the word that its form gives it', () => {
  for (const one of EXAMPLES) {
    const check = CHECKS[one.what];
    if (!check) continue;
    const came = check(one);
    assert.deepEqual([came.word, came.strength, came.page, came.digits, came.agreed], [one.expect, one.strength, one.page, one.digits, one.agreed], one.name);
  }
  assert.equal(EXAMPLES.filter(({ what }) => what in CHECKS).length, 293);
});

test('what the checker said of the first examples holds, but that an answer of a key that has ended is not called good any more', () => {
  const now = new Map(saved.examples.map((one) => [one.name, one]));
  const others = first.examples.filter((one) => now.get(one.name)?.expect !== one.expect);
  assert.deepEqual(first.examples.map((one) => ({ ...now.get(one.name), expect: null })), first.examples.map((one) => ({ ...one, expect: null })));
  assert.deepEqual(others.map(({ name, expect }) => [expect, now.get(name)?.expect]), Array.from({ length: 5 }, () => ['good', 'key-ended']));
});

test('the page spells what is signed as the checker does, and works out the same digits and the same sum of what goes out', async () => {
  for (const one of EXAMPLES) {
    if (one.what === 'canonical') for (const spell of [canonical, checker.canonical]) assert.equal(spelled(spell, one.value), one.canonical ?? null, one.name);
    if (one.what === 'sends' && one.agreed) assert.equal(sumOf(sentText(one.sent)), one.agreed, one.name);
    if (one.what === 'answer' && one.canonical) assert.equal(canonical(one.text), one.canonical, one.name);
    if (one.digits) assert.equal(digitsFrom(sumOf(comparingText({ key: one.entry.id, sum: sumOf(Buffer.from(one.entry.public, 'base64url')), site: one.entry.site, pages: one.entry.pages }))), one.digits.replaceAll(' ', ''), one.name);
  }
});
