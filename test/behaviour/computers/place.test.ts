import assert from 'node:assert/strict';
import test from 'node:test';
import { folderOf, namedIn, pathIn, placeOf, type Lies } from '../../../src/shared/domain/place.ts';

const at = (old: Lies, moved: Lies, oldSettings = false) => placeOf({ old, moved, oldSettings });

test('the old place counts while it is a folder and nothing has moved, and else the new one', () => {
  assert.deepEqual([at('folder', 'nothing'), at('link', 'nothing', true), at('nothing', 'nothing'), at('file', 'nothing')], ['old', 'old', 'new', 'new']);
  assert.deepEqual([at('nothing', 'folder'), at('file', 'folder'), at('folder', 'folder'), at('nothing', 'link')], ['new', 'new', 'new', 'new']);
});
test('settings at the old place beside the folder of the new one: neither counts, and what nobody can find out closes', () => {
  assert.deepEqual([at('folder', 'folder', true), at('link', 'link', true)], ['both', 'both']);
  assert.deepEqual([at('could not ask', 'nothing'), at('folder', 'could not ask'), at('nothing', 'file')], ['could not ask', 'could not ask', 'could not ask']);
});

const OLD = '~/.config/front-desk';
const [CONFIG, DATA] = ['~/.oma/front-desk/config', '~/.oma/front-desk/data/computer'];

test('the two settings lie in config and everything else in data, and a sentence names the place that counts', () => {
  assert.deepEqual([folderOf('new', 'computer.json'), folderOf('new', 'wording.json'), folderOf('new', 'keys.jsonl'), folderOf('old', 'computer.json')], [CONFIG, CONFIG, DATA, OLD]);
  assert.deepEqual([namedIn('new', 'key'), namedIn('new', ''), namedIn('old', 'key'), namedIn('both', 'key')], [`${DATA}/key`, DATA, `${OLD}/key`, `${OLD}/key`]);
});
test('a written path leads to the place that counts, whichever of the two it names, and any other stays', () => {
  for (const written of [`${OLD}/key`, `${DATA}/key`]) assert.deepEqual([pathIn('old', written), pathIn('new', written)], [`${OLD}/key`, `${DATA}/key`], written);
  assert.deepEqual([pathIn('new', OLD), pathIn('old', DATA), pathIn('new', CONFIG), pathIn('old', `${CONFIG}/computer.json`), pathIn('new', `${OLD}/computer.json`)], [DATA, OLD, CONFIG, `${OLD}/computer.json`, `${CONFIG}/computer.json`]);
  assert.equal(pathIn('new', '/srv/account/.config/front-desk/key', '/srv/account'), '/srv/account/.oma/front-desk/data/computer/key');
  for (const other of ['~/desk', '~/.config/front-desk-old/key', '~/.oma/front-desk/data/desk', '/srv/other/.config/front-desk/key']) assert.equal(pathIn('new', other, '/srv/account'), other);
  assert.equal(pathIn('both', `${OLD}/key`), `${OLD}/key`);
});
