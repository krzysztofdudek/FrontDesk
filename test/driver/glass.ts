import type { Page } from 'playwright';
import { browserHere, fingerOn, pageHere, type Kind } from './browser.ts';

/** The glass of a phone: how large it is, what of it lies under its own bars, and how far its corners are rounded. */
export type Glass = { width: number; height: number; insets: { top: number; right: number; bottom: number; left: number }; corners: number };
/** What the page draws, and what it says of itself. */
type Shows = { drawn: () => unknown; title: () => string; event: (one: Record<string, unknown>) => void };

const HOST = 'http://page.example';
const TYPES: Readonly<Record<string, string>> = { js: 'text/javascript', css: 'text/css', html: 'text/html', woff2: 'font/woff2' };
const PLACES = [['src/shared/both/', '/shared/both/'], ['src/words/sentences/', '/words/sentences/'], ['src/page/', '/']] as const;
/** The file of the page itself, with only its glass behind it. */
const ALONE = `<script type="module">
  import { openScreen, standsWhole } from '/device/screen.js'; import * as keyboard from '/state/keyboard.js';
  if (!standsWhole()) throw new Error('the style did not come to its end');
  window.told = []; window.glass = openScreen((event) => { window.told.push(event); return true; }, () => {}, keyboard); window.stands = true;
</script></body>`;
/** What the glass measures. The rest is what a person does. */
const MEASURED = ['measured', 'below', 'end'];
/** A page that goes on measuring itself longer than this never comes to rest. */
const ROUNDS = 8;

async function servedFrom(files: Awaited<ReturnType<typeof pageHere>>['files']) {
  const at = new Map(files.flatMap(({ path, bytes }) => { const [from, to] = PLACES.find(([start]) => path.startsWith(start)) ?? ['', '/']; return [[to + path.slice(from.length), bytes] as const]; }));
  const index = Buffer.from(at.get('/index.html')!).toString().replace(/<script[^>]*><\/script>/g, '').replace('</body>', ALONE);
  return (path: string) => path === '/' ? { contentType: 'text/html', body: index } : at.has(path) ? { contentType: TYPES[path.split('.').at(-1)!] ?? 'application/octet-stream', body: Buffer.from(at.get(path)!) } : { status: 404 };
}

/** Whatever can be read or touched where this glass has a corner or a bar, once everything that scrolls stands at its end. */
function lostAtTheEdge({ width, height, insets, corners }: Glass): string[] {
  const { document, getComputedStyle, NodeFilter } = globalThis as any;
  const root = document.getElementById('page');
  for (const one of root.querySelectorAll('*')) if (one.scrollHeight > one.clientHeight && ['auto', 'scroll'].includes(getComputedStyle(one).overflowY)) one.scrollTop = one.scrollHeight;
  type Box = { left: number; top: number; right: number; bottom: number };
  /** Only what the parts around it do not cut off. */
  const cut = (box: Box, around: any): Box => {
    for (let one = around; one && one !== document.body; one = one.parentElement) if (getComputedStyle(one).overflowY !== 'visible') { const by = one.getBoundingClientRect(); box = { left: Math.max(box.left, by.left), top: Math.max(box.top, by.top), right: Math.min(box.right, by.right), bottom: Math.min(box.bottom, by.bottom) }; }
    return box;
  };
  const isSeen = ({ left, top, right, bottom }: Box, of: any) => {
    if (right - left < 1 || bottom - top < 1 || !of.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const [x, y] = [Math.min(width - 1, (left + right) / 2), Math.min(height - 1, (top + bottom) / 2)];
    return document.elementsFromPoint(x, y)[0] === undefined || document.elementsFromPoint(x, y).slice(0, 1).some((hit: any) => hit.contains(of) || of.contains(hit));
  };
  const inCorner = ({ left, top, right, bottom }: Box) => {
    const [x, y] = [Math.max(0, corners - left, right - (width - corners)), Math.max(0, corners - top, bottom - (height - corners))];
    return Math.hypot(x, y) > corners && x > 0 && y > 0;
  };
  const found: string[] = [];
  const judge = (box: Box, of: any, what: string) => {
    if (!isSeen(box, of)) return;
    const under = [box.top < insets.top - 1 && 'top', box.bottom > height - insets.bottom + 1 && 'bottom', box.left < insets.left - 1 && 'left', box.right > width - insets.right + 1 && 'right'].filter(Boolean);
    if (under.length || inCorner(box)) found.push(`${under.join(' and ') || 'corner'}: ${what} (${[box.left, box.top, box.right, box.bottom].map(Math.round).join(' ')})`);
  };
  const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let one = texts.nextNode(); one; one = texts.nextNode()) {
    const range = document.createRange();
    range.selectNodeContents(one);
    for (const box of range.getClientRects()) judge(cut(box, one.parentElement), one.parentElement, `“${one.data.trim().slice(0, 40)}”`);
  }
  for (const one of root.querySelectorAll('button, a, input, textarea, iframe, img')) judge(cut(one.getBoundingClientRect(), one.parentElement), one, `${one.localName} ${one.className}`);
  return [...new Set(found)];
}

