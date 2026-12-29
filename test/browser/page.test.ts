import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import type { AddressInfo } from 'node:net';
import test, { after, type TestContext } from 'node:test';
import { openForBrowser } from '../../sim/open.ts';
import { NOW, ROW, ZONE, type Name } from '../../sim/worlds/hanna-asks.ts';
import { HERE, house, PAGE } from '../../sim/worlds/hanna-house.ts';
import { reach, STATES } from '../../sim/worlds/hanna-states.ts';
import { drawIcon, farthest, ICONS } from '../driver/icons.ts';
import { closeAll, fingerOn, KINDS, openPage, pageHere, type Kind } from '../driver/browser.ts';
import { openGlass } from '../driver/glass.ts';
import { room } from '../../sim/worlds/computers-states.ts';
import { job } from '../../sim/worlds/hanna-computers.ts';

const HOME = 'attic.hanna.example';
const installed = await pageHere();
const EACH = Object.keys(KINDS) as Kind[];
after(closeAll);

type Around = { asks?: readonly Name[]; /** The desk serves this computer alone. */ alone?: boolean; noLead?: boolean; device?: 'phone' | 'computer'; height?: number; calls?: boolean; hasTouch?: boolean; before?: () => void; who?: string };
/** Hanna's house behind its real doors, and her page in a real browser. */
async function opened(t: TestContext, kind: Kind, { asks, alone = false, noLead = false, ...more }: Around = {}) {
  const pageAt = (port: number) => alone ? `http://localhost:${port}` : PAGE;
  const at = await openForBrowser({ installed, isAlone: alone, make: (port) => house(asks, [], alone ? { page: pageAt(port), site: 'localhost' } : { ...HERE, noLead }), failed: (error) => { throw error; } });
  const page = await openPage(kind, { ...more, ports: { [HOME]: at.port }, address: `${pageAt(at.port)}/`, at: NOW, zone: ZONE });
  t.after(async () => { await page.close(); await at.close(); });
  await page.open();
  return { ...at, ...page };
}

/** Goes to a question over the list, as a person does. */
async function goes(page: { press(name: string | RegExp): Promise<void> }, title: string, device = 'phone') {
  if (device === 'phone') await page.press(/questions? waits?/);
  await page.press(/^\d+ of \d+$/);
  await page.press(new RegExp(`^${title.replace('?', '\\?')}`));
}
const HANNA = 'Hanna Wilk';
/** What the agent of a project has been given: which question, which answer, which words. */
const has = (project: { answers: { question: { item: string }; proof: { text: Record<string, unknown> } }[] } | undefined) => project!.answers.map(({ question, proof: { text } }) => [question.item, text['pick'], text['words']]);
/** What a page that an agent made tries out: it writes down what it could do. */
const NOSY = `<!doctype html><title>made by an agent</title><p id="said">nothing ran</p><script>
  const got = [];
  const reads = (does) => { try { return JSON.stringify(does()) ?? 'nothing'; } catch (error) { return error.name; } };
  const tries = (what, does) => { try { got.push(what + ': ' + (does() ?? 'done')); } catch (error) { got.push(what + ': ' + error.name); } };
  tries('parent', () => parent.document.title); tries('memory', () => localStorage.length); tries('top', () => { top.location = 'https://elsewhere.example/top'; });
  const picture = new Promise((resolve, reject) => { const image = new Image(); image.onload = resolve; image.onerror = reject; image.src = 'https://elsewhere.example/picture'; });
  const say = (what, does) => does.then(() => 'came', () => 'refused').then((said) => { got.push(what + ': ' + said); });
  /* Whatever a frame can read of where it stands, and who might have told it something. */
  const told = []; addEventListener('message', ({ data }) => { told.push(data); });
  parent.postMessage('tell me', '*');
  const seen = () => ({ address: location.href, from: document.referrer, name, opener, cookie: reads(() => document.cookie), kept: reads(() => sessionStorage.length), bases: reads(() => Boolean(indexedDB.open('x'))), frame: reads(() => frameElement?.id), told });
  say('picture', picture).then(() => say('words', fetch('https://elsewhere.example/words', { method: 'POST', mode: 'no-cors' }))).then(() => { document.getElementById('said').textContent = got.join(', '); document.title = JSON.stringify(seen()); });
</script>`;

/** Everything that this browser would still have after the page is gone. */
const keptIn = () => (async () => {
  const all: unknown[] = [{ ...localStorage }, { ...sessionStorage }, history.state, await caches.keys(), document.cookie];
  const ended = <T>(asked: IDBRequest<T>) => new Promise<T>((resolve, reject) => { asked.onsuccess = () => resolve(asked.result); asked.onerror = () => reject(asked.error); });
  for (const { name } of await indexedDB.databases()) {
    const base = await ended(indexedDB.open(name!));
    for (const place of base.objectStoreNames) { const store = base.transaction(place).objectStore(place); all.push(await ended(store.getAllKeys()), await ended(store.getAll())); }
    base.close();
  }
  return JSON.stringify(all);
})();

/** While a finger holds a list the page may go on to another question that nobody sees yet, and here neither of the two can be undone. */
for (const [way, answers] of [
  ['a mouse', async ({ page }: Awaited<ReturnType<typeof opened>>) => { await page.getByRole('button', { name: /^A / }).first().click(); }],
  ['the keyboard', async ({ page }: Awaited<ReturnType<typeof opened>>) => { for (const key of ['Escape', 'a', 'Enter']) await page.keyboard.press(key); }],
] as const) test(`chromium: nobody answers with ${way} a question that is not on the glass while a finger holds a list, and once it is lifted a press counts`, async (t) => {
  const page = await opened(t, 'chromium', { asks: ['money', 'contract'], hasTouch: true, height: 620 });
  await page.press(/^Answers/);
  await page.pass(1000);
  const title = () => page.page.locator('.ask h1').innerText();
  const all = async () => { for (let n = 0; n < 2; n += 1) { await page.house.own.clock.pass(20_000); await page.pass(12_000); } return ['returns', 'rates'].flatMap((project) => has(page.house.projects[project as 'returns'])); };
  const was = await title();
  const { x, y } = (await page.page.locator('.ask .scr').boundingBox())!;
  const finger = await fingerOn(page.page, x + 30, y + 80);
  await finger.goes(-20);
  assert.equal(await page.page.locator('#page[data-held]').count(), 1);
  for (const by of [-30, -20, -30]) {
    await answers(page);
    await page.settled();
    await page.page.clock.runFor(900);
    await finger.goes(by);
    assert.equal(await title(), was, 'the glass stands still under the finger');
  }
  await finger.lifts();
  await page.pass(1000);
  assert.deepEqual([await title(), await all()], [was, []], 'nothing was answered, and the page has not gone on');
  await answers(page);
  await page.pass(1000);
  /** A letter marks no answer that cannot be undone: it goes into the field, and Enter sends it as words. */
  assert.deepEqual([await all(), page.wrong], [[way === 'a mouse' ? [ROW.money, 1, null] : [ROW.money, null, 'a']], []]);
});

test('chromium: a press right after a scroll counts at once, though the list may still run on', async (t) => {
  const page = await opened(t, 'chromium', { asks: ['money', 'contract'], hasTouch: true, height: 620 });
  await page.press(/^Answers/);
  await page.pass(1000);
  const { x, y } = (await page.page.locator('.ask .scr').boundingBox())!;
  const finger = await fingerOn(page.page, x + 30, y + 80);
  await finger.goes(-30);
  await page.page.clock.runFor(1000);
  await finger.lifts();
  assert.equal(await page.page.locator('#page[data-held]').count(), 1);
  await page.page.getByRole('button', { name: /^A / }).first().click();
  await page.settled();
  assert.match(await page.text(), /Goes out in \d+\ss/);
  assert.deepEqual(page.wrong, []);
});

