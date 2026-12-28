import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { closeAll, openPage } from '../driver/browser.ts';
import { engineRoomFor } from '../driver/engine-room.ts';
import { savedText } from '../driver/folder.ts';
import { ADDRESS, computerKey, SERVER, shipped } from '../driver/service.ts';

after(closeAll);
const HANNA = 'Hanna Wilk';
const ASKED = {
  kind: 'decision', project: 'Returns portal', short: 'How long to send things back', text: 'How long can a customer send things back?', context: 'The page says 14 days today.', details: 'The number stands in one place.', permanent: true,
  options: [{ choice: '30 days', leads: 'More time to decide.', recommended: 'Nine of ten come within 21 days.' }, { choice: '14 days', leads: 'Nothing changes.' }],
};

test('chromium: the page of the shipped service opens at once, and what is answered there reaches the command', async (t) => {
  const { home, port, starts, written } = await shipped(t);
  const key = computerKey();
  const { command } = await engineRoomFor(t, { 'status --json': { text: await savedText('computers/status/An ordinary minute.json') } });
  await home.put('desk/desk.json', JSON.stringify({ form: 1, desk: 'attic', address: ADDRESS, port, areas: [{ name: 'Home', first: 1001 }], computers: [{ name: 'Attic', key: key.public, area: 'Home' }], engine_room: command, people: [{ name: HANNA, runs_the_page: true }] }));
  await home.put('.config/front-desk/key', key.file);
  await home.put('.config/front-desk/computer.json', JSON.stringify({ form: 1, server: { address: ADDRESS, key_file: '~/.config/front-desk/key' }, name: 'Attic', desk: 'attic', area: 'Home', lasting: ' • Lead' }));
  const service = await starts('service', [home.path('desk')], { until: /is open at/ });
  await home.put('question.json', JSON.stringify(ASKED));
  const asked = await starts('front-desk', ['ask', home.path('question.json')]);
  assert.equal(await asked.ended, 0, `${service.said()}\n${asked.said()}`);

  const page = await openPage('chromium', { ports: { [SERVER]: port }, address: `${ADDRESS}/`, zone: 'UTC' });
  t.after(page.close);
  await page.open();
  await page.press(/^A 30 days/);
  assert.match(await page.text(), /Goes out in\s10\ss/);
  await page.press('More');
  await page.press(/^Computers/);
  await page.page.getByText('Tides page').first().waitFor();

  /** Its ten seconds are over while the service is not there. */
  assert.equal(await service.ends(), 0, service.said());
  const again = await starts('service', [home.path('desk')], { until: /is open at/, isLater: true });
  await written('desk/answers.jsonl', '"kind":"sent"');
  const shown = await starts('front-desk', ['show', '1001'], { isLater: true });
  assert.equal(await shown.ended, 0, shown.said());
  assert.match(shown.said(), /Answer 1001\/1, Hanna Wilk[\s\S]*They chose: A, 30 days[\s\S]*That a person gave it is the word of the desk\./);
  assert.deepEqual([await again.ends(), page.wrong], [0, []], again.said());
});
