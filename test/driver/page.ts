import type { IncomingMessage, ServerResponse } from 'node:http';
import { createServer } from 'node:https';
import type { AddressInfo } from 'node:net';
import type { TestContext } from 'node:test';
import { setDefaultCACertificates } from 'node:tls';
import { certificateOf } from './certificate.ts';

const [trusted, stranger] = [certificateOf('trusted'), certificateOf('stranger')];
setDefaultCACertificates([trusted.cert]);

/** A small server on this computer, on a port that the system chooses, gone after the test. This process trusts it, unless the test asks for a stranger. */
export async function serverFor(t: TestContext, answer: (request: IncomingMessage, response: ServerResponse) => void, { known = true } = {}) {
  const server = createServer(known ? trusted : stranger, answer);
  await new Promise<void>((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  const close = () => new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); });
  t.after(close);
  return { page: `https://127.0.0.1:${(server.address() as AddressInfo).port}`, close };
}