for (const kind of EACH) {
  test(`${kind}: an answer stands under the text when all of them fit there, and in a drawer when they do not`, async (t) => {
    const page = await opened(t, kind, { device: 'phone' });
    const stands: string[] = [];
    for (const height of [798, 700, 640, 560, 480]) {
      await page.page.setViewportSize({ width: 393, height });
      await page.open();
      await page.press(/questions wait/);
      const { bottom, answers, foot } = await page.page.evaluate(() => {
        const box = (one: Element) => one.getBoundingClientRect();
        const all = [...document.querySelectorAll('.scr .opt')].map((one) => box(one));
        return { answers: all.length, bottom: Math.max(...all.map((one) => one.bottom)), foot: box(document.querySelector('.q > .foot')!).top };
      });
      const drawer = await page.page.getByRole('button', { name: /^Answers/ }).count();
      assert.deepEqual([answers, drawer], answers ? [3, 0] : [0, 1], `at ${height}`);
      if (answers) assert.ok(bottom <= foot + 8, `at ${height} the last answer ends at ${bottom} and the foot begins at ${foot}`);
      stands.push(answers ? 'under' : 'drawer');
    }
    assert.deepEqual([stands[0], stands.at(-1), page.wrong], ['under', 'drawer', []]);
  });

  test(`${kind}: to agree is suggested only when the end of the text has been on the screen`, async (t) => {
    const page = await opened(t, kind, { device: 'phone' });
    await goes(page, 'Can this mail go to three carriers?');
    const sign = page.page.getByRole('button', { name: /^Agree and send/ });
    const isSuggested = async () => /\bgo\b/.test(await sign.getAttribute('class') ?? '');
    const endIsSeen = () => page.page.evaluate(() => [...document.querySelectorAll('[data-ends]')].at(-1)!.getBoundingClientRect().bottom <= document.querySelector('.q > .foot')!.getBoundingClientRect().top + 70);
    assert.deepEqual([await isSuggested(), await endIsSeen()], [false, false]);
    let touches = 0;
    for (; !await isSuggested() && touches < 9; touches += 1) await page.press(/^Read on/);
    assert.deepEqual([touches > 0, await endIsSeen(), await page.page.getByRole('button', { name: /^Read on/ }).count(), page.wrong], [true, true, 0, []]);
  });

  test(`${kind}: whatever is touched is at least 44 points high and wide`, async (t) => {
    const small = new Set<string>();
    for (const device of ['phone', 'computer'] as const) {
      const page = await opened(t, kind, { device });
      const looks = async (where: string) => { for (const one of await page.page.evaluate(() => [...document.querySelectorAll('button, a, textarea, input')].filter((one) => one.checkVisibility({ visibilityProperty: true })).flatMap((one) => { const { width, height } = one.getBoundingClientRect(); return width < 43.99 || height < 43.99 ? [`${(one as HTMLElement).dataset['act'] ?? one.localName} ${Math.round(width)}x${Math.round(height)}`] : []; }))) small.add(`${device}, ${where}: ${one}`); };
      await looks('home');
      if (device === 'phone') await page.press(/questions wait/);
      await looks('question');
      await page.press('Technical details');
      await page.press('Technical details');
      await page.press('Not now');
      await looks('when');
      await page.press(/^\d+ of \d+$/);
      await looks('list');
      await page.press(/^Can this mail go/);
      await looks('text');
      await page.press(/^\d+ of \d+$/);
      await page.press(/^How long can/);
      await page.press(/^A 30 days/);
      if (device === 'phone' && await page.page.getByRole('button', { name: 'Talk' }).count()) await page.press('Talk');
      await looks('answered');
      await page.press('More');
      await looks('more');
    }
    assert.deepEqual([...small], []);
  });

  test(`${kind}: a page that an agent made runs in a locked frame, and reaches neither this page nor anything outside`, async (t) => {
    const page = await opened(t, kind);
    const { returns } = page.house.projects;
    const bytes = new TextEncoder().encode(NOSY);
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    await returns!.computer.bring('made by an agent', 0, bytes);
    await returns!.changes(ROW.label, (shown) => { shown.files = shown.files.map((file) => file.type === 'text/html' ? { ...file, sha256, bytes: bytes.length } : file); });
    await page.pass(3000);
    await goes(page, 'Is the line to cut easy to find on this label?', 'computer');
    await page.press(/^Look/);
    const frame = page.page.frames().at(-1)!;
    await frame.waitForFunction(() => /words/.test(document.getElementById('said')?.textContent ?? ''));
    assert.match(await frame.evaluate(() => document.getElementById('said')!.textContent), /^parent: SecurityError, memory: SecurityError, top: \w+, picture: refused, words: refused$/);
    /** Nothing of the person: no answer, no name, nothing that they wrote. It knows the address by which it was asked for, and that one opens nothing any more. */
    const { address, bases, frame: around, ...seen } = JSON.parse(await frame.evaluate(() => document.title));
    assert.match(address, /^https:\/\/attic\.hanna\.example:8443\/clicked\/[a-z\d]{24}$/);
    assert.deepEqual(seen, { from: '', name: '', opener: null, cookie: 'SecurityError', kept: 'SecurityError', told: [] });
    assert.ok(/Error$/.test(bases) && /nothing|null|Error$/.test(around), `${bases}, ${around}`);
    assert.equal(await page.page.evaluate(async (one) => (await fetch(one)).status, address), 404);
    assert.equal(await page.page.locator('iframe').getAttribute('sandbox'), 'allow-scripts');
    assert.deepEqual([page.page.url(), page.network.asked.filter((one) => one.includes('elsewhere')), page.wrong], [`${PAGE}/`, [], []]);
  });

  test(`${kind}: a page of which a part did not come says so, and stands when it is tried again`, async (t) => {
    const page = await opened(t, kind);
    for (const gone of [['/state/page.js'], ['/start.js', '/first.js', '/page.css']]) {
      for (const one of gone) page.network.gone.add(one);
      await page.page.goto(`${PAGE}/`);
      const again = page.page.getByRole('link', { name: 'Try again' });
      await page.passUntil(again);
      assert.match(await page.text(), /The page did not load, because a part of it did not arrive\./);
      page.network.gone.clear();
      await again.click();
      await page.passUntil(page.page.locator('#page > .page'));
      assert.match(await page.text(), /questions? waits?|Coordinator/);
      assert.equal(await page.page.locator('#not-loaded').count(), 0);
    }
  });

  test(`${kind}: the browser refuses a planted script, a text that would become an element, and another policy`, async (t) => {
    const page = await opened(t, kind);
    const did = await page.page.evaluate(async () => {
      const said: Record<string, string> = {};
      const tries = (what: string, does: () => unknown) => { try { does(); said[what] = 'done'; } catch (error) { said[what] = (error as Error).name; } };
      const all = window as any;
      const script = (fills: (one: HTMLScriptElement) => void) => new Promise<void>((resolve) => { const one = document.createElement('script'); one.onerror = () => resolve(); one.onload = () => resolve(); try { fills(one); document.head.append(one); } catch { resolve(); } queueMicrotask(() => { if (!one.src) resolve(); }); });
      await script((one) => { one.append('window.planted = "a text"'); });
      await script((one) => { one.setAttribute('src', 'https://elsewhere.example/script.js'); });
      said['script'] = String(all.planted);
      /** What a tool runs in the page by itself may do this, and what a message sets off may not. */
      await new Promise<void>((resolve) => { addEventListener('message', () => { tries('eval', () => { (0, eval)('window.planted = "eval"'); }); resolve(); }, { once: true }); postMessage('now'); });
      await import('https://elsewhere.example/part.js' as string).then(() => { said['part'] = 'came'; }, () => { said['part'] = 'refused'; });
      tries('element', () => { document.createElement('p').innerHTML = '<b>bold</b>'; });
      tries('policy', () => all.trustedTypes.createPolicy('other', { createScript: (text: string) => text }));
      return { ...said, planted: String(all.planted) };
    });
    assert.deepEqual(did, { script: 'undefined', part: 'refused', eval: 'EvalError', element: 'TypeError', policy: 'TypeError', planted: 'undefined' });
    assert.deepEqual(page.network.asked.filter((one) => one.includes('elsewhere')), []);
  });

  test(`${kind}: on a computer a letter marks and Enter sends, writing goes into the field, and Enter never answers the next question`, async (t) => {
    const page = await opened(t, kind);
    const focused = () => page.page.evaluate(() => { const one = document.activeElement as HTMLTextAreaElement; return [one.localName, one.value ?? null, one.selectionStart ?? null]; });
    await page.pass(1000);
    await page.key('b');
    assert.match(await page.text(), /Enter sends it/);
    await page.key('Enter');
    assert.match(await page.text(), /B · 14 days/);
    assert.deepEqual(await focused(), ['body', null, null]);
    const next = await page.page.locator('.ask h1').innerText();
    await page.key('Enter', 'Enter');
    assert.equal(await page.page.locator('.ask h1').innerText(), next);
    await page.pass(1000);
    await page.key('O', 'n', 'Shift+Enter', 'x');
    assert.deepEqual(await focused(), ['textarea', 'On\nx', 4]);
    await page.key('Escape');
    await goes(page, 'Soll die Wocheneinkaufsliste', 'computer');
    await page.press(/^A Einmal/);
    const after = await page.page.locator('.ask h1').innerText();
    await page.pass(1000);
    await page.key('Enter', 'Enter');
    assert.equal(await page.page.locator('.ask h1').innerText(), after, 'a button that was touched is no longer the one of the next question');
    await page.house.own.clock.pass(20_000);
    assert.deepEqual([has(page.house.projects['returns']), page.wrong], [[[ROW.returns, 2, null]], []]);
  });

  test(`${kind}: words written without a network wait here, and go out once when it is back`, async (t) => {
    const page = await opened(t, kind);
    await page.context.setOffline(true);
    await page.settled();
    assert.match(await page.text(), /No network/i);
    assert.equal(await page.page.getByRole('button', { name: /^A 30 days/ }).isDisabled(), true);
    await page.pass(1000);
    await page.page.locator('.ask textarea').fill('Only on weekdays.');
    await page.key('Enter');
    assert.deepEqual([(await page.page.evaluate(keptIn)).includes('Only on weekdays.'), has(page.house.projects['returns'])], [true, []]);
    await page.context.setOffline(false);
    await page.pass(3000);
    await page.house.own.clock.pass(20_000);
    await page.pass(3000);
    assert.deepEqual([has(page.house.projects['returns']), page.wrong], [[[ROW.returns, null, 'Only on weekdays.']], []]);
  });

  test(`${kind}: the worker is in its place under the policy of the page, and a touch on its notification opens the question`, async (t) => {
    const page = await opened(t, kind, { calls: true, before: () => {
      /** A browser without a screen says that nobody may call, whatever it is told. */
      if ('Notification' in window) Object.defineProperty(Notification, 'permission', { get: () => 'default' });
    } });
    const placed = () => page.page.evaluate(async () => {
      if (!('PushManager' in window)) return null;
      const one = await navigator.serviceWorker.ready;
      return [one.active?.scriptURL, one.scope, one.updateViaCache];
    });
    const there = await placed();
    if (there === null) return t.skip('this browser has no notifications here');
    assert.deepEqual(there, [`${PAGE}/worker.js`, `${PAGE}/`, 'none']);
    /** Of WebKit nobody can reach the worker from outside, so there only its message is played. */
    const [worker] = page.context.serviceWorkers();
    if (worker) await worker.evaluate(async (item) => { const [one] = await (self as any).clients.matchAll({ type: 'window', includeUncontrolled: true }); one.postMessage({ item }); }, ROW.label);
    else await page.page.evaluate((item) => { navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { item } })); }, ROW.label);
    await page.page.waitForSelector(`[data-question="${ROW.label}"]`);
    await page.settled();
    assert.deepEqual(page.wrong, []);
  });

  test(`${kind}: a link to a question that was withdrawn opens it, in an open page and in a new one, with the reason above its text`, async (t) => {
    const page = await opened(t, kind, { device: 'phone' });
    await page.house.projects['returns']!.ends(ROW.returns);
    for (const [how, goes] of [['in the open page', () => page.page.evaluate((hash) => { location.hash = hash; }, `#question/${ROW.returns}`)], ['in a new one', async () => { await page.page.goto('about:blank'); await page.page.goto(`${PAGE}/#question/${ROW.returns}`); }]] as const) {
      await goes();
      await page.page.waitForSelector(`[data-question="${ROW.returns}"]`);
      await page.settled();
      const [told, title] = [await page.page.locator('.ask .scr .note').boundingBox(), await page.page.locator('.ask h1').boundingBox()];
      assert.match(await page.page.locator('.ask .scr .note').innerText(), /withdrew this question \(.+\): Nobody needs it any more\./, how);
      assert.ok(told!.y < title!.y, how);
      await page.press('Close');
    }
    assert.deepEqual(page.wrong, []);
  });

  test(`${kind}: a link to what was sent, to a talk and to a number that is not there is read from the address, in an open page and in a new one`, async (t) => {
    const page = await opened(t, kind, { device: 'phone' });
    for (const [link, says] of [['#sent', 'Nothing yet.'], ['#question/9999', 'This question is not here.'], ['#agent/environment-nowhere/thread-nothing', 'Looking for this agent…']] as const) {
      for (const goes of [() => page.page.evaluate((hash) => { location.hash = hash; }, link), async () => { await page.page.goto('about:blank'); await page.page.goto(`${PAGE}/${link}`); }]) {
        await goes();
        await page.page.getByText(says).waitFor();
        await page.settled();
      }
    }
    assert.deepEqual(page.wrong, []);
  });

  test(`${kind}: a list of answers stays where somebody reads it when a new one comes on top, and goes back there with an answer of their own`, async (t) => {
    const page = await opened(t, kind, { device: 'phone', noLead: true, asks: ['returns', 'merge', 'label', 'photos', 'money'] });
    const other = await page.house.browser(HANNA);
    const says = async (name: Name) => { await other.go(ROW[name]); await other.answer(`${name}: ${'It depends on what the warehouse says. '.repeat(12)}`); await other.press('Send'); await page.house.own.clock.pass(20_000); await page.pass(12_000); };
    for (const name of ['returns', 'merge', 'label'] as const) await says(name);
    const list = page.page.locator('.log');
    const at = () => list.evaluate((one) => { const entry = [...one.querySelectorAll('.me')].at(-1)!; return [one.scrollTop > 0, Math.round(entry.getBoundingClientRect().top), one.querySelectorAll('.me').length] as const; });
    assert.equal((await at())[0], false, 'it opens with the newest');
    await list.evaluate((one) => { one.scrollTop = 320; });
    const before = await at();
    await says('photos');
    assert.deepEqual([before[2], await at()], [3, [true, before[1], 4]]);
    await page.press(/questions? waits?/);
    await page.page.locator('.ask textarea').fill('Only for a whole order.');
    await page.page.locator('.ask .field .go').tap();
    await page.settled();
    assert.deepEqual([(await at())[0], (await at())[2], await list.getByRole('button', { name: 'Take back' }).isVisible(), page.wrong], [false, 5, true, []]);
  });

  test(`${kind}: the talk opens at its newest line and follows it, and stays where somebody reads further up when a new line comes`, async (t) => {
    const page = await opened(t, kind, { device: 'phone', asks: ['returns'] });
    const { coordinator, clock } = page.house.own;
    const comes = async (...lines: string[]) => { lines.forEach((one) => { coordinator.tells(one); }); await clock.pass(20_000); await page.pass(12_000); };
    const talk = page.page.locator('.log');
    const at = (words: string) => talk.evaluate((log, of) => { const line = [...log.querySelectorAll('.msg')].find((one) => one.textContent!.startsWith(of))!.getBoundingClientRect(); const box = log.getBoundingClientRect(); return { top: Math.round(line.top), inSight: line.bottom <= box.bottom + 1 && line.top >= box.top - 1 }; }, words);
    const line = (n: number) => `Line ${n}. ${'The warehouse counts the parcels again. '.repeat(n % 4 + 1)}`;
    await comes(line(1));
    const alone = await at('Line 1.');
    assert.ok(await talk.evaluate((log) => Math.abs(log.lastElementChild!.getBoundingClientRect().bottom - log.getBoundingClientRect().bottom) <= 1), 'a short talk stands low');
    await talk.evaluate((log) => { log.scrollBy(0, -300); });
    assert.deepEqual([alone.inSight, await at('Line 1.')], [true, alone], 'one line does not move');
    await comes(...Array.from({ length: 39 }, (_, n) => line(n + 2)));
    assert.deepEqual([(await at('Line 40.')).inSight, (await at('Line 20.')).inSight], [true, false], 'the newest is in sight');
    await talk.evaluate((log) => { log.scrollTop = log.scrollHeight - log.clientHeight - 900; });
    const read = await talk.evaluate((log) => { const { top, bottom } = log.getBoundingClientRect(); return [...log.querySelectorAll('.msg')].find((one) => one.getBoundingClientRect().top > top + 40 && one.getBoundingClientRect().bottom < bottom)!.textContent!.slice(0, 8); });
    const before = await at(read);
    await comes('Line 41. The van is back.');
    assert.deepEqual([await at(read), (await at('Line 41.')).inSight], [before, false], 'what is read does not move');
    await talk.evaluate((log) => { log.scrollTop = log.scrollHeight; });
    assert.ok((await at('Line 41.')).inSight);
    await comes('Line 42. It leaves at four.');
    assert.deepEqual([(await at('Line 42.')).inSight, page.wrong], [true, []], 'and whoever is at the end sees the next one');
    /** The words that somebody writes make the field higher, and take it from the talk. */
    const field = page.page.locator('.talk .foot textarea');
    await field.fill('One.\nTwo.\nThree.\nFour.');
    await page.settled();
    assert.ok((await at('Line 42.')).inSight, 'the end stays over the field');
    await field.fill('');
    await page.settled();
    await talk.evaluate((log) => { log.scrollTop = log.scrollHeight - log.clientHeight - 900; });
    await page.settled();
    const lowest = () => talk.evaluate((log) => Math.round(log.scrollHeight - log.clientHeight - log.scrollTop));
    const left = await lowest();
    await field.fill('One.\nTwo.\nThree.\nFour.');
    await page.settled();
    assert.ok(Math.abs(await lowest() - left) <= 1, `what stands over the field stays there: ${left}, ${await lowest()}`);
    await page.press('More');
    await page.press('Talk');
    assert.ok((await at('Line 42.')).inSight, 'who comes back stands at the end');
  });

  test(`${kind}: the field stands over the keyboard of a phone and goes back with it, and the next view waits until it has gone`, async (t) => {
    const page = await opened(t, kind, { device: 'phone', before: () => {
      const glass = Object.assign(new EventTarget(), { height: 798, offsetTop: 0, scale: 1 });
      Object.defineProperty(window, 'visualViewport', { get: () => glass });
      (window as any).keyboard = (high: number) => { glass.height = 798 - high; glass.dispatchEvent(new Event('resize')); };
    } });
    await page.press(/questions wait/);
    const field = page.page.locator('.ask textarea');
    const keyboard = async (high: number) => { await page.page.evaluate((one) => (window as any).keyboard(one), high); await page.pass(100); };
    const places = () => page.page.evaluate(() => { const box = (what: string) => Math.round(document.querySelector(what)!.getBoundingClientRect().bottom); return [box('.ask .foot'), Math.round(document.getElementById('page')!.getBoundingClientRect().height)]; });
    assert.deepEqual(await places(), [798, 798]);
    await field.tap();
    await keyboard(353);
    assert.deepEqual(await places(), [445, 445]);
    await field.fill('Only on weekdays.');
    await page.page.getByRole('button', { name: 'Talk' }).tap();
    assert.equal(await page.page.locator('[data-asks]').count(), 1, 'the keyboard is still there');
    /** A button of the view that is on its way out does nothing any more. */
    await page.page.getByRole('button', { name: /^\d+ of \d+$/ }).tap();
    await keyboard(0);
    assert.deepEqual([await page.page.locator('[data-asks]').count(), await page.page.locator('.talk .foot textarea').isVisible()], [0, true]);
    await page.press(/questions wait/);
    assert.deepEqual([await places(), await field.inputValue(), page.wrong], [[798, 798], 'Only on weekdays.', []]);
  });

  test(`${kind}: without a keyboard the page of a phone stays where it is while a finger pulls at it, on a screen that fits and on one that scrolls`, async (t) => {
    const page = await opened(t, kind, { device: 'phone', before: () => {
      const glass = Object.assign(new EventTarget(), { height: 798, offsetTop: 0, scale: 1 });
      Object.defineProperty(window, 'visualViewport', { get: () => glass });
      /** What an iPhone said, and each place of the page after it. */
      (window as any).pulls = () => [77, 135, 89, 4, 0, -52, -80, -13, 0].flatMap((offsetTop) => {
        Object.assign(glass, { offsetTop, height: 798 - Math.max(0, Math.min(117, offsetTop)) });
        for (const what of ['scroll', 'resize']) glass.dispatchEvent(new Event(what));
        const { top, bottom } = document.getElementById('page')!.getBoundingClientRect();
        return top === 0 && bottom === 798 ? [] : [`${offsetTop}: ${top} to ${bottom}`];
      });
    } });
    const stays = async (where: string) => { assert.deepEqual(await page.page.evaluate(() => (window as any).pulls()), [], where); };
    await stays('in the talk');
    await page.press('More');
    await stays('under More, where nothing scrolls');
    await page.press('Talk');
    await page.press(/questions wait/);
    await stays('in a question');
    assert.deepEqual(page.wrong, []);
  });
}

