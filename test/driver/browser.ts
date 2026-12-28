import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { chromium, webkit, type Browser, type BrowserContextOptions, type Locator, type Page } from 'playwright';
import { networkOf } from './network.ts';

const root = join(import.meta.dirname, '../..');
/** The page as it lies in the repository, with everything that a browser gets of it. */
export async function pageHere() {
  const found = await Promise.all(['src/page', 'src/shared/both', 'src/words/sentences'].map((folder) => readdir(join(root, folder), { recursive: true, withFileTypes: true })));
  const paths = found.flat().filter((one) => one.isFile()).map((one) => join(one.parentPath, one.name));
  const { version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  return { version, files: await Promise.all(paths.map(async (path) => ({ path: relative(root, path), bytes: new Uint8Array(await readFile(path)) }))) };
}

export const KINDS = { chromium, webkit };
export type Kind = keyof typeof KINDS;
/** Each browser is started once for all tests. A test gets a new and empty one inside it. */
const started = new Map<Kind, Promise<Browser>>();
const launched = (kind: Kind) => { const one = started.get(kind) ?? KINDS[kind].launch({ args: kind === 'chromium' ? ['--ignore-certificate-errors'] : [] }); started.set(kind, one); return one; };
export const chromiumHere = () => launched('chromium');
export const browserHere = launched;
/** An empty tab for a moment. */
export async function inChromium<Came>(does: (page: Page) => Promise<Came>): Promise<Came> { const page = await (await launched('chromium')).newPage(); try { return await does(page); } finally { await page.close(); } }
export async function closeAll() { for (const one of await Promise.allSettled(started.values())) if (one.status === 'fulfilled') await one.value.close(); }

const DEVICES = {
  phone: { viewport: { width: 393, height: 798 }, hasTouch: true, isMobile: true },
  computer: { viewport: { width: 1440, height: 858 } },
} satisfies Record<string, BrowserContextOptions>;
/** The window that asks for a finger: it gets the sum of what is signed, and answers as the device would. */
export type Finger = (kind: 'get' | 'create', challenge: number[], around: { site: string; keys: string[] }) => Promise<Record<string, unknown> | null>;

/** Lies before the page and holds what a device would do. The page itself runs as it is served. */
function inTheBrowser() {
  const letters = (bytes: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  const bytes = (text: string) => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (one) => one.charCodeAt(0)).buffer;
  const asks = (kind: string) => async ({ publicKey: asked }: any) => {
    const came = await (globalThis as any).finger(kind, [...new Uint8Array(asked.challenge)], { site: asked.rpId ?? asked.rp.id, keys: (asked.allowCredentials ?? asked.excludeCredentials).map(({ id }: any) => letters(id.buffer ?? id)) });
    if (came === null) throw new DOMException('The person said no.', 'NotAllowedError');
    const { id, public: whole, transports, ...rest } = came;
    const response = Object.fromEntries(Object.entries(rest).map(([name, value]) => [name, bytes(value as string)]));
    return { id, authenticatorAttachment: 'platform', response: { ...response, getPublicKey: () => bytes(whole), getAuthenticatorData: () => response['authenticatorData'], getTransports: () => transports } };
  };
  Object.defineProperty(navigator, 'credentials', { value: { get: asks('get'), create: asks('create') } });
  globalThis.PublicKeyCredential = class { static isUserVerifyingPlatformAuthenticatorAvailable = async () => true; } as never;
}

type Opens = {
  device?: keyof typeof DEVICES; height?: number; ports: Readonly<Record<string, number>>; address: string; zone: string;
  /** Without one its clock begins at the hour of the programs beside it. */
  at?: string;
  /** Without one the browser has the window that it brings. */
  finger?: Finger;
  /** Runs in the page before its first file. */
  before?: () => void;
  /** The page may have a worker. */
  calls?: boolean;
  /** A computer whose glass can be touched too. */
  hasTouch?: boolean;
};

/** A finger on the glass of Chromium. It lies at one place and goes up and down from there. */
export async function fingerOn(page: Page, x: number, y: number) {
  const cdp = await page.context().newCDPSession(page);
  const says = (type: 'touchStart' | 'touchMove' | 'touchEnd', by = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + by }] });
  await says('touchStart');
  return { goes: (by: number) => says('touchMove', by), lifts: () => says('touchEnd') };
}

/** A new browser with this page in it. Its clock stands still until the test lets time pass. */
export async function openPage(kind: Kind, { device = 'computer', height, ports, address, at = new Date().toISOString(), zone, finger, before, calls = false, hasTouch = device === 'phone' }: Opens) {
  /** A browser goes to its own computer by itself, and there is no other page then. */
  const isAlone = address.startsWith('http:');
  /** First of all: where no browser is installed nothing else may stand open, or the run never ends. */
  const browser = await launched(kind);
  const network = await networkOf(ports);
  const size = DEVICES[device];
  const context = await browser.newContext({ ...size, hasTouch, viewport: { ...size.viewport, height: height ?? size.viewport.height }, ...isAlone ? {} : { proxy: { server: network.server } }, ignoreHTTPSErrors: true, reducedMotion: 'reduce', timezoneId: zone, locale: 'en-GB', serviceWorkers: calls ? 'allow' : 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(HANGS_MS);
  /** What went wrong in the page, in its own words. */
  const wrong: string[] = [];
  page.on('pageerror', (error) => { wrong.push(error.message); });
  if (finger) { await page.exposeFunction('finger', finger); await page.addInitScript(inTheBrowser); }
  if (before) await page.addInitScript(before);
  /** The clock runs until it is stopped, and it cannot be stopped at an hour that has passed on it. */
  await page.clock.install({ time: Date.parse(at) - AHEAD_MS });
  await page.clock.pauseAt(at);

  const drawn = () => page.evaluate(() => document.body.innerHTML);
  /** A few pictures go by, and then the page says that everything it began has ended. Until nothing changes any more. */
  async function settled() {
    for (let before = null as string | null, now = await drawn(); before !== now; now = await drawn()) {
      before = now;
      await page.clock.runFor(PICTURES_MS);
      await page.waitForSelector('#page:not([data-busy])', { state: 'attached' });
    }
  }
  return {
    page, context, network, wrong, settled,
    async open() { await page.goto(address); await settled(); },
    async pass(ms: number) { await page.clock.runFor(ms); await settled(); },
    /** Time passes until this is seen. The files that are asked for in between take what they take. */
    async passUntil(what: Locator) { for (let n = 0; n < STEPS_MOST && !await what.isVisible(); n += 1) { await page.clock.runFor(STEP_MS); await page.waitForLoadState('networkidle'); } },
    async press(name: string | RegExp) { await page.clock.runFor(TOUCH_MS); await touched(page, name, device); await settled(); },
    async key(...keys: string[]) { for (const key of keys) await page.keyboard.press(key); await settled(); },
    text: () => page.evaluate(() => document.body.innerText),
    async close() { await context.close(); await network.close(); },
  };
}
export type Opened = Awaited<ReturnType<typeof openPage>>;
/** What does not come within this never comes. The runner would say so too, but not of what. */
const HANGS_MS = 5000;
/** Longer than any computer takes between two calls to a browser. */
const AHEAD_MS = 3_600_000;
const PICTURES_MS = 50;
/** A person needs longer than this between two touches. */
const TOUCH_MS = 800;
const [STEP_MS, STEPS_MOST] = [500, 60];
function touched(page: Page, name: string | RegExp, device: keyof typeof DEVICES) {
  const button = page.getByRole('button', { name }).first();
  return device === 'phone' ? button.tap() : button.click();
}
