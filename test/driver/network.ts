import { createServer, request, type IncomingMessage, type ServerResponse } from 'node:http';
import { createServer as createSecure } from 'node:https';
import type { AddressInfo, Socket } from 'node:net';
import { certificateOf } from './certificate.ts';

const HERE = '127.0.0.1';
/** What belongs to one connection and to no request that goes on. */
const OF_THE_WAY = ['connection', 'keep-alive', 'transfer-encoding', 'proxy-connection'];

/**
 * An invented network for one browser. Its pages have addresses of their own, with a certificate, and behind each stands a port of this
 * computer, as behind the network's own program. Nothing else can be reached from it.
 */
export async function networkOf(ports: Readonly<Record<string, number>>) {
  const names = Object.keys(ports);
  /** Files that do not come, by their address. */
  const gone = new Set<string>();
  /** Every address that was asked for, those that nobody has too. */
  const asked: string[] = [];
  const sockets = new Set<Socket>();
  /** The address of the device as which the next calls come, which the server in front of a program writes at the end of what came with them. */
  const from: { address: string | null } = { address: null };
  function passOn(heard: IncomingMessage, reply: ServerResponse) {
    const name = heard.headers.host?.split(':')[0] ?? '';
    asked.push(`https://${name}${heard.url}`);
    const port = ports[name];
    if (port === undefined || gone.has(heard.url ?? '')) { heard.socket.destroy(); return; }
    const on = request({ host: HERE, port, method: heard.method, path: heard.url, headers: { ...heard.headers, host: heard.headers.host, ...from.address === null ? {} : { 'x-forwarded-for': from.address } } }, (came) => {
      reply.writeHead(came.statusCode ?? 500, Object.fromEntries(Object.entries(came.headers).filter(([one]) => !OF_THE_WAY.includes(one))));
      came.pipe(reply);
    });
    on.on('error', () => reply.destroy());
    heard.pipe(on);
  }
  const certificate = certificateOf('invented network', { names, by: 'p256' });
  const secure = createSecure(certificate, passOn);
  const way = createServer((heard, reply) => { asked.push(heard.url ?? ''); reply.destroy(); });
  way.on('connect', (heard: IncomingMessage, socket: Socket) => {
    sockets.add(socket);
    socket.on('error', () => socket.destroy()).once('close', () => sockets.delete(socket));
    if (ports[heard.url?.split(':')[0] ?? ''] === undefined) { asked.push(heard.url ?? ''); socket.destroy(); return; }
    socket.write('HTTP/1.1 200 Connected\r\n\r\n');
    secure.emit('connection', socket);
  });
  await new Promise<void>((resolve) => { way.listen(0, HERE, resolve); });
  return {
    server: `http://${HERE}:${(way.address() as AddressInfo).port}`, certificate: certificate.cert, gone, asked, from,
    async close() { for (const one of sockets) one.destroy(); await new Promise<void>((resolve) => { way.close(() => resolve()); }); },
  };
}