/** What the page sends by itself, as the desk gets it, and how it asked the browser to send it. */
for (const kind of EACH) for (const alone of [false, true]) test(`${kind}: the page${alone ? ' of a computer alone' : ''} opens at once, its answer and its consent arrive, and its own calls bear the address of the desk`, async (t) => {
  const page = await opened(t, kind, { alone, asks: ['returns', 'mail'], before: () => {
    const sends = window.fetch.bind(window);
    (window as any).modes = [];
    window.fetch = (what, how) => { if (how?.method === 'POST') (window as any).modes.push(how.mode ?? null); return sends(what, how); };
  } });
  const origins = new Set<string | undefined>();
  page.page.on('request', (one) => { if (one.method() === 'POST') void one.allHeaders().then((headers) => origins.add(headers['origin'])); });
  assert.match(await page.text(), /How long can a customer send things back\?/);
  await page.press(/^A 30 days/);
  await page.pass(12_000);
  assert.match(await page.text(), /Can this mail go to three carriers\?/);
  for (let touches = 0; await page.page.getByRole('button', { name: /^Read on/ }).count() && touches < 9; touches += 1) await page.press(/^Read on/);
  await page.press(/^Agree and send/);
  await page.pass(12_000);
  await page.house.own.clock.pass(61_000);
  assert.deepEqual([has(page.house.projects['returns']), page.house.projects['rates']!.answers.length, page.wrong], [[[ROW.returns, 1, null]], 1, []]);
  const modes = await page.page.evaluate(() => (window as any).modes as (string | null)[]);
  assert.ok(modes.length > 0 && modes.every((one) => one === null), `modes: ${modes.join(', ')}`);
  assert.deepEqual([...origins], [alone ? `http://localhost:${page.port}` : PAGE]);
});

