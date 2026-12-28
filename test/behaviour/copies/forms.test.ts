import assert from 'node:assert/strict';
import test from 'node:test';
import { readWentBack, writeWentBack } from '../../../src/asking/forms/went-back.ts';
import { readCopies, WHYS, writeCopies } from '../../../src/copies/forms/copies.ts';
import { readCopy, writeCopy } from '../../../src/copies/forms/copy.ts';
import { minutesOf } from '../../../src/shared/domain/went-back.ts';
import wentBack from '../../saved/asking/went-back/1.json' with { type: 'json' };
import copies from '../../saved/copies/copies/1.json' with { type: 'json' };
import whole from '../../saved/copies/copy/1.json' with { type: 'json' };
import after from '../../saved/copies/copy/1-went-back.json' with { type: 'json' };

type Tree = Record<string, any>;
const FILES: readonly { name: string; saved: readonly object[]; /** The fields that may be missing. */ may?: readonly string[]; reads(text: string): object | null; writes(one: never): string }[] = [
  { name: 'copy.json', saved: [whole, after], reads: readCopy, writes: writeCopy }, { name: 'copies.json', saved: copies, may: ['about', 'missing'], reads: readCopies, writes: writeCopies }, { name: 'went-back.json', saved: [wentBack], reads: readWentBack, writes: writeWentBack },
];

test('what stands beside a copy, what came of the last try and what a computer heard of a return are read to the last field, and nothing that lacks one or has one more', () => {
  for (const { name, saved, may, reads, writes } of FILES) for (const one of saved as readonly Tree[]) {
    const read = reads(JSON.stringify(one));
    assert.ok(read, name);
    assert.deepEqual(JSON.parse(writes(read as never)), one, name);
    for (const field of Object.keys(one)) if (!may?.includes(field)) assert.equal(reads(JSON.stringify({ ...one, [field]: undefined })), null, `${name} without ${field}`);
    for (const other of [{ ...one, more: 1 }, { ...one, form: 2 }, [one], null]) assert.equal(reads(JSON.stringify(other)), null, name);
    assert.equal(reads(JSON.stringify(one).slice(0, -1)), null, 'half of it');
  }
});

test('a copy names its five parts once each, in the order in which they were read, and a return never lies before its copy', () => {
  const with_ = (change: (one: Tree) => void) => { const one = structuredClone(whole) as Tree; change(one); return readCopy(JSON.stringify(one)); };
  const [talk, answers] = whole.parts;
  const wrong: Record<string, (one: Tree) => void> = {
    'one is missing': (one) => { one['parts'].pop(); }, 'one more': (one) => { one['parts'].push(talk); }, 'another order': (one) => { one['parts'].splice(0, 2, answers, talk); }, 'one of them twice': (one) => { one['parts'][1] = talk; },
    'a journal without its lines': (one) => { one['parts'][0].lines = null; }, 'settings with lines': (one) => { one['parts'][4].lines = 80; }, 'no sum': (one) => { one['files'][0].sha256 = 'none'; },
    'a return after the copy': (one) => { one['went_back'] = { at: '2031-03-13T00:03:00.000Z', copy: '2031-03-11T00:03:00.000Z' }; }, 'a return before its own copy': (one) => { one['went_back'] = { at: '2031-03-10T00:03:00.000Z', copy: '2031-03-11T00:03:00.000Z' }; },
  };
  for (const [name, change] of Object.entries(wrong)) assert.equal(with_(change), null, name);
  assert.equal(readWentBack(JSON.stringify({ ...wentBack, at: '2031-03-11T00:03:00.000Z' })), null);
});

test('a try that failed has a reason, and one that held names its copy', () => {
  const [held] = copies;
  for (const why of WHYS) assert.ok(readCopies(JSON.stringify({ ...held, why, held: null })), why);
  for (const other of [{ ...held, held: null }, { ...held, why: 'something else' }]) assert.equal(readCopies(JSON.stringify(other)), null);
  const [file, line] = copies.slice(-2).map((one) => one.about);
  for (const about of [{ ...file, item: 0 }, { ...file, sha256: 'none' }, { ...file, of: 'files' }, { ...line, line: 0 }, { of: 'questions' }, 'questions']) assert.equal(readCopies(JSON.stringify({ ...copies.at(-1), about })), null, JSON.stringify(about));
  assert.equal(readCopies(JSON.stringify({ ...held, about: line })), null, 'what held has nothing wrong');
  const lacks = { sha256: '5d'.repeat(32), name: 'plan.png', item: 141 };
  for (const missing of [[], [{ ...lacks, item: 0 }], [{ ...lacks, more: 1 }], lacks]) assert.equal(readCopies(JSON.stringify({ ...held, missing })), null, JSON.stringify(missing));
  assert.equal(readCopies(JSON.stringify({ ...held, why: 'no-desk', held: null, missing: [lacks] })), null, 'without a copy nothing is missing in it');
});

test('the minutes of a return are whole ones, and never more than went by', () => {
  assert.deepEqual([['2031-03-12T16:40:00.000Z', 997], ['2031-03-12T00:03:59.999Z', 0], ['2031-03-12T00:04:00.000Z', 1]].map(([at]) => minutesOf({ at: `${at}`, copy: '2031-03-12T00:03:00.000Z' })), [997, 0, 1]);
});
