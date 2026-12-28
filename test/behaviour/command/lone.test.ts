import assert from 'node:assert/strict';
import test from 'node:test';
import { answers, GONE_OUT, studioIn } from '../../../sim/studio.ts';
import { consent } from '../../../sim/worlds/agents-ask.ts';
import { house } from '../../../sim/worlds/hanna-house.ts';

const PAGE = 'http://localhost:4710';
const ALONE = { server: { address: PAGE, key_file: '~/.config/front-desk/key' }, network: 'localhost' };

test('on a computer alone, at http://localhost, a question goes out, a finger answers it there, and the command calls the signature good', async () => {
  const at = await house([], [], { page: PAGE, site: 'localhost' });
  const { asks, types, studio, thread } = await studioIn(at, { wants: ALONE });
  const status = await types('status');
  assert.match(status.says, /^Studio: questions go to http:\/\/localhost:4710\.\n[\s\S]*The desk answers\./);
  const item = await asks(consent());
  const page = await at.browser('Hanna Wilk');
  await answers(at, page, item, 'Sign with your face and send');
  await at.pass(GONE_OUT);
  const { code, says } = await types('use', item, '--for', 'the mail', '--text', 'mail.txt');
  assert.deepEqual([code, thread.got.length, /^YES/m.test(says)], [0, 1, true], says);
  assert.equal(studio.disk.files.has('~/.config/front-desk/not-theirs.jsonl'), false);
});

test('on a computer alone, at http://localhost, the digits for a first key are printed with that address', async () => {
  const at = await house([], [], { page: PAGE, site: 'localhost' }, { 'first-keys': ['Studio'] });
  const { types } = await studioIn(at, { wants: ALONE, thread: null });
  assert.match((await types('first-key')).says, /^Somebody has run this page since /);
  const { code, says } = await types('first-key', '--again');
  assert.deepEqual([code, /\nlocalhost:4710 {2}\d{4} \d{4} {2}\d\d:\d\d\n/.test(says)], [0, true], says);
});