const ELSEWHERE = 'https://elsewhere.example';
/** Another page in the same browser, with all that it takes to answer: it was told the question by somebody. */
for (const kind of EACH) test(`${kind}: another page, a form and a locked frame cannot answer, and no other page shows this one`, async (t) => {
  let looked: any = null;
  const page = await opened(t, kind, { asks: ['returns'] });
  page.page.on('response', (one) => { if (one.url() === `${PAGE}/look`) void one.json().then((said) => { looked = said.look ?? looked; }, () => {}); });
  await page.open();
  const { now: _, ...question } = looked.waits[0];
  const answer = (id: string) => ({ do: 'answer', id, about: null, instead: null, question, pick: 1, words: null, files: [] });
  const [byFetch, byForm, byFrame] = ['elsewhere-fetch', 'elsewhere-form', 'elsewhere-frame'].map((id) => JSON.stringify(answer(id)));
  const origins: (string | undefined)[] = [];
  page.context.on('request', (one) => { if (one.url() === `${PAGE}/hand-in`) void one.allHeaders().then((headers) => origins.push(headers['origin'])); });
  const other = await page.context.newPage();
  await other.route(`${ELSEWHERE}/**`, (one) => one.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Another page</title><body></body>' }));
  await other.goto(`${ELSEWHERE}/`);
  await other.evaluate(async ({ desk, fetched, framed }) => {
    await fetch(`${desk}/hand-in`, { method: 'POST', mode: 'no-cors', body: fetched }).catch(() => {});
    const frame = document.createElement('iframe');
    frame.sandbox.add('allow-scripts');
    const said = new Promise((resolve) => { addEventListener('message', resolve, { once: true }); });
    frame.srcdoc = `<script>fetch(${JSON.stringify(`${desk}/hand-in`)}, { method: 'POST', mode: 'no-cors', body: ${JSON.stringify(framed)} }).catch(() => {}).then(() => parent.postMessage('sent', '*'));</script>`;
    document.body.append(frame);
    await said;
  }, { desk: PAGE, fetched: byFetch!, framed: byFrame! });
  /** A form sends text as `name=value`, so the answer is cut in two around a field that nobody reads. */
  const [before, after] = [`${byForm!.slice(0, byForm!.indexOf('"question":{') + 12)}"x":"`, `",${byForm!.slice(byForm!.indexOf('"question":{') + 12)}`];
  await other.evaluate(({ desk, name, value }) => {
    const form = Object.assign(document.createElement('form'), { method: 'post', action: `${desk}/hand-in`, enctype: 'text/plain' });
    form.append(Object.assign(document.createElement('input'), { name, value }));
    document.body.append(form);
    form.submit();
  }, { desk: PAGE, name: before!, value: after! });
  await other.waitForURL(`${PAGE}/hand-in`);
  const framing = await page.context.newPage();
  await framing.route(`${ELSEWHERE}/**`, (one) => one.fulfill({ contentType: 'text/html', body: `<!doctype html><iframe src="${PAGE}/"></iframe>` }));
  await framing.goto(`${ELSEWHERE}/`, { waitUntil: 'load' });
  assert.equal(await framing.frames().at(-1)!.locator('#page').count().catch(() => 0), 0, 'no other page shows this one');
  await page.house.own.clock.pass(61_000);
  assert.deepEqual(has(page.house.projects['returns']), []);
  assert.ok(origins.includes(ELSEWHERE) && origins.includes('null') && !origins.includes(PAGE), origins.join(', '));
});

test('a request that is larger than anything a page sends is cut off, and the next one is answered', async (t) => {
  const at = await openForBrowser({ installed, make: () => house([]), failed: (error) => { throw error; } });
  t.after(at.close);
  const asks = async (door: string, bytes?: number) => (await fetch(`http://127.0.0.1:${at.port}/${door}`, bytes ? { method: 'POST', headers: { origin: PAGE }, body: new Uint8Array(bytes) } : {})).status;
  /** A computer that the desk does not know is cut off early, and the page has room for its files. */
  for (const [largest, door, says] of [[8_000, 'computer', 404], [9_000_000, 'look', 200]] as const) {
    await assert.rejects(asks(door, largest + 1));
    assert.deepEqual([await asks(door, largest), await asks('health')], [says, 200], `${largest} bytes`);
  }
});

/** What the doors say to somebody who calls the desk by this name, at this address of the computer. */
const knocks = (port: number, host: string, at = '127.0.0.1') => new Promise<number | undefined>((resolve, reject) => {
  request({ host: at, port, path: '/health', agent: false, setHost: false, headers: { host } }, (came) => { came.resume().once('end', () => { resolve(came.statusCode); }); }).once('error', reject).end();
});
const lonely = (port = 0) => openForBrowser({ installed, isAlone: true, port, make: (its) => house([], [], { page: `http://localhost:${its}`, site: 'localhost' }), failed: (error) => { throw error; } });

test('a desk of a computer alone answers at both addresses of that computer, and to its own name alone', async (t) => {
  const { port, close } = await lonely();
  t.after(close);
  assert.deepEqual([await knocks(port, `localhost:${port}`), await knocks(port, `localhost:${port}`, '::1')], [200, 200]);
  for (const host of ['localhost', `localhost:${port + 1}`, `127.0.0.1:${port}`, `[::1]:${port}`, `page.example.com:${port}`, `localhost.example.com:${port}`, `localhost:${port}.example.com`, '']) assert.equal(await knocks(port, host), 404, host);
  const other = await openForBrowser({ installed, make: () => house([]), failed: (error) => { throw error; } });
  t.after(other.close);
  assert.equal(await knocks(other.port, 'attic.hanna.example'), 200, 'behind a web server the name is that of the network');
  await assert.rejects(knocks(other.port, 'attic.hanna.example', '::1'), 'and nobody else needs the second address');
});

test('a desk of a computer alone does not open while another program has its port at either address, and holds nothing then', async (t) => {
  for (const [at, left] of [['::1', '127.0.0.1'], ['127.0.0.1', '::1']] as const) {
    const other = createServer();
    const port = await new Promise<number>((resolve, reject) => { other.once('error', reject).listen(0, at, () => { resolve((other.address() as AddressInfo).port); }); });
    t.after(() => { other.close(); });
    await assert.rejects(lonely(port), { code: 'EADDRINUSE' }, at);
    await assert.rejects(knocks(port, `localhost:${port}`, left), { code: 'ECONNREFUSED' }, `nobody listens at ${left}`);
  }
});

test('chromium: each icon is the one that is drawn from docs/icon.svg', async () => {
  const far = await Promise.all(ICONS.map(async ({ size, path }) => farthest(await readFile(path), await drawIcon(size))));
  assert.ok(far.every((one) => one <= 8), `the points differ by up to ${far.join(', ')} of 255; "node test/icons.mjs" draws them anew`);
});

/** Each kind of screen that scrolls: the talk, a question, its answers in the drawer, the list, the answers, More with the notifications, Messages and Computers. */
const SCROLLING = ['home-full', 'question-long', 'question-long-answers', 'list', 'home-answers', 'more', 'faults-list', 'computers-full'];
const ROOMS = ['more', 'faults-list', 'computers-full'];
/** The talk of this state as long as after some weeks. */
function longTalk({ drawn, title }: ReturnType<typeof reach>, older: readonly string[] = []) {
  type Part = { look?: string; key?: string; children?: (Part | string)[] };
  const all = structuredClone(drawn()) as Part;
  const lines = (one: Part | string): Part | null => typeof one === 'string' ? null : /(^| )in( |$)/.test(one.look ?? '') ? one : (one.children ?? []).map(lines).find((found) => found !== null) ?? null;
  const talk = lines(all)!;
  talk.children = [...older.map((line) => ({ tag: 'div', look: 'msg', key: line, children: [line] })), ...Array.from({ length: 9 }, () => talk.children!).flat()];
  return { drawn: () => all, title, event() {} };
}
const PLAIN = { corners: 0, insets: { top: 0, right: 0, bottom: 0, left: 0 } };
for (const kind of EACH) for (const [device, width, height] of [['phone', 393, 640], ['tablet', 820, 560], ['computer', 1440, 520]] as const) {
  test(`${kind}: on a ${device} nothing around the queue moves when a job comes or goes, and what somebody reads stays before them`, async (t) => {
    const at = await openGlass({ width, height, ...PLAIN }, { kind, isTouched: device !== 'computer' });
    t.after(at.close);
    const mac = job('Carrier rates', 'full build', 'no-free-mac', 0, { since: NOW, not_rented: 'needs-a-mac', starts_about: NOW.replace(/T\d\d/, 'T23') });
    const jobs = [mac, ...['one', 'two', 'three', 'four'].map((name, n) => job('Till reports', name, 'no-free-cores', n + 1, { since: NOW }))];
    const page = room((written) => { Object.assign(written, { waiting: [], waiting_hidden: 0 }); })({ who: 'hanna', device });
    const wait = async (...waiting: typeof jobs) => { page.machines!.written.waiting = waiting; page.watches(); await at.shows(page); };
    const places = () => at.page.evaluate(() => { const queue = document.querySelector('.queue')!.parentElement!; const top = (one: Element) => Math.round(one.getBoundingClientRect().top); return { above: top(queue.previousElementSibling!), itself: top(queue), below: top(queue.nextElementSibling!) }; });
    const row = (name: string) => at.page.evaluate((of) => Math.round([...document.querySelectorAll('.queue .row')].find((one) => one.textContent!.includes(of))!.getBoundingClientRect().top), name);
    await at.shows(page);
    const empty = await places();
    for (const waiting of [[mac], [], [jobs[1]!], []]) { await wait(...waiting); assert.deepEqual(await places(), empty, `${waiting.length} wait`); }
    /** Scrolls the room by so much that this stands a little under its upper edge. WebKit scrolls by whole points. */
    const reads = (y: number) => at.page.evaluate((by) => { const list = document.querySelector('.room')!; list.scrollTop += Math.round(by - list.getBoundingClientRect().top - 10); }, y);
    const stays = (now: number, was: number, why: string) => assert.ok(Math.abs(now - was) <= 1, `${why}: from ${was} to ${now}`);
    await reads(empty.below);
    const read = await places();
    assert.ok(read.below < empty.below - 100, 'it is scrolled');
    await wait(...jobs);
    stays((await places()).below, read.below, 'four come above what is read');
    await reads(await row('two'));
    const two = await row('two');
    await wait(...jobs.slice(1));
    stays(await row('two'), two, 'the first one begins, and the third is read');
    assert.deepEqual(at.wrong, []);
  });
}

for (const kind of EACH) for (const [device, width, height] of [['phone', 393, 380], ['tablet', 820, 520], ['computer', 1440, 420]] as const) {
  const way = kind === 'chromium' && device !== 'computer' ? 'finger' : 'wheel';
  test(`${kind}: on a ${device} every screen goes where the ${way} goes, also when the talk was scrolled before`, async (t) => {
    const at = await openGlass({ width, height, ...PLAIN }, { kind, isTouched: way === 'finger' });
    t.after(at.close);
    const tried: string[] = [];
    for (const [n, state] of SCROLLING.entries()) {
      const talk = longTalk(reach('home-full', device));
      await at.shows(talk);
      await at.page.evaluate(() => { document.querySelector('.log')!.scrollTop -= 150; document.querySelector('.log')!.parentElement!.dataset.was = 'the talk'; });
      if (state !== 'home-full') await at.shows(reach(state, device, STATES[state]!.who[0]!));
      if (ROOMS.includes(state)) assert.equal(await at.page.locator('[data-was]').count(), 0, `#${state} stands in an element of its own`);
      const came = await at.astray(way, n % 2 ? -50 : 50);
      assert.deepEqual(came.wrong, [], `#${state}`);
      if (came.tried) tried.push(state);
    }
    assert.deepEqual(at.wrong, []);
    assert.deepEqual(tried, SCROLLING, 'each of them scrolls here');
  });
}

for (const kind of EACH) test(`${kind}: a heading, a wide table and long code in a message stay inside it on a phone, and a plain line looks as one always did`, async (t) => {
  const at = await openGlass({ width: 393, height: 700, ...PLAIN }, { kind });
  t.after(at.close);
  const page = reach('home', 'phone');
  const cell = 'returns_portal_without_an_end';
  page.desk.tells(`# The **largest** heading\n\n| ${cell} | Price | Days |\n|---|---|---|\n| ${cell} | ${cell} | ${cell} |\n\n\`\`\`\n${cell.repeat(6)}\n\`\`\``);
  page.desk.tells('One line.\nAnd another.\n\n### Hanna Wilk · 10:41');
  page.desk.tells('One plain line.');
  page.give();
  await at.shows(page);
  const seen = await at.page.evaluate(() => {
    const [marked, broken, plain] = [...document.querySelectorAll('.msg')].slice(-3) as [HTMLElement, HTMLElement, HTMLElement];
    const { right } = marked.getBoundingClientRect();
    const size = (one: Element) => parseFloat(getComputedStyle(one).fontSize);
    const log = document.querySelector('.log')!;
    return {
      out: [...marked.querySelectorAll('*')].filter((one) => one.getBoundingClientRect().right > right + 1).map(({ localName }) => localName), wide: [document.documentElement.scrollWidth, log.scrollWidth - log.clientWidth],
      thin: marked.querySelector('.grid')!.hasAttribute('data-thin'), heading: size(marked.querySelector('h2')!), broken: broken.querySelector('p')!.getBoundingClientRect().height, isGray: getComputedStyle(broken.querySelector('h4')!).color !== getComputedStyle(broken).color, plain: [size(plain.firstElementChild!), plain.getBoundingClientRect().height, getComputedStyle(plain).backgroundColor],
    };
  });
  page.desk.tells('| Day | Price |\n|---|---|\n| Monday | 4.20 |');
  page.give();
  await at.shows(page);
  const small = at.page.locator('.msg .grid').last();
  const isThin = () => small.evaluate((one) => one.hasAttribute('data-thin'));
  const again = () => at.page.evaluate(() => (window as any).again());
  await small.evaluate((one) => { one.style.fontSize = '90px'; });
  await again();
  const once = await isThin();
  await at.page.evaluate(async () => { const late = new FontFace('Late', 'url(/fonts/inter.woff2)'); document.fonts.add(late); await late.load(); });
  await again();
  assert.deepEqual([once, await isThin()], [false, true], 'measured once, and again when letters have come');
  await at.shows(reach('question', 'phone'));
  const title = await at.page.locator('.ask h1').evaluate((one) => parseFloat(getComputedStyle(one).fontSize));
  assert.deepEqual([seen.out, seen.wide, seen.thin, seen.plain, seen.broken, seen.isGray, at.wrong], [[], [393, 0], true, [16, 24, 'rgba(0, 0, 0, 0)'], 48, false, []]);
  assert.ok(seen.heading < title, `${seen.heading} and ${title}`);
});

for (const kind of EACH) test(`${kind}: the newest line of the talk goes with the field at each moment while the keyboard comes and goes`, async (t) => {
  const at = await openGlass({ width: 393, height: 640, ...PLAIN }, { kind });
  t.after(at.close);
  await at.page.emulateMedia({ reducedMotion: 'no-preference' });
  await at.shows(longTalk(reach('home-full', 'phone')));
  const between = () => at.page.evaluate(() => Math.round(document.querySelector('.talk .foot')!.getBoundingClientRect().top - document.querySelector('.log .in')!.lastElementChild!.getBoundingClientRect().bottom));
  /** The movement, held at some of its moments, and then at its end. */
  const keyboard = (high: number) => at.page.evaluate(async (by) => {
    const [glass, foot, talk] = [window.visualViewport!, document.querySelector('.talk .foot')!, document.querySelector('.log .in')!];
    Object.defineProperty(glass, 'height', { configurable: true, get: () => 640 - by });
    glass.dispatchEvent(new Event('resize'));
    const all = document.getAnimations().filter((one) => one.effect!.getComputedTiming().iterations === 1);
    const seen: number[][] = [];
    for (const part of [0, 0.3, 0.7, 0.99]) {
      for (const one of all) { one.pause(); one.currentTime = Number(one.effect!.getComputedTiming().duration) * part; }
      await new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); });
      seen.push([foot.getBoundingClientRect().top, talk.lastElementChild!.getBoundingClientRect().bottom]);
    }
    for (const one of all) one.finish();
    await new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); });
    return { moved: all.length, gaps: seen.map(([top, bottom]) => Math.round(top! - bottom!)), way: Math.round(Math.abs(seen[0]![0]! - seen[2]![0]!)) };
  }, high);
  const gap = await between();
  await at.page.locator('.talk .foot textarea').focus();
  for (const high of [300, 0]) {
    const came = await keyboard(high);
    assert.ok(came.moved > 0 && came.way > 50, `it moves: ${JSON.stringify(came)}`);
    assert.deepEqual([came.gaps.filter((one) => Math.abs(one - gap) > 1), Math.abs(await between() - gap) <= 1], [[], true], `${high}: ${gap}, ${came.gaps}`);
  }
  assert.deepEqual(at.wrong, []);
});