export type Way = 'finger' | 'wheel';
/** Every part of the page that scrolls and is in sight, with where its middle is. */
const scrolling = () => [...document.querySelectorAll('#page *')].flatMap((one, n) => {
  const { overflowY, flexDirection } = getComputedStyle(one);
  if (one.scrollHeight <= one.clientHeight + 40 || !['auto', 'scroll'].includes(overflowY)) return [];
  const { left, top, width, height } = one.getBoundingClientRect();
  const [x, y] = [left + width / 2, top + height / 2];
  const isInSight = height > 60 && document.elementFromPoint(x, y) !== null && one.contains(document.elementFromPoint(x, y));
  return isInSight ? [{ n, x, y, what: one.className, isReversed: flexDirection.endsWith('reverse') }] : [];
});
/** Puts it to the middle of its way, and gives where its first line is once nothing moves any more. */
const standsAt = ([n, isFirst]: readonly [number, boolean]) => new Promise<number>((done) => {
  const one = document.querySelectorAll('#page *')[n]!;
  if (isFirst) one.scrollTop = (one.scrollHeight - one.clientHeight) / 2;
  let [last, same] = [NaN, isFirst ? 4 : 0];
  const looks = () => {
    same = one.scrollTop === last ? same + 1 : 0;
    last = one.scrollTop;
    if (same < 5) { requestAnimationFrame(looks); return; }
    done([...one.children].map((child) => child.getBoundingClientRect()).find(({ height }) => height > 0)!.top);
  };
  looks();
});

/** An empty glass of this form. Only Chromium can be told what lies under a bar. It shows one state after the other. */
export async function openGlass(glass: Glass, { kind = 'chromium', isTouched = true }: { kind?: Kind; isTouched?: boolean } = {}) {
  const context = await (await browserHere(kind)).newContext({ viewport: { width: glass.width, height: glass.height }, screen: { width: glass.width, height: glass.height }, hasTouch: isTouched, isMobile: isTouched, reducedMotion: 'reduce' });
  const page: Page = await context.newPage();
  const wrong: string[] = [];
  page.on('pageerror', (error) => { wrong.push(error.message); });
  const answer = await servedFrom((await pageHere()).files);
  await page.route('**/*', (route) => route.fulfill(answer(decodeURIComponent(new URL(route.request().url()).pathname))));
  const { top, right, bottom, left } = glass.insets;
  if (kind === 'chromium') await (await context.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top, topMax: top, right, rightMax: right, bottom, bottomMax: bottom, left, leftMax: left } });
  await page.goto(`${HOST}/`);
  await page.waitForFunction('window.stands === true');
  await page.evaluate(() => Promise.all([...(globalThis as any).document.fonts].map((one: any) => one.load())));
  /** Two pictures later the glass has measured what it shows. */
  const shown = (drawn: unknown, title: string) => page.evaluate(async ([one, name]) => {
    const here = globalThis as any;
    here.told = [];
    /** The page draws each second, and what has not changed is the same thing then. */
    here.again = () => here.glass.show(one, name);
    here.again();
    for (const moves of here.document.getAnimations()) if (moves.effect.getComputedTiming().iterations === 1) moves.finish(); else moves.cancel();
    await new Promise((done) => { here.requestAnimationFrame(() => here.requestAnimationFrame(done)); });
    return here.told as Record<string, unknown>[];
  }, [drawn, title] as const);
  async function finger(x: number, y: number) {
    return {
      ...await fingerOn(page, x, y),
      /** Until nothing that it threw runs on any more. */
      rests: () => page.waitForFunction(() => document.querySelector('[data-held]') === null),
    };
  }
  return {
    wrong, page, finger,
    /** Draws it as it is now. */
    shows: (one: Shows) => shown(one.drawn(), one.title()),
    /** Shows it until it rests, and gives what lies where nobody sees or reaches it. */
    async lost(one: Shows): Promise<string[]> {
      for (let round = 0; ; round += 1) {
        const news = (await shown(one.drawn(), one.title())).filter(({ what }) => MEASURED.includes(`${what}`));
        if (!news.length || round === ROUNDS) break;
        for (const event of news) one.event(event);
      }
      return page.evaluate(lostAtTheEdge, glass);
    },
    /** Goes over everything that scrolls here, and gives what did not go where the finger or the wheel went. */
    async astray(way: Way, by: number): Promise<{ tried: number; wrong: string[] }> {
      const all = await page.evaluate(scrolling);
      const wrong = all.filter(({ isReversed }) => isReversed).map(({ what }) => `${what} counts from its end`);
      for (const { n, x, y, what } of all) {
        const was = await page.evaluate(standsAt, [n, true] as const);
        const touch = way === 'finger' ? await finger(x, y) : null;
        if (touch) for (const part of [0.4, 0.7, 1]) await touch.goes(-by * part); else { await page.mouse.move(x, y); await page.mouse.wheel(0, by); }
        /** The wheel is heard a moment later. */
        await page.waitForFunction(([at, before]) => [...document.querySelectorAll('#page *')[at!]!.children].map((child) => child.getBoundingClientRect()).find(({ height }) => height > 0)!.top !== before, [n, was] as const, { timeout: 2000 }).catch(() => {});
        const now = await page.evaluate(standsAt, [n, false] as const);
        /** Lifted only now that all rests, so nothing swings on into the next one. */
        await touch?.lifts();
        await touch?.rests();
        if (Math.sign(now - was) !== -Math.sign(by)) wrong.push(`${what}: ${way} ${by > 0 ? 'up' : 'down'}, and it went from ${Math.round(was)} to ${Math.round(now)}`);
      }
      return { tried: all.length, wrong };
    },
    close: () => context.close(),
  };
}
