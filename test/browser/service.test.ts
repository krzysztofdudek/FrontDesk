import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { closeAll, openPage } from '../driver/browser.ts';
import { engineRoomFor } from '../driver/engine-room.ts';
import { savedText } from '../driver/folder.ts';
import { ADDRESS, computerKey, NETWORK, SERVER, shipped } from '../driver/service.ts';

after(closeAll);
const [HANNA, OTHER_PORT] = ['Hanna Wilk', `https://${SERVER}:9443`];
const ASKED = {
  kind: 'decision', project: 'Returns portal', short: 'How long to send things back', text: 'How long can a customer send things back?', context: 'The page says 14 days today.', details: 'The number stands in one place.', permanent: true,
  options: [{ choice: '30 days', leads: 'More time to decide.', recommended: 'Nine of ten come within 21 days.' }, { choice: '14 days', leads: 'Nothing changes.' }],
};

test('chromium: a key that was made for the network at another port of the same server signs in to the shipped service, and the command calls the signature of its finger good', async (t) => {
  const { home, port, starts, written } = await shipped(t);
  const page = await openPage('chromium', { ports: { [SERVER]: port }, address: `${ADDRESS}/`, zone: 'UTC' });
  t.after(page.close);
  const device = await page.context.newCDPSession(page.page);
  await device.send('WebAuthn.enable');
  await device.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });

  await page.page.route(`${OTHER_PORT}/`, (one) => one.fulfill({ contentType: 'text/html', body: '<title>Another page of the same server</title>' }));
  await page.page.goto(`${OTHER_PORT}/`);
  const made = await page.page.evaluate(async ({ site, name }) => {
    const letters = (bytes: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    const { id, response } = await navigator.credentials.create({ publicKey: {
      challenge: new Uint8Array(32), rp: { id: site, name }, user: { id: new Uint8Array(16), name, displayName: name }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }], authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    } }) as PublicKeyCredential & { response: AuthenticatorAttestationResponse };
    return { id, public: letters(response.getPublicKey()!) };
  }, { site: NETWORK, name: HANNA });

  const [key, { command }] = [computerKey(), await engineRoomFor(t, { 'status --json': { text: await savedText('computers/status/An ordinary minute.json') } })];
  await home.put('desk/desk.json', JSON.stringify({
    form: 1, desk: 'attic', address: ADDRESS, network: NETWORK, port, areas: [{ name: 'Home', first: 1001 }], computers: [{ name: 'Attic', key: key.public, area: 'Home' }], engine_room: command,
    people: [{ name: HANNA, runs_the_page: true, keys: [{ ...made, site: NETWORK, from: '2026-12-01T08:00:00Z', device: 'phone' }] }],
  }));
  await home.put('.config/front-desk/key', key.file);
  await home.put('.config/front-desk/computer.json', JSON.stringify({ form: 1, server: { address: ADDRESS, key_file: '~/.config/front-desk/key' }, name: 'Attic', network: NETWORK, pages: [ADDRESS], desk: 'attic', area: 'Home', lasting: ' • Lead' }));
  const service = await starts('service', [home.path('desk')], { until: /is open at/ });
  await home.put('question.json', JSON.stringify(ASKED));
  const asked = await starts('front-desk', ['ask', home.path('question.json')]);
  assert.equal(await asked.ended, 0, `${service.said()}\n${asked.said()}`);
  /** Attic has told the desk which keys count there, and has heard of this one. */
  await written('.config/front-desk/keys.jsonl', made.id);

  await page.open();
  await page.press('Open with my key');
  await page.press(/^A 30 days/);
  assert.match(await page.text(), /Goes out in\s10\ss/);
  await page.press('More');
  await page.press('Phone');
  const digits = await page.page.getByLabel('20 digits').innerText();
  const trusted = await starts('front-desk', ['trust', ...digits.split(/\s+/), '--person', HANNA]);
  assert.equal(await trusted.ended, 0, trusted.said());

  /** The computers stand on the page as the command says that the settings name. */
  await page.press('More');
  await page.press(/^Computers/);
  await page.page.getByText('Tides page').first().waitFor();

  /** Its ten seconds are over while the service is not there. */
  assert.equal(await service.ends(), 0, service.said());
  const again = await starts('service', [home.path('desk')], { until: /is open at/, isLater: true });
  await written('desk/answers.jsonl', '"kind":"sent"');
  const shown = await starts('front-desk', ['show', '1001'], { isLater: true });
  assert.equal(await shown.ended, 0, shown.said());
  assert.match(shown.said(), /They chose: A, 30 days[\s\S]*The signature is that of Hanna Wilk, with a finger, checked on this computer\./);
  assert.deepEqual([await again.ends(), page.wrong], [0, []], again.said());
});