test('chromium: while a finger scrolls the talk, and while it runs on, nobody puts it anywhere, and what came meanwhile stands there afterwards', async (t) => {
  const at = await openGlass({ width: 393, height: 640, ...PLAIN });
  t.after(at.close);
  const talk = reach('home-full', 'phone');
  await at.shows(longTalk(talk));
  const log = at.page.locator('.log');
  await log.evaluate((one) => {
    const { get, set } = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop')!;
    (window as any).put = 0;
    Object.defineProperty(one, 'scrollTop', { get() { return get!.call(one); }, set(to) { (window as any).put += 1; set!.call(one, to); } });
  });
  const put = () => at.page.evaluate(() => (window as any).put as number);
  const comes = async (...older: string[]) => { await at.shows(longTalk(talk, older)); return [await put(), await at.page.getByText(older[0]!).count()]; };
  const finger = await at.finger(200, 300);
  for (const by of [20, 60, 100]) await finger.goes(by);
  assert.deepEqual(await comes('The van is late.'), [0, 0], 'under the finger');
  for (const by of [140, 200]) await finger.goes(by);
  await finger.lifts();
  assert.deepEqual(await comes('The van is back.', 'The van is late.'), [0, 0], 'while it runs on');
  /** The line that stands in the middle of the talk, and where. */
  const reads = (words?: string) => log.evaluate((one, of) => { const all = [...one.querySelectorAll('.in > *')]; const n = of ?? all.findIndex((line) => line.getBoundingClientRect().top > 300); return [n, Math.round(all[n]!.getBoundingClientRect().top)] as const; }, words === undefined ? null : Number(words));
  const [n, was] = await at.page.evaluate(() => new Promise<readonly [number, number]>((done) => {
    const last = () => { const all = [...document.querySelectorAll('.log .in > *')]; const which = all.findIndex((line) => line.getBoundingClientRect().top > 300); return [which, Math.round(all[which]!.getBoundingClientRect().top)] as const; };
    let seen = last();
    const looks = () => { if (document.querySelector('[data-held]') === null) return done(seen); seen = last(); requestAnimationFrame(looks); };
    looks();
  }));
  await finger.rests();
  assert.equal(await at.page.getByText('The van is back.').count(), 1);
  const [, now] = await reads(String(n + 2));
  assert.ok(Math.abs(now - was) <= 1, `what is read stays: ${was}, ${now}`);
  assert.deepEqual(at.wrong, []);
});

