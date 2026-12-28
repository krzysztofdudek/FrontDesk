/**
 * Loads the page anew when a part of it did not arrive, and says so when that does not help. A page whose document came and one
 * of its files did not stays white for ever otherwise, and an app on the Home Screen has no button to load it again. It is a
 * plain script in the head, before all others, and takes nothing from them.
 *
 * What it says stands in the document, in `#not-loaded`, with a link to `/`. `page.css` hides it for ten seconds, unless it has
 * `data-now`. `start.js` takes it away as soon as the page stands, before it asks the desk for anything, and only when the style came
 * to its end. As long as it is there, the page does not stand. A page that stands is never touched.
 */
{
  const LIST = '/list.json';
  const WAITS = [400, 2000, 5000, 10_000, 20_000, 30_000];
  const [SLOW, LIMIT, TRIES, SEEN] = [8000, 10_000, 3, 400];

  const sentence = () => document.getElementById('not-loaded');
  /** How often each version was loaded anew and did not stand. It lies in the history, for a private window may have no other memory. */
  const tries = history.state?.tries ?? {};
  const triesOf = (version) => Object.hasOwn(tries, version) ? tries[version] : 0;
  let failed = Object.values(tries).reduce((sum, one) => sum + one, 0);
  let [begun, lost, missing, asking, wake] = [false, false, null, null, () => {}];

  const pause = (ms) => new Promise((resolve) => { wake = resolve; setTimeout(resolve, ms); });
  async function get(address) {
    try {
      const answer = await fetch(address, { cache: 'no-store', signal: AbortSignal.timeout(LIMIT) });
      const text = await answer.text();
      return answer.ok ? text : null;
    } catch { return null; }
  }
  async function listed() {
    try { const { version, files } = JSON.parse(await get(LIST)); return Array.isArray(files) ? { version, files } : null; } catch { return null; }
  }
  /**
   * The version that can be had whole now, or null. By now it may be another one, with other files. The document is among them:
   * without it the browser would show a page of its own, from which an app on the Home Screen has no way back.
   */
  async function whole() {
    const list = await listed();
    if (list && !lost && triesOf(list.version) >= TRIES) return null;
    /** What was missing the last time is asked for alone, before all the rest. */
    if (list?.files.includes(missing) && await get(missing) === null) return null;
    const came = await Promise.all((list?.files ?? []).map(get));
    missing = list?.files[came.indexOf(null)] ?? null;
    lost ||= !list || missing !== null;
    return list && missing === null ? list.version : null;
  }
  const ask = () => { asking ??= whole().finally(() => { asking = null; }); return asking; };
  function anew(version) {
    history.replaceState({ ...history.state, tries: { ...tries, [version]: triesOf(version) + 1 } }, '');
    location.reload();
  }
  async function bringUp() {
    if (begun) return;
    begun = true;
    while (sentence()) {
      if (failed >= TRIES) sentence().dataset.now = 'yes';
      await pause(WAITS[Math.min(failed, WAITS.length - 1)]);
      if (document.hidden) continue;
      const version = await ask();
      if (!sentence()) return;
      if (version !== null) return anew(version);
      failed += 1;
    }
  }

  addEventListener('load', () => {
    if (sentence()) return bringUp();
    const { tries: _, ...rest } = history.state ?? {};
    if (history.state?.tries) history.replaceState(rest, '');
  });
  /** A file that neither comes nor fails holds back "load" too. */
  setTimeout(() => { if (sentence()) bringUp(); }, SLOW);
  addEventListener('online', () => wake());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  document.addEventListener('click', async (event) => {
    const link = event.target.closest?.('#not-loaded a');
    if (!link) return;
    event.preventDefault();
    if (link.ariaBusy === 'true') return;
    link.ariaBusy = 'true';
    const [version] = await Promise.all([ask(), new Promise((resolve) => { setTimeout(resolve, SEEN); })]);
    if (version !== null) return anew(version);
    link.ariaBusy = 'false';
  });
}
