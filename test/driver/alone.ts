import { readFile } from 'node:fs/promises';
import { createContext, Script } from 'node:vm';

/** Runs a file of the page that takes nothing from the others, as a browser runs a plain script, with these things around it and no others. Gives back what then stands around it. */
async function run<Around extends object>(file: string, around: Around, plain = (text: string) => text) {
  const at = new URL(`../../src/page/${file}`, import.meta.url);
  const world = createContext(around);
  new Script(plain(await readFile(at, 'utf8')), { filename: at.pathname }).runInContext(world);
  return world as Around & Record<string, unknown>;
}
/** A module as a plain script. What it takes from others is missing in it, so whoever calls a part that needs them hears of it. */
const alone = (text: string) => text.replace(/^import .*$/gm, '').replace(/^export /gm, '');
type Heard = Record<string, (event: object) => unknown>;
/** Whatever is under way comes to its next stop. Nothing here waits for the time or the network, so all of it is a matter of steps. */
async function settled() { for (let step = 0; step < 300; step += 1) await null; }

/** An open page of which a part may not arrive. `gone` holds the addresses that do not come, `silent` those that never answer; `onAsk` hears of each that is asked for. */
export async function openedPage({ files = ['/', '/look/page.css', '/start.js'], state = null as null | { tries?: Record<string, number>; talk?: string }, version = '1' } = {}) {
  const heard: Heard = {};
  const link = { ariaBusy: null as string | null };
  const sentence = { dataset: {} as { now?: string } };
  const world = { now: 0, version, files, gone: new Set<string>(), silent: new Set<string>(), asked: [] as string[], onAsk: (_: string) => {}, loadedAnew: 0, stands: false, hidden: false, link, sentence, history: { state } };
  let waiting: { at: number; what: () => void }[] = [];
  const listen = (name: string, what: (event: object) => unknown) => { heard[name] = what; };
  const text = (address: string) => (address === '/list.json' ? JSON.stringify({ form: 1, version: world.version, files: world.files }) : 'here it is');
  await run('first.js', {
    document: { getElementById: () => (world.stands ? null : sentence), get hidden() { return world.hidden; }, addEventListener: listen },
    history: { get state() { return world.history.state; }, replaceState(next: object) { world.history.state = JSON.parse(JSON.stringify(next)); } },
    location: { reload() { world.loadedAnew += 1; } },
    addEventListener: listen,
    AbortSignal: { timeout: (ms: number) => ms },
    setTimeout: (what: () => void, ms: number) => { waiting.push({ at: world.now + ms, what }); },
    fetch(address: string, { signal }: { signal: number }) {
      world.asked.push(address);
      world.onAsk(address);
      if (world.silent.has(address)) return new Promise((_, reject) => { waiting.push({ at: world.now + signal, what: () => reject(new Error('it took too long')) }); });
      return world.gone.has(address) ? Promise.reject(new Error('no network')) : Promise.resolve({ ok: true, text: async () => text(address) });
    },
  });
  return Object.assign(world, {
    async happens(name: string, event: object = {}) { heard[name]?.(event); await settled(); },
    /** Somebody touches "Try again". Says whether the browser would have gone to the address of the link. */
    async touched() {
      let leaves = true;
      heard['click']?.({ target: { closest: () => link }, preventDefault() { leaves = false; } });
      await settled();
      return leaves;
    },
    async pass(ms: number) {
      const end = world.now + ms;
      for (;;) {
        const next = waiting.filter(({ at }) => at <= end).toSorted((a, b) => a.at - b.at)[0];
        if (!next) break;
        waiting = waiting.filter((one) => one !== next);
        world.now = next.at;
        next.what();
        await settled();
      }
      world.now = end;
    },
  });
}
export type OpenedPage = Awaited<ReturnType<typeof openedPage>>;