for (const kind of EACH) test(`${kind}: a press that began on one question answers no other that is drawn under it`, async (t) => {
  const at = await openGlass({ width: 1180, height: 700, ...PLAIN }, { kind });
  t.after(at.close);
  const [first, other] = [longTalk(reach('question', 'tablet')), longTalk(reach('question-parts', 'tablet'))];
  /** What the finger threw still runs on when the button is pressed, and `then` waits to be drawn. */
  const presses = async (then: typeof first) => {
    await at.shows(first);
    return at.page.evaluate((drawn) => {
      const [here, log] = [window as any, document.querySelector('.log')!];
      const button = document.querySelector('[data-act=pick]')!;
      const says = (name: string, target: Element, more = {}) => target.dispatchEvent(Object.assign(new MouseEvent(name, { bubbles: true, detail: 1 }), more));
      says('touchstart', log, { touches: [1] }); says('scroll', log); says('touchend', log, { touches: [] });
      here.glass.show(drawn, 'Front Desk');
      const isHeld = document.querySelector('[data-held]') !== null;
      here.told = [];
      says('pointerdown', button); says('click', button);
      return [isHeld, here.told.filter(({ what }: { what: string }) => what === 'press').length];
    }, then.drawn());
  };
  assert.deepEqual([await presses(first), await presses(other), at.wrong], [[true, 1], [true, 0], []]);
});

