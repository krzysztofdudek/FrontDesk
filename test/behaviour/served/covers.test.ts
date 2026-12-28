import assert from 'node:assert/strict';
import test from 'node:test';
import { readList } from '../../../src/served/forms/list.ts';
import { changedIn, installationOf } from '../../../sim/things/installation.ts';
import { DOCUMENT, headersOf, PASSED_OVER } from '../../../src/served/domain/headers.ts';
import { LIST, pageOf, printOf, type Installation, type Served } from '../../../src/served/domain/page.ts';

const bytesOf = (text: string) => new TextEncoder().encode(text);
const installation = installationOf('1.0.0');
const served = (from: Installation = installation) => pageOf(from);
const RIGHT_PAGE = served();
const RIGHT = printOf(RIGHT_PAGE);
/** What the print is when something else stands at one address. */
function changedBy(address: string, change: (one: Served) => Partial<Served>) {
  const page = new Map(RIGHT_PAGE);
  const one = page.get(address);
  assert.ok(one, `${address} is served`);
  return printOf(page.set(address, { ...one, ...change(one) }));
}
function differs(address: string, change: (one: Served) => Partial<Served>, what: string) {
  const other = changedBy(address, change);
  assert.notEqual(other, RIGHT, `${what} at ${address}`);
  assert.match(other, /^1:[0-9a-f]{64}$/);
}

test('every file of the folders is served, and one more in a folder cannot be left out', () => {
  assert.equal(served().size, installation.files.length + 1);
  for (const path of ['src/page/late.js', 'src/page/look/.hidden', 'src/page/deep/er/no-ending', 'src/page/look/a b?.css', 'src/shared/both/late.js', 'src/words/sentences/late.js', 'src/page/other.html']) {
    const more = changedIn(installation, path, 'x');
    assert.equal(served(more).size, served().size + 1, path);
    assert.notEqual(printOf(served(more)), RIGHT, path);
  }
});

test('two files at one address are a fault, and an address is written as a browser asks for it', () => {
  const [first] = installation.files;
  assert.ok(first);
  assert.throws(() => served({ ...installation, files: [...installation.files, first] }), /two files stand at/);
  const odd = served(changedIn(installation, 'src/page/look/a b#c?.css', 'x'));
  assert.ok(odd.has('/look/a%20b%23c%3F.css'));
});

test('a folder that gives its files in another order gives the same page', () => {
  assert.equal(printOf(served({ ...installation, files: installation.files.toReversed() })), RIGHT);
});

test('every kind of file has its type, and one that nobody knows is only bytes', () => {
  const at = (path: string) => { const address = path === 'index.html' ? DOCUMENT : `/${path}`; return new Map(served(changedIn(installation, `src/page/${path}`, 'x')).get(address)?.headers).get('content-type'); };
  assert.deepEqual(Object.fromEntries(['index.html', 'a.html', 'a.js', 'a.css', 'a.json', 'a.webmanifest', 'a.txt', 'a.svg', 'a.png', 'a.woff2', 'a.odd', 'no-ending', '.hidden'].map((path) => [path, at(path)])), {
    'index.html': 'text/html; charset=utf-8', 'a.html': 'text/html; charset=utf-8', 'a.js': 'text/javascript; charset=utf-8', 'a.css': 'text/css; charset=utf-8', 'a.json': 'application/json', 'a.webmanifest': 'application/manifest+json',
    'a.txt': 'text/plain; charset=utf-8', 'a.svg': 'image/svg+xml', 'a.png': 'image/png', 'a.woff2': 'font/woff2', 'a.odd': 'application/octet-stream', 'no-ending': 'application/octet-stream', '.hidden': 'application/octet-stream',
  });
});

test('one changed byte in any file gives another print', () => {
  for (const [address, { bytes }] of served()) for (const at of [0, bytes.length >> 1, bytes.length - 1]) {
    differs(address, () => ({ bytes: bytes.map((byte, index) => index === at ? byte ^ 1 : byte) }), `byte ${at}`);
  }
});

