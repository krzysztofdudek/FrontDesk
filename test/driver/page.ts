import http, { Agent, createServer as createPlain, globalAgent, type IncomingMessage, type ServerResponse } from 'node:http';
import { createServer } from 'node:https';
import type { AddressInfo } from 'node:net';
import type { TestContext } from 'node:test';
import { setDefaultCACertificates } from 'node:tls';
import { certificateOf } from './certificate.ts';

const [trusted, stranger] = [certificateOf('trusted'), certificateOf('stranger')];
/** Whoever reaches such a server from another program has to trust this one. */
export const CERTIFICATE = trusted.cert;
setDefaultCACertificates([trusted.cert]);

/** A small server on this computer, on a port that the system chooses, gone after the test. This process trusts it, unless the test asks for a stranger. */
export async function serverFor(t: TestContext, answer: (request: IncomingMessage, response: ServerResponse) => void, { known = true } = {}) {
  const server = createServer(known ? trusted : stranger, answer);
  await new Promise<void>((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  const close = () => new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); });
  t.after(close);
  return { page: `https://127.0.0.1:${(server.address() as AddressInfo).port}`, close };
}

/** A server without a certificate on this computer, at one of its two addresses for itself, gone after the test. It writes down who was asked for. */
export async function plainFor(t: TestContext, answer: (request: IncomingMessage, response: ServerResponse) => void, { at = '127.0.0.1', port = 0 } = {}) {
  const asked: string[] = [];
  const server = createPlain((request, response) => { asked.push(`${request.headers.host}${request.url}`); answer(request, response); });
  server.on('connect', (request, socket) => { asked.push(request.url ?? ''); socket.destroy(); });
  await new Promise<void>((resolve, reject) => { server.once('error', reject).listen(port, at, resolve); });
  const close = () => new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); });
  t.after(close);
  return { port: (server.address() as AddressInfo).port, asked, close };
}
/** Until the test ends every call of this process that asks nobody goes to this port first, as where the surroundings name a proxy. */
export function proxied(t: TestContext, port: number) {
  const before = globalAgent;
  setGlobalAgent(new Agent({ proxyEnv: { HTTP_PROXY: `http://127.0.0.1:${port}` } }));
  t.after(() => { setGlobalAgent(before); });
}
const setGlobalAgent = (one: Agent) => { http.globalAgent = one; };