/** Whatever scrolls is held by a finger, and then the glass gets something else to show. */
const heldUnder = `(drawn, title) => {
  const scroll = [...document.querySelectorAll('#page *')].find((one) => one.scrollHeight > one.clientHeight + 40 && ['auto', 'scroll'].includes(getComputedStyle(one).overflowY));
  scroll.dispatchEvent(Object.assign(new Event('touchstart', { bubbles: true }), { touches: [1] }));
  glass.show(drawn, title);
  return scroll;
}`;
const lifted = `new Promise((done) => {
  document.getElementById('page').dispatchEvent(Object.assign(new Event('touchend'), { touches: [] }));
  const looks = () => document.querySelector('[data-held]') ? requestAnimationFrame(looks) : requestAnimationFrame(() => requestAnimationFrame(done));
  looks();
})`;
for (const kind of EACH) {
  test(`${kind}: what waited for the keyboard never takes the place of something newer that waits for a finger`, async (t) => {
    const at = await openGlass({ width: 393, height: 640, ...PLAIN }, { kind });
    t.after(at.close);
    await at.shows(reach('consent-long', 'phone'));
    const [older, newer] = [reach('home', 'phone').drawn(), reach('answers', 'phone').drawn()];
    const titles = await at.page.evaluate(`(async ([older, newer]) => {
      const keyboard = (high) => { Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => 640 - high }); visualViewport.dispatchEvent(new Event('resize')); };
      const seen = [];
      document.querySelector('.ask textarea').focus();
      keyboard(300);
      document.title = 'the question';
      glass.show(older, 'the older one');
      seen.push(document.title);
      (${heldUnder})(newer, 'the newer one');
      seen.push(document.title, document.activeElement.localName);
      keyboard(0);
      for (let n = 0; n < 20; n += 1) await new Promise(requestAnimationFrame);
      seen.push(document.title, document.querySelector('[data-held]') !== null);
      await ${lifted};
      return [...seen, document.title];
    })(${JSON.stringify([older, newer])})`);
    assert.deepEqual([titles, at.wrong], [['the question', 'the question', 'body', 'the question', true, 'the newer one'], []]);
  });

  test(`${kind}: the end of a text that somebody reached counts for that wording alone, also when another one waits to be drawn`, async (t) => {
    /** Goes to the end under a finger while `waits` is not drawn yet, and tells the page all that the glass told. */
    const reads = async (page: ReturnType<typeof reach>, waits: () => void) => {
      const at = await openGlass({ width: 393, height: 640, ...PLAIN }, { kind });
      t.after(at.close);
      await at.shows(page);
      waits();
      const told = await at.page.evaluate(`(async (drawn) => {
        told = [];
        const scroll = (${heldUnder})(drawn, 'Front Desk');
        scroll.scrollTop = scroll.scrollHeight;
        for (let n = 0; n < 5; n += 1) await new Promise(requestAnimationFrame);
        const all = told;
        document.getElementById('page').dispatchEvent(Object.assign(new Event('touchcancel'), { touches: [] }));
        await ${lifted};
        return all;
      })(${JSON.stringify(page.drawn())})`) as { what: string }[];
      for (const one of told.filter(({ what }) => what === 'end')) page.event(one);
      assert.deepEqual(at.wrong, []);
      return [told.some(({ what }) => what === 'end'), page.state.read[ROW.terms] === page.state.open.item.print];
    };
    const [same, changed] = [reach('consent-long', 'phone'), reach('consent-long', 'phone')];
    const came = [await reads(same, () => { same.after(1000); }), await reads(changed, () => {
      changed.desk.changes(ROW.terms, ({ agree }) => { agree!.text = `${agree!.text}\n\nAnd one more thing.`; });
      changed.give();
      changed.press('Show the new one');
    })];
    assert.deepEqual(came, [[true, true], [true, false]]);
  });
}

