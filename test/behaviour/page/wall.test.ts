import assert from 'node:assert/strict';
import test from 'node:test';
import type { Device, Page } from '../../../sim/page.ts';
import { NOW, ROW, ZONE } from '../../../sim/worlds/hanna-asks.ts';
import { go, open } from '../../../sim/worlds/hanna-page.ts';
import { toKeep } from '../../../src/page/state/kept.js';
import { begin } from '../../../src/page/state/page.js';

const EACH: Device[] = ['phone', 'computer'];
const send = (page: Page) => { page.press('Send'); if (page.state.finger) page.finger(); };

test('words and files that name Halden go nowhere before the person has read that the coordinator does not work for it', () => {
  for (const device of EACH) for (const words of ['Halden pays 4 per cent too much', 'And hal\u200bden pays too much', 'HALDEN: ask again']) {
    const page = open({ who: 'hanna', device });
    page.write('say', words);
    page.key('Enter', { field: 'say' });
    assert.deepEqual([page.desk.sent, page.state.drafts.say], [[], words]);
    assert.ok(page.has('Send to the coordinator') && !page.has('send'));
  }
  const page = open({ who: 'hanna', device: 'phone' });
  page.file('say', 'Halden rates 2027.xlsx');
  page.key('Enter', { field: 'say' });
  assert.deepEqual(page.desk.sent, []);
  page.press('Send to the coordinator');
  assert.deepEqual(page.desk.sent.map(({ do: what }) => what), ['say'], 'because the person has said so');
  const beside = open({ who: 'hanna', device: 'phone' });
  beside.write('say', 'Haldenberg can wait.');
  send(beside);
  assert.equal(beside.desk.sent.length, 1, 'another name that only begins the same');
});

test('words under a question of Halden that has ended can be copied, and never go to the coordinator', () => {
  for (const device of EACH) {
    const page = go(open({ who: 'hanna', device }), ROW.halden);
    page.answer('Take the list from May');
    page.desk.ends(ROW.halden, { why: 'withdrawn' });
    page.give();
    assert.ok(!page.has('Send these words to the coordinator'));
    page.press('Copy these words');
    assert.equal(page.copied, 'Take the list from May');
    assert.deepEqual([page.desk.sent, page.state.drafts.say], [[], undefined]);
  }
});

test('this device keeps drafts, what waits for the network and what was seen, and a page that begins anew has them', () => {
  const page = go(open({ who: 'hanna', device: 'phone' }), ROW.label);
  page.answer('Look at the line');
  const kept = toKeep(page.state);
  assert.deepEqual(kept.drafts, { [ROW.label]: 'Look at the line' });
  const again = begin({ device: 'phone', zone: ZONE, at: Date.parse(NOW), ...kept } as never) as any;
  assert.deepEqual(again.drafts, kept.drafts);
});
