import { ask } from '../../../careful/asks.ts';
import { DOCUMENT } from '../../domain/headers.ts';
import type { ServedPage } from '../../ports/served-page.ts';
import { own } from '../../../shared/both/own.js';

/** What the browser of a phone says with every request. The whole of it, and what follows, was recorded from WebKit in the guise of an iPhone: test/saved/print/phone/. */
const PHONE = {
  'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1',
  'Accept-Language': 'en-GB',
  'Accept-Encoding': 'gzip, deflate, br',
};
const wants = (what: string, mode: string, accept = '*/*', site = 'same-origin') => ({ Accept: accept, 'Sec-Fetch-Dest': what, 'Sec-Fetch-Mode': mode, 'Sec-Fetch-Site': site });
const IMAGE = wants('image', 'no-cors', 'image/webp,image/avif,image/jxl,video/*;q=0.8,image/png,image/svg+xml,image/*;q=0.8,*/*;q=0.5');

/** The page asks for these in its own way, whatever their ending. */
const ALONE: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  [DOCUMENT]: wants('document', 'navigate', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'none'),
  '/first.js': wants('script', 'no-cors'),
  '/worker.js': { ...wants('serviceworker', 'same-origin'), 'Service-Worker': 'script', 'Cache-Control': 'max-age=0' },
};
const BY_ENDING: Readonly<Record<string, (origin: string) => Readonly<Record<string, string>>>> = {
  js: (origin) => ({ ...wants('script', 'cors'), Origin: origin }),
  webmanifest: (origin) => ({ ...wants('manifest', 'cors'), Origin: origin }),
  css: () => wants('style', 'no-cors', 'text/css,*/*;q=0.1'),
  woff2: () => wants('font', 'no-cors'),
  svg: () => IMAGE,
  png: () => IMAGE,
};
/** Anything else the page fetches as data. */
const headersFor = (page: string, address: string) => ({ ...PHONE, ...(own(ALONE, address) ?? own(BY_ENDING, address.split('.').at(-1) ?? '')?.(page) ?? wants('empty', 'cors')) });

/** `largest`: so many bytes of an answer are read. */
export const askPage = (largest: number): ServedPage => ({
  async ask(page, address, limitMs) {
    try {
      const answer = await ask(`${page}${address}`, headersFor(page, address), { limitMs, largest });
      /** So the network's own program says that the service behind it is down. */
      return answer.status === 502 && answer.bytes.length === 0 ? 'could not ask' : answer;
    } catch { return 'could not ask'; }
  },
});