for (const kind of EACH) test(`${kind}: what a key or a screen reader presses while a drawing waits counts once it is drawn, if the same still stands there`, async (t) => {
  const at = await openGlass({ width: 1180, height: 700, ...PLAIN }, { kind });
  t.after(at.close);
  const [first, other] = [longTalk(reach('question', 'tablet')), longTalk(reach('question-parts', 'tablet'))];
  /** A finger holds the talk, `then` waits, and somebody presses the button without a finger, or Enter in the field. */
  const presses = async (how: 'button' | 'field', then: typeof first) => {
    await at.shows(first);
    return await at.page.evaluate(`(async ([how, drawn]) => {
      const [button, field] = [document.querySelector('.ask [data-act=pick]'), document.querySelector('.ask textarea')];
      field.focus();
      (${heldUnder})(drawn, 'Front Desk');
      told = [];
      if (how === 'button') button.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
      else field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      const now = () => told.filter(({ what }) => ['press', 'key', 'drawn'].includes(what)).map(({ what, act = '', key = '' }) => [what, act, key].join(' ').trim());
      const before = now();
      /** The clock of a browser may count in whole milliseconds, and after two frames some have passed on it. */
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      await ${lifted};
      return [before, now(), told.filter(({ what, waited }) => what === 'drawn' && waited > 0).length];
    })(${JSON.stringify([how, then.drawn()])})`);
  };
  assert.deepEqual([await presses('button', first), await presses('button', other)], [[[], ['press pick', 'drawn'], 1], [[], ['drawn'], 1]]);
  assert.deepEqual([await presses('field', first), await presses('field', other), at.wrong], [[[], ['key  Enter', 'drawn'], 1], [[], ['drawn'], 1], []]);
});

for (const kind of EACH) test(`${kind}: the end of a text is told as long as its button stands, for the page may have heard it too early, and then no more`, async (t) => {
  const at = await openGlass({ width: 393, height: 640, ...PLAIN }, { kind });
  t.after(at.close);
  const page = reach('consent-long', 'phone');
  const ends = async () => (await at.shows(page)).filter(({ what }) => what === 'end');
  /** Once the end was seen, a small line may still say how much lies below. */
  const isGold = () => page.buttons().some(({ look }) => look === 'readon');
  assert.deepEqual(await ends(), []);
  await at.page.evaluate(() => { for (const one of document.querySelectorAll('[data-scrolls=question]')) one.scrollTop = one.scrollHeight; });
  await ends();
  const [again] = await ends();
  assert.deepEqual([isGold(), again?.['print']], [true, page.state.open.item.print]);
  page.event(again!);
  assert.deepEqual([isGold(), await ends(), await ends(), at.wrong], [false, [], [], []]);
});

/** An iPhone, held upright and turned, and an iPad: their bars at the top, at the bottom and beside the camera, and their corners. */
const GLASSES = {
  'an iPhone, upright': { device: 'phone', width: 393, height: 852, corners: 55, insets: { top: 59, right: 0, bottom: 34, left: 0 } },
  'an iPhone, turned': { device: 'phone', width: 852, height: 393, corners: 55, insets: { top: 0, right: 59, bottom: 21, left: 59 } },
  'an iPad': { device: 'tablet', width: 820, height: 1180, corners: 18, insets: { top: 24, right: 0, bottom: 20, left: 0 } },
} as const;
for (const [name, { device, ...glass }] of Object.entries(GLASSES)) {
  test(`chromium: in every state the last thing of whatever scrolls stands clear of the bars and the corners of ${name}`, async (t) => {
    const states = Object.entries(STATES).filter(([, { computerOnly }]) => !computerOnly).flatMap(([state, { who }]) => who.map((one) => ({ state, who: one })));
    const found: string[] = [];
    await Promise.all(Array.from({ length: 4 }, async () => {
      const at = await openGlass(glass);
      t.after(at.close);
      for (let one = states.pop(); one; one = states.pop()) for (const lost of await at.lost(reach(one.state, device, one.who))) found.push(`#${one.state} (${one.who}) ${lost}`);
      assert.deepEqual(at.wrong, []);
    }));
    assert.equal(found.join('\n'), '');
  });
}

/** In a window: where the words and lines of the bar begin and end, and where what stands below it does. */
const edges = () => {
  const bar = [...document.querySelectorAll('#page section.talk > .head')].at(-1)!;
  const stands = [...bar.parentElement!.querySelectorAll(':scope > .scr > *, :scope > .room > *, :scope > .foot > *')].map((one) => one.getBoundingClientRect()).filter(({ width }) => width > 0);
  const tab = bar.querySelector('.tabs button, .head.two > button');
  const back = bar.matches('.two') ? null : bar.querySelector(':scope > .back path');
  const last = document.createRange();
  last.selectNodeContents(bar.lastElementChild!);
  const end = bar.matches('.two') ? bar.lastElementChild! : last;
  return { bar: [(back ?? tab)!.getBoundingClientRect().left, back ? null : end.getBoundingClientRect().right], stands: [Math.min(...stands.map(({ left }) => left)), Math.max(...stands.map(({ right }) => right))] };
};

test('chromium: in a window of 1440 points the bar begins and ends where what stands below it does, with a question beside it and without one', async (t) => {
  const at = await openGlass({ width: 1440, height: 858, ...PLAIN }, { isTouched: false });
  t.after(at.close);
  const [sent, talk] = [reach('sent', 'computer').desk.given.sent, reach('agent-talk', 'computer').desk.given.agent];
  const ways = { agents: null, sent: ['go', 'sent'], 'a sent text': ['letter', '144 sent'], more: ['go', 'more'], 'a talk': ['agent', JSON.stringify(['Attic', 'thread-returns'])] } as const;
  for (const state of ['agents', 'agents-empty']) for (const [view, way] of Object.entries(ways)) {
    const page = reach(state, 'computer');
    Object.assign(page.desk.given, { sent, agent: talk });
    page.give();
    if (view === 'a sent text') page.event({ what: 'press', act: 'go', value: 'sent' });
    if (way) page.event({ what: 'press', act: way[0], value: way[1] });
    await at.lost(page);
    const { bar: [left, right], stands: [from, to] } = await at.page.evaluate(edges);
    const where = `${view}, ${state}: bar ${left}..${right}, below ${from}..${to}`;
    /** The line of a way back begins inside its sign. */
    assert.ok(Math.abs(left! - from!) <= (view === 'a sent text' || view === 'more' ? 3 : 1), where);
    if (right !== null) assert.ok(Math.abs(right! - to!) <= 1, where);
    /** A talk opens beside the agents, so the window has two parts then. */
    if (state === 'agents-empty' && view !== 'a talk') assert.deepEqual([from, to], [340, 1100], where);
  }
  assert.deepEqual(at.wrong, []);
});

test('chromium: on a tablet the button of an opened alarm stands in the column of its text', async (t) => {
  const at = await openGlass({ width: 820, height: 1154, ...PLAIN }, { isTouched: true });
  t.after(at.close);
  await at.lost(reach('fault', 'tablet'));
  const [text, button] = await at.page.evaluate(() => ['.ctx', '.btn.wide'].map((what) => { const { left, right } = [...document.querySelectorAll(`#page .talk > .room > ${what}`)].at(-1)!.getBoundingClientRect(); return [left, right]; }));
  assert.deepEqual(button, text);
  assert.deepEqual(at.wrong, []);
});

test('chromium: a window of 1180 points is that of a tablet, and one of 1181 that of a computer', async (t) => {
  const at = await openGlass({ width: 1181, height: 700, ...PLAIN }, { isTouched: false });
  t.after(at.close);
  await at.shows(longTalk(reach('question', 'computer')));
  for (const [width, wide] of [[1180, false], [1181, true]] as const) {
    await at.page.setViewportSize({ width, height: 700 });
    await at.page.waitForFunction((is) => (window as any).told.findLast(({ what }: { what: string }) => what === 'places')?.wide === is, wide);
  }
});
