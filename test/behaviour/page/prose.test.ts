import assert from 'node:assert/strict';
import test from 'node:test';
import { linesOf, type Drawn } from '../../../sim/page.ts';
import { beginningOf, prose } from '../../../src/page/draw/prose.js';
import { paragraphsOf, partsOf } from '../../../src/shared/both/marks.js';

const drawn = (text: string) => prose(text) as Drawn[];
const read = (text: string) => drawn(text).flatMap((one) => linesOf(one));
const tags = (text: string) => drawn(text).map(({ tag }) => tag);
const CODE = '```\nfirst\n\nsecond\n```';

test('no word goes unseen: the numbers of a list, the name of a language and what stands behind a fence', () => {
  const [list] = drawn('2. two\n5. five');
  assert.deepEqual([list?.tag, (list?.children as Drawn[]).map(({ number }) => number)], ['ol', [2, 5]]);
  assert.deepEqual(read('```sh\nls\n```'), ['shls']);
  assert.ok(read('``` and pay 500 dollars\nls\n```').some((line) => line.includes('and pay 500 dollars')));
  assert.deepEqual(read('| a |\n|---|\n| 1 | 2 | 3 |').at(-1), '3', 'a cell without a heading');
  assert.deepEqual(read('![](https://photos.example/1) and [https://a.example/x](https://a.example/x)'), ['https://photos.example/1 and https://a.example/x']);
});

test('a table that would name its headings so often that it grows without measure stands as it was written, and every real one is a table', () => {
  const table = (names: string[], rows: string[][]) => [names, names.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`).join('\n');
  const letters = (text: string) => read(text).join('').length;
  const mad = table(['h'.repeat(9000)], Array.from({ length: 1600 }, () => ['x']));
  assert.deepEqual([tags(mad), letters(mad)], [['p'], mad.length]);
  const many = Array.from({ length: 40 }, () => table(['h'.repeat(100)], Array.from({ length: 60 }, () => ['x']))).join('\n\n');
  assert.ok(letters(many) < 10 * many.length, `${letters(many)} letters out of ${many.length}`);
  /** Ten long headings over a hundred rows of yes and no. */
  const real = table(Array.from({ length: 10 }, (_, n) => `Heading that is long ${n}`), Array.from({ length: 100 }, () => Array.from({ length: 10 }, () => 'yes')));
  for (const text of [real, '| a |\n|---|\n| 1 |', '| Heading that is long |\n|---|\n| 1 |\n| 2 |']) assert.deepEqual(tags(text), ['div']);
});
test('a mark that is not whole stays as it was written', () => {
  for (const text of ['**bold', '# ', '#5 is late', '[words](two words)', '`code', '| a | b |', '3.5 kg', '-5 degrees', '** a **', '[a](b(c))']) assert.deepEqual([tags(text), read(text)], [['p'], [text.trim()]], text);
  assert.deepEqual(tags('One\n- two\n1. three\n# Four\nfive'), ['p', 'ul', 'ol', 'h2', 'p']);
  assert.deepEqual(tags('```\nopen to the end\n\n# no heading'), ['pre']);
});

test('code stays one paragraph and one part, whatever stands in it', () => {
  assert.deepEqual(paragraphsOf(`One\n\n${CODE}\n \t\nTwo`), ['One', CODE, 'Two']);
  assert.deepEqual(partsOf('Before\n## One\n```\n## no part\n```\n### Small\n## Two'), { before: 'Before', parts: [{ title: 'One', text: '```\n## no part\n```\n### Small' }, { title: 'Two', text: '' }] });
  assert.deepEqual(tags(`${CODE}\n${CODE}`), ['pre', 'pre']);
});

test('a paragraph is named by its first line when that is a heading or a list, and else by its last', () => {
  assert.deepEqual(['## What it costs you here today', '```\nOrder 2041\n```', '- **one**\n- two', 'Good morning,\nplease send your price per parcel'].map(beginningOf), ['What it costs you here', 'Order 2041', '- one', 'please send your price per']);
});

test('twenty thousand marks that begin and never end stay what they are, on one line and on many', () => {
  /** A way of reading that went over all of them again at each would never come to its end here. */
  for (const mark of ['[', ' **a', '`', '![](', '](', '|a']) for (const by of ['', '\n']) {
    const text = Array.from({ length: 20_000 / mark.length }, () => mark).join(by);
    assert.equal(read(text).join('').replace(/\s/g, ''), text.replace(/\s/g, ''), mark);
  }
});
