import { own } from '../../shared/both/own.js';
import { ALONE } from '../../shared/domain/spelled.ts';

/** The address of the document. */
export const DOCUMENT = '/';

/** Node, the network's own program and web servers add these, and none of them can change a page. Any other header counts. */
export const PASSED_OVER: ReadonlySet<string> = new Set(['date', 'content-length', 'connection', 'keep-alive', 'transfer-encoding', 'server']);
/** By its name in small letters. */
export const isCounted = (name: string) => !PASSED_OVER.has(name);

const KINDS: Readonly<Record<string, string>> = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json',
  webmanifest: 'application/manifest+json', txt: 'text/plain; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2',
};
const kindOf = (address: string) => own(KINDS, address === DOCUMENT ? 'html' : address.split('.').at(-1) ?? '') ?? 'application/octet-stream';

/** It allows the network as a whole, which a computer alone has not, and names no area in it, because everybody can read it. */
const policyIn = (network: string) => [
  "frame-ancestors 'none'", "default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'", "img-src 'self' blob:", "manifest-src 'self'", "worker-src 'self'", "frame-src 'self'",
  network === ALONE ? "connect-src 'self'" : `connect-src 'self' https://*.${network}:*`, "base-uri 'none'", "form-action 'none'", "require-trusted-types-for 'script'", "trusted-types worker",
].join('; ');

export type Header = readonly [name: string, value: string];

/** All that the desk says beside the bytes of a file. */
export const headersOf = (address: string, network: string): readonly Header[] => [
  ['content-type', kindOf(address)],
  ['x-content-type-options', 'nosniff'],
  ['referrer-policy', 'no-referrer'],
  ['cross-origin-opener-policy', 'same-origin'],
  ['cache-control', 'no-cache'],
  ...(address === DOCUMENT ? [['content-security-policy', policyIn(network)], ['permissions-policy', 'camera=(), geolocation=(), microphone=(), payment=(), usb=()']] as const : []),
];
