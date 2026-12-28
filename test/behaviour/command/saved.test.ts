import assert from 'node:assert/strict';
import test from 'node:test';
import { readLine as readAsked, writeLine as writeAsked } from '../../../src/asking/forms/asked.ts';
import { readInto, writeInto } from '../../../src/asking/forms/brought.ts';
import { readNote, writeNote } from '../../../src/asking/forms/talks.ts';
import { readLetters, writeLetters } from '../../../src/asking/forms/letters.ts';
import asked from '../../saved/asking/asked/1.json' with { type: 'json' };
import askedThen from '../../saved/asking/asked/1-of-0.1.0.json' with { type: 'json' };
import brought from '../../saved/asking/brought/1.json' with { type: 'json' };
import talks from '../../saved/asking/talks/1.json' with { type: 'json' };
import lettersThen from '../../saved/asking/letters/1-of-0.1.0.json' with { type: 'json' };

/** What is read there, or null, whichever way its form says so. */
const come = <T>(read: { ok: true; value: T } | { ok: false }) => read.ok ? read.value : null;
/** Every journal that the program writes on a computer where agents work, with the lines that a version wrote. */
const JOURNALS: readonly { name: string; lines: readonly object[]; reads(line: string): object | null; writes(read: never): string }[] = [
  { name: 'asked.jsonl', lines: [...asked, ...askedThen], reads: readAsked, writes: writeAsked },
  { name: 'brought.jsonl', lines: brought, reads: readInto, writes: writeInto },
];
const KINDS = { 'asked.jsonl': ['asked', 'brought', 'good', 'heard', 'left', 'printed', 'sent', 'used'] };

test('what version 0.1.0 wrote on a computer is read to the last letter, each kind of line of each journal', () => {
  for (const { name, lines, reads, writes } of JOURNALS) {
    for (const line of lines.map((one) => JSON.stringify(one))) { const read = reads(line); assert.ok(read, line); assert.deepEqual(JSON.parse(writes(read as never)), JSON.parse(line)); }
    if (name in KINDS) assert.deepEqual([...new Set(lines.map((one) => (one as { kind: string }).kind))].sort(), KINDS[name as keyof typeof KINDS], name);
  }
  for (const one of lettersThen) assert.deepEqual(JSON.parse(writeLetters(readLetters(JSON.stringify(one))!)), one);
});

test('a line on a computer that lacks something or has another number is not read, also one with something more', () => {
  for (const { name, lines, reads } of JOURNALS) for (const line of lines as readonly Record<string, unknown>[]) {
    for (const [field, other] of [['form', { ...line, form: 2 }], ['more', { ...line, more: 1 }] as const, ...Object.keys(line).map((one) => [one, { ...line, [one]: undefined }] as const)] as const) assert.equal(reads(JSON.stringify(other)), null, `${name}: ${line['kind']} ${field}`);
  }
});

test('a note of words for a thread is read as it was written, and not with something more', () => {
  for (const one of talks) assert.deepEqual(JSON.parse(writeNote(readNote(JSON.stringify(one))!)), one);
  assert.equal(readNote(JSON.stringify({ ...talks[0], more: 1 })), null);
});

