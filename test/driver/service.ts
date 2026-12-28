import { spawn } from 'node:child_process';
import { createECDH, generateKeyPairSync } from 'node:crypto';
import { Agent, request } from 'node:https';
import { createServer, type AddressInfo } from 'node:net';
import type { TestContext } from 'node:test';
import { setTimeout } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { folderFor } from './folder.ts';
import { networkOf } from './network.ts';

const program = (name: string) => fileURLToPath(new URL(`../../src/programs/${name}.ts`, import.meta.url));
const HERE = '127.0.0.1';
const LOOKS_MS = 10;
/**
 * A port on which nobody listens. It lies below all that a system hands out by itself: one of those may be given to any call of another program before the service takes it.
 * Each process of the tests begins at a place of its own.
 */
let next = 20_000 + process.pid % 10_000;
async function freePort(): Promise<number> {
  for (;;) {
    const port = next;
    next += 1;
    const isFree = await new Promise<boolean>((resolve) => { const one = createServer().once('error', () => { resolve(false); }).listen(port, HERE, () => { one.close(() => { resolve(true); }); }); });
    if (isFree) return port;
  }
}

/** Lies before a program and lets a minute pass there, so that no test waits for what an answer is held. */
const AHEAD = 'const now = Date.now; const Real = Date; globalThis.Date = class extends Real { constructor(...of) { super(...of.length ? of : [now() + 60_000]); } static now() { return now() + 60_000; } };\n';

/** A port of this computer that another program has. */
export const taken = (t: TestContext) => new Promise<number>((resolve) => { const one = createServer().listen(0, HERE, () => resolve((one.address() as AddressInfo).port)); t.after(() => { one.close(); }); });

/** The key of a computer: its private half as the command keeps it, and the public one as the desk names it. */
export function computerKey() {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  return { file: privateKey.export({ format: 'pem', type: 'pkcs8' }) as string, public: publicKey.export({ format: 'der', type: 'spki' }).subarray(-65).toString('base64url') };
}

/** The key for the calls as a desk that has run before keeps it. */
export function callKey(): string {
  const made = createECDH('prime256v1');
  made.generateKeys();
  return JSON.stringify({ public: made.getPublicKey('base64url'), private: Buffer.from(made.getPrivateKey('hex').padStart(64, '0'), 'hex').toString('base64url') });
}

/** The private network of these programs, the server in it, and the address of the page there. */
export const NETWORK = 'hanna.example';
export const SERVER = `attic.${NETWORK}`;
export const ADDRESS = `https://${SERVER}:8443`;

/**
 * The shipped programs on an account of their own, with nothing of this one: another home, and no thread. The network's own program, which
 * has the certificate, stands in front of the port of the service.
 */
export async function shipped(t: TestContext) {
  const [home, port] = [await folderFor(t, { isRoomy: true }), await freePort()];
  const network = await networkOf({ [SERVER]: port });
  t.after(network.close);
  await home.put('certificate.pem', network.certificate);
  await home.put('ahead.mjs', AHEAD);
  const env = { PATH: process.env['PATH'], NODE_EXTRA_CA_CERTS: home.path('certificate.pem'), NODE_USE_ENV_PROXY: '1', HTTPS_PROXY: network.server };
  /** Starts one of them, and hears what it says until it ends or says this. `on`: the folder of another computer, which has a home of its own. */
  async function starts(name: string, words: readonly string[], { until, isLater = false, on = '' }: { until?: RegExp; isLater?: boolean; on?: string } = {}) {
    const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', ...isLater ? ['--import', home.path('ahead.mjs')] : [], program(name), ...words], { cwd: home.path(on), env: { ...env, HOME: home.path(on) }, stdio: ['ignore', 'pipe', 'pipe'] });
    let said = '';
    const ended = new Promise<number | null>((resolve) => { child.once('close', resolve); });
    const heard = new Promise<void>((resolve) => { for (const one of [child.stdout, child.stderr]) one.setEncoding('utf8').on('data', (part) => { said += part; if (until?.test(said)) resolve(); }); });
    t.after(() => { child.kill('SIGKILL'); });
    await Promise.race([heard, ended]);
    return { said: () => said, ended, ends: () => { child.kill('SIGTERM'); return ended; } };
  }
  /** Until one of them has written this into its file. */
  async function written(name: string, what: string) { while (!(await home.text(name))?.includes(what)) await setTimeout(LOOKS_MS); }
  const agent = new Agent({ ca: network.certificate, proxyEnv: { HTTPS_PROXY: network.server } });
  /** What a door says to somebody who brings nothing but these words. */
  const door = (path: string, body?: string, headers: Record<string, string> = {}) => new Promise<number | undefined>((resolve, reject) => {
    request(`${ADDRESS}${path}`, { agent, headers, method: body === undefined ? 'GET' : 'POST' }, (came) => { came.resume().once('end', () => resolve(came.statusCode)); }).once('error', reject).end(body);
  });
  return { home, port, door, starts, written, from: network.from };
}