type Box = { scrollHeight: number; clientHeight: number; parentElement: object };
/** A finger on a page that has a list, which scrolls, and a head, which does not. The time stands until the test lets it pass. */
export async function fingerHere() {
  const heard: Heard = {};
  const world = { now: 0, rested: 0, held: false };
  let waiting: { at: number; what: () => void }[] = [];
  const listens = { addEventListener: (name: string, what: (event: object) => unknown) => { heard[name] = what; } };
  const root = { ...listens, toggleAttribute(_: string, is: boolean) { world.held = is; } };
  const box = (scrollHeight: number, parentElement: object): Box => ({ scrollHeight, clientHeight: 400, parentElement });
  const list = box(900, root);
  const { followFinger } = await run('device/finger.js', {
    document: listens,
    getComputedStyle: () => ({ overflowY: 'auto' }),
    setTimeout(what: () => void, ms: number) { const one = { at: world.now + ms, what }; waiting.push(one); return one; },
    clearTimeout(gone: object | null) { waiting = waiting.filter((one) => one !== gone); },
  }, alone);
  const { isBusy, stops } = (followFinger as (root: object, rests: () => void) => { isBusy(): boolean; stops(): void })(root, () => { world.rested += 1; });
  return Object.assign(world, {
    list, head: box(400, root), line: box(20, list), isBusy, stops,
    /** `fingers`: how many are on the glass after it. */
    happens(name: string, target: object = list, fingers = name === 'touchstart' ? 1 : 0) { heard[name]!({ target, touches: { length: fingers } }); },
    pass(ms: number) {
      world.now += ms;
      const due = waiting.filter(({ at }) => at <= world.now);
      waiting = waiting.filter((one) => !due.includes(one));
      for (const { what } of due) what();
    },
  });
}

type Icon = { waits: number; stands: string[] };
/** The open page in a browser with this `navigator` sets the number on its icon. */
export async function numbersIn(navigator: object, icon: Icon) {
  const { numbers } = await run('device/notices.js', { navigator }, alone);
  await (numbers as (icon: Icon) => Promise<void>)(icon);
}

type Notice = { title: string; body: string; tag: string; data: { item: string | null }; close(): void };
/** The worker of a device. `open` says whether the page is open on it. */
export async function runningWorker({ open = false, counts = true } = {}) {
  const heard: Heard = {};
  const device = { shown: [] as Notice[], number: null as number | null, took: false, opened: [] as string[], told: [] as string[], front: 0 };
  const page = { async focus() { device.front += 1; }, postMessage(said: object) { device.told.push(JSON.stringify(said)); } };
  const numbers = counts ? { async setAppBadge(waits: number) { device.number = waits; }, async clearAppBadge() { device.number = 0; } } : {};
  const registration = {
    async getNotifications() { return [...device.shown]; },
    async showNotification(title: string, { body, tag, data }: Omit<Notice, 'title' | 'close'>) {
      const notice: Notice = { title, body, tag, data, close() { device.shown = device.shown.filter((one) => one !== notice); } };
      device.shown = [...device.shown.filter((one) => one.tag !== tag), notice];
    },
  };
  await run('worker.js', {
    addEventListener: (name: string, what: (event: object) => unknown) => { heard[name] = what; },
    skipWaiting() { device.took = true; },
    navigator: numbers,
    clients: { async claim() {}, async matchAll() { return open ? [page] : []; }, async openWindow(address: string) { device.opened.push(address); } },
    registration,
  });
  /** A browser keeps the worker awake only for what it was given to wait for. */
  async function happens(name: string, event: object) {
    let until: unknown = null;
    heard[name]?.({ ...event, waitUntil(what: unknown) { until = what; } });
    await until;
  }
  return Object.assign(device, {
    /** What the page finds of it in the same browser. */
    navigator: { ...numbers, serviceWorker: { async getRegistration() { return registration; } } },
    installed: () => happens('install', {}),
    called: (text: string | null) => happens('push', { data: text === null ? null : { json: () => JSON.parse(text) } }),
    touched: (notice: Notice | undefined) => happens('notificationclick', { notification: notice }),
  });
}
