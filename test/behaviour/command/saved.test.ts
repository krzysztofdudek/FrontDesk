import assert from 'node:assert/strict';
import test from 'node:test';
import { readLine as readAsked, writeLine as writeAsked } from '../../../src/asking/forms/asked.ts';
import { readInto, writeInto } from '../../../src/asking/forms/brought.ts';
import { readLine as readKey, writeLine as writeKey } from '../../../src/asking/forms/keys.ts';
import { readLetters, writeLetters } from '../../../src/asking/forms/letters.ts';
import { readLine as readNotTheirs, writeLine as writeNotTheirs } from '../../../src/asking/forms/not-theirs.ts';
import { readDoubts, writeAlone, writeDoubts } from '../../../src/print/forms/doubts.ts';
import { readLine as readPrint, writeLine as writePrint } from '../../../src/print/forms/prints.ts';
import { readWorded, writeWorded } from '../../../src/asking/forms/worded.ts';
import asked from '../../saved/asking/asked/1.json' with { type: 'json' };
import askedThen from '../../saved/asking/asked/1-of-0.1.0.json' with { type: 'json' };
import brought from '../../saved/asking/brought/1.json' with { type: 'json' };
import keys from '../../saved/asking/keys/1.json' with { type: 'json' };
import keysThen from '../../saved/asking/keys/1-of-0.1.0.json' with { type: 'json' };
import lettersThen from '../../saved/asking/letters/1-of-0.1.0.json' with { type: 'json' };
import notTheirs from '../../saved/asking/not-theirs/1.json' with { type: 'json' };
import worded from '../../saved/asking/worded/1.json' with { type: 'json' };
import doubtsThen from '../../saved/print/doubts/1-of-0.1.0.json' with { type: 'json' };
import printsThen from '../../saved/print/prints/1-of-0.1.0.json' with { type: 'json' };

/** What is read there, or null, whichever way its form says so. */
const come = <T>(read: { ok: true; value: T } | { ok: false }) => read.ok ? read.value : null;
/** Every journal that the program writes on a computer where agents work, with the lines that a version wrote. The key of a person is held to the last field by the checker, which has a word for each fault. */
const JOURNALS: readonly { name: string; lines: readonly object[]; reads(line: string): object | null; writes(read: never): string }[] = [
  { name: 'asked.jsonl', lines: [...asked, ...askedThen], reads: readAsked, writes: writeAsked },
  { name: 'worded.jsonl', lines: worded, reads: readWorded, writes: writeWorded },
  { name: 'brought.jsonl', lines: brought, reads: readInto, writes: writeInto },
  { name: 'keys.jsonl', lines: [...keys, ...keysThen], reads: readKey, writes: writeKey },
  { name: 'not-theirs.jsonl', lines: notTheirs, reads: readNotTheirs, writes: writeNotTheirs },
  { name: 'prints.jsonl', lines: printsThen, reads: (line) => come(readPrint(line)), writes: writePrint },
];
const KINDS = { 'asked.jsonl': ['asked', 'brought', 'good', 'heard', 'left', 'printed', 'sent', 'used'], 'keys.jsonl': ['came', 'compared', 'ended'], 'not-theirs.jsonl': ['doubted', 'good', 'settled'], 'prints.jsonl': ['clock', 'differs', 'first-start', 'page', 'right', 'unsure', 'version'] };

/** What only versions up to 0.1.2 counted is written as if they had not begun. */
const counted = (line: object) => 'day' in line ? { ...line, day: null } : line;

test('what version 0.1.0 wrote on a computer is read to the last letter, each kind of line of each journal', () => {
  for (const { name, lines, reads, writes } of JOURNALS) {
    for (const line of lines.map((one) => JSON.stringify(one))) { const read = reads(line); assert.ok(read, line); assert.deepEqual(JSON.parse(writes(read as never)), counted(JSON.parse(line))); }
    if (name in KINDS) assert.deepEqual([...new Set(lines.map((one) => (one as { kind: string }).kind))].sort(), KINDS[name as keyof typeof KINDS], name);
  }
  for (const one of lettersThen) assert.deepEqual(JSON.parse(writeLetters(readLetters(JSON.stringify(one))!)), one);
  for (const one of doubtsThen) { const read = come(readDoubts(JSON.stringify(one))); assert.ok(read); assert.deepEqual(JSON.parse(read.alone === null ? writeDoubts(read.pages, read.again) : writeAlone(read.alone)), one); }
});

test('a line on a computer that lacks something or has another number is not read, and one with something more only in the journal of the prints', () => {
  for (const { name, lines, reads } of JOURNALS) for (const line of lines as readonly Record<string, unknown>[]) {
    for (const [field, other] of [['form', { ...line, form: 2 }], ...name === 'prints.jsonl' ? [] : [['more', { ...line, more: 1 }] as const], ...Object.keys(line).map((one) => [one, { ...line, [one]: undefined }] as const)] as const) assert.equal(reads(JSON.stringify(other)), null, `${name}: ${line['kind']} ${field}`);
  }
});
