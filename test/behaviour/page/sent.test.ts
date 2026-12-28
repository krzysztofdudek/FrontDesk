import assert from 'node:assert/strict';
import test from 'node:test';
import type { Device, Page } from '../../../sim/page.ts';
import type { SentText } from '../../../sim/things/given.ts';
import { agentsOf, withAgents } from '../../../sim/worlds/hanna-agents.ts';
import { clock } from '../../../sim/worlds/hanna-asks.ts';
import { open } from '../../../sim/worlds/hanna-page.ts';
import { reach } from '../../../sim/worlds/hanna-states.ts';

const CANNOT_KNOW = 'Here stands what an agent sent on a consent that you gave on this page. What went out in another way, or on a yes in a talk, this page cannot know.';
const rows = (page: Page) => page.all().filter((one) => one.act === 'letter');
const find = (page: Page, words: string) => page.write('find-sent', words);

test('what was sent stands as a tab beside the agents, the latest on top, and says what the page cannot know: #sent #sent-none', () => {
  for (const device of ['phone', 'computer'] as Device[]) {
    const page = reach('sent', device), none = reach('sent-none', device);
    assert.deepEqual(rows(page).map(({ value }) => value), ['144 sent', '139 sent', '131 sent', '90002 sent']);
    assert.ok(page.says(CANNOT_KNOW) && page.says('Went out 10:36') && page.says('Begun at 9:58. No word since.') && page.says('Nobody knows whether it went out'));
    assert.ok(none.says(CANNOT_KNOW) && none.says('Nothing yet.'));
    assert.equal(none.all().some((one) => one.field === 'find-sent'), false);
    page.press('Agents');
    assert.equal(page.says(CANNOT_KNOW), false);
  }
});

test('one that is open shows where it went, the text, the files and the yes: #sent-text', () => {
  const page = reach('sent-text', 'phone');
  for (const words of ['Went out 10:36.', 'Alder Parcel, Brook Express, Tern Post', 'By mail, from your address', 'You agreed at 10:21, to question 144.', 'If you cannot serve a depot, leave its row empty.', 'Volumes 2026.xlsx', 'That it went out, and when, is what the agent said.']) assert.ok(page.says(words), words);
  page.press('Sent');
  assert.equal(rows(page).length, 4);
});

test('any word in it finds it', () => {
  const page = reach('sent', 'phone');
  for (const [words, found] of [['depot north', ['90002 sent']], ['carriers 144', ['144 sent']], ['website depot', []], ['five working days', ['131 sent']], ['xlsx', ['144 sent']]] as const) {
    find(page, words);
    assert.deepEqual(rows(page).map(({ value }) => value), found, words);
  }
  assert.ok(reach('sent', 'phone').says('Alder Parcel'));
  find(page, 'christmas');
  assert.ok(page.says('Nothing here has these words.'));
});

const HOSTILE: SentText = {
  id: '7 sent', item: '7', project: 'Returns portal', area: 'Home', title: '<img src=x onerror=alert(1)>', to: '<b>all</b>', place: 'By mail', text: '<script>alert(1)</script>\n\n[press](javascript:alert(1)) \u202e00.01\u202c',
  files: [{ name: 'gone.pdf', sha256: 'a'.repeat(64), bytes: 1000, type: 'application/pdf', says: null, gone: true }], agreed: clock('9:00'), begun: clock('9:01'), done: null, lost: false,
};

test('what an agent wrote is drawn as text, a file that went leaves only its name, and nothing is sent before the agent said so', () => {
  const page = withAgents({ who: 'hanna', device: 'phone' }, { agents: agentsOf(), change: (given) => { given.sent = [HOSTILE, { id: 'broken' } as SentText]; } });
  page.press('Sent');
  assert.ok(page.says('Something stands here that this page has no words for.'));
  page.event({ what: 'press', act: 'letter', value: '7 sent' });
  assert.ok(page.says('<script>alert(1)</script>') && page.says('gone.pdf') && page.says('This file is not kept here any more.'));
  assert.equal(page.says('Went out'), false);
  assert.equal(page.all().some((one) => ['script', 'img', 'a'].includes(one.tag)), false);
  assert.equal(page.buttons().some((one) => one.act === 'fetch' || one.act === 'open-file'), false);
});

test('without talks the page is the one of before, and Sent stands under More', () => {
  const page = open({ who: 'hanna', device: 'phone' }, (given) => { given.sent = []; });
  assert.equal(page.all().some((one) => one.look === 'tabs'), false);
  page.press('More');
  page.press('Sent');
  assert.ok(page.says(CANNOT_KNOW) && page.says('Nothing yet.'));
  page.press('More');
  assert.ok(page.says('Your answers'));
});