test('every header that the desk sets counts, by its name and its value', () => {
  assert.deepEqual(headersOf(DOCUMENT).map(([name]) => name).sort(), ['cache-control', 'content-security-policy', 'content-type', 'cross-origin-opener-policy', 'permissions-policy', 'referrer-policy', 'x-content-type-options']);
  for (const [address, { headers }] of served()) headers.forEach(([name, value], at) => {
    differs(address, () => ({ headers: headers.map((one, index) => index === at ? [name, `${value}x`] : one) }), `another ${name}`);
    differs(address, () => ({ headers: headers.filter((_, index) => index !== at) }), `no ${name}`);
  });
});

test('a header on neither list is a difference, whatever its name', () => {
  for (const address of served().keys()) for (const name of ['x-invented', 'link', 'refresh', 'content-encoding', 'set-cookie', 'location', 'Service-Worker-Allowed', 'alt-svc', 'via']) {
    differs(address, ({ headers }) => ({ headers: [...headers, [name, 'x']] }), name);
  }
});

test('what the network and a web server add, the order and the writing of the names change nothing', () => {
  assert.deepEqual([...PASSED_OVER].sort(), ['connection', 'content-length', 'date', 'keep-alive', 'server', 'transfer-encoding']);
  for (const address of served().keys()) assert.deepEqual(changedBy(address, ({ headers }) => ({ headers: [...headers, ...[...PASSED_OVER].map((name) => [name, 'x'] as const)].toReversed().map(([name, value]) => [name.toUpperCase(), value] as const) })), RIGHT);
});

test('an answer that is no plain "here it is", or that was longer than anybody reads, is a difference', () => {
  for (const address of served().keys()) {
    differs(address, () => ({ status: 404 }), 'another status');
    differs(address, () => ({ whole: false }), 'only a part');
  }
});

test('the page asks its own desk and nobody else, and no other page may frame it', () => {
  const policy = new Map(served().get(DOCUMENT)?.headers).get('content-security-policy') ?? '';
  assert.match(policy, /^frame-ancestors 'none'; /);
  assert.match(policy, /; connect-src 'self'; /);
  assert.doesNotMatch(policy, /https:|localhost|\*/);
});

test('no script of the page can make a way around the rule that text never becomes code', () => {
  const policy = new Map(served().get(DOCUMENT)?.headers).get('content-security-policy') ?? '';
  assert.match(policy, /; require-trusted-types-for 'script'; trusted-types worker$/);
});

test('another version, and a list written in any other way, give another print', () => {
  assert.notEqual(printOf(served({ ...installation, version: '1.0.1' })), RIGHT);
  const text = new TextDecoder().decode(served().get(LIST)?.bytes);
  for (const other of [` ${text}`, `\ufeff${text}`, text.replace('{', '{"more":1,'), text.replace('/first.js', '/other.js'), 'no list', '[]', 'null']) differs(LIST, () => ({ bytes: bytesOf(other) }), other.slice(0, 20));
});

test('the print of a page stays the same in every later version of this program', () => {
  const small: Installation = { version: '1.0.0', files: [{ path: 'src/page/index.html', bytes: bytesOf('<!doctype html>') }, { path: 'src/page/start.js', bytes: bytesOf('start();') }] };
  assert.equal(printOf(served(small)), '1:6e591210f31d9494f6b8ed832f88ae791efce210617f8aaa61ecdd6f0435dfe4');
});

test('a list with anything wrong in it is no list', () => {
  const list = { form: 1, version: '1.0.0', files: ['/', '/start.js'] };
  assert.deepEqual(readList(JSON.stringify(list)), { ok: true, value: { version: '1.0.0', files: ['/', '/start.js'] } });
  const wrong = [undefined, null, 1, 'x', true, {}, [], [null], [1], ['x']];
  const spoiled = Object.entries({ form: [1], version: ['x'], files: [[]] }).flatMap(([field, allowed]) => wrong.filter((one) => !allowed.some((is) => JSON.stringify(is) === JSON.stringify(one))).map((one) => ({ ...list, [field]: one })));
  for (const bad of [...spoiled, { ...list, files: ['/', 1] }, { ...list, files: ['/', '@elsewhere.example/x'] }, { ...list, files: ['/', '/'] }, ...wrong.slice(1)]) {
    assert.deepEqual(readList(JSON.stringify(bad)), { ok: false, refused: 'no-list' }, JSON.stringify(bad));
  }
});
