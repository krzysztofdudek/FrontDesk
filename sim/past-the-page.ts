import { doorsOf } from '../src/doors/http.ts';
import { keyFrom, keyWindow, pairFor, request, type Browser, type OpenHouse } from './house.ts';
import { ring } from './things/key-window.ts';
import { answerText, canonical, deskText, endText, joiningText, momentOf, openingText, vouchText } from '../src/shared/both/signed.js';

/** What somebody hands in who does not use the page: signed as the page would sign it, or not at all. */
export const meIn = (page: Browser) => page.memory.get('me') as { person: string; key: string };
export const moment = (at: OpenHouse, seconds = 0) => momentOf(Date.parse(at.clock.now()) + seconds * 1000);
export const deviceOf = async (name: string) => (await keyFrom(await pairFor(name))).public;
export const waiting = (page: Browser, item: string) => { const { now: _, ...question } = page.state.given.waits.find((one: { item: string }) => one.item === item); return question; };
/** What a finger signs, handed in past the page. */
export const byFinger = async (at: OpenHouse, page: Browser, text: object) => ({ ...(await page.window.signWithFinger(canonical(text), { site: at.site, keys: [] })).signed!, session: null });
/** A session that this key opened, and what it signs. */
export async function sessionOf(at: OpenHouse, page: Browser) {
  const key = await keyFrom(await pairFor('a session'));
  const opened = { public: key.public, from: moment(at), until: moment(at, 7200) };
  const under = await byFinger(at, page, openingText({ ...meIn(page), session: key.public, ...opened }));
  return async (text: object) => ({ text, signed: { ...under, session: { ...opened, signature: await key.signatureOf(canonical(text)) } } });
}
export const answerTo = (at: OpenHouse, page: Browser, item: string, more = {}) => answerText({ ...meIn(page), desk: 'attic', area: 'Home', item, kind: 'decision', print: waiting(page, item).print, pick: 1, agreed: null, words: null, files: [], at: moment(at), ...more });
export const hand = async (page: Browser, what: object) => (await page.asks('hand-in', what))!.said;
export const answers = async (at: OpenHouse, page: Browser, id: string, text: object, item = '121') => hand(page, { do: 'answer', id, about: null, instead: null, question: waiting(page, item), proof: { text, signed: await byFinger(at, page, text) } });
/** Hands something in at an open door, as a device that nobody has to know. */
export const knocks = async (at: OpenHouse, door: string, what: unknown, by: string | null, now = at.clock.now()) => (await at.ask(`${at.page}/${door}`, await request(door, what, now, by === null ? undefined : await pairFor(by))))!.status;
/** A key that somebody makes on this page for their device. */
export async function madeOn(at: OpenHouse, name: string, { device = '', from = moment(at) } = {}) {
  const own = device || await deviceOf(name);
  const { made } = await keyWindow(ring(name, 'none'), at.page).makeKey(joiningText({ device: own, at: from }), { site: at.site, keys: [] });
  return { device: own, kind: 'phone', at: from, made: made! };
}
export const waitsForDevice = (page: Browser) => hand(page, { do: 'wait-for-device' });

/** Hanna with two devices that have a key of their own each. */
export async function twoKeys(at: OpenHouse) {
  const old = ring('her old laptop');
  await at.own.lets('Hanna Wilk', old, 'computer');
  at.own.writePeopleDown();
  await at.own.start();
  return { at, phone: await at.browser('Hanna Wilk'), laptop: await at.browser('Hanna Wilk', 'computer', { keys: old }) };
}
export async function removes(at: OpenHouse, by: Browser, key: string) {
  const text = endText({ person: 'Hanna Wilk', key, by: meIn(by).key, at: moment(at) });
  const said = await hand(by, { do: 'end-key', end: { ...text, signed: await byFinger(at, by, text) } });
  if (said.done !== null) throw new Error(`the key was not removed: ${said.refused}`);
}

type Takes = ReturnType<typeof doorsOf>;
/** One request as it comes over the network, part by part. `read` says how many parts were taken in, and `ends` how it ended: with a status, or `isCut`, its connection taken away. */
export function sends(takes: Takes, { method = 'POST', address, headers = {}, parts = [] }: { method?: string; address: string; headers?: Record<string, string>; parts?: Iterable<Uint8Array | Promise<Uint8Array>> }) {
  const cut = Promise.withResolvers<never>();
  cut.promise.catch(() => {});
  const one = { read: 0, status: null as number | null, isCut: false, body: new Uint8Array(), headers: [] as readonly string[], ends: Promise.resolve() };
  async function* body() { for (const part of parts) { const came = await Promise.race([part, cut.promise]); one.read += 1; yield came; } }
  one.ends = takes(Object.assign(body(), { method, url: address, headers }), {
    destroy() { one.isCut = true; cut.reject(new Error('cut off')); return undefined as never; },
    writeHead(status: number, headers: readonly string[]) { [one.status, one.headers] = [status, headers]; },
    end(said?: Uint8Array) { one.body = new Uint8Array(said ?? []); },
  });
  return one;
}
/** The doors of this house, as the network reaches them. */
export const overTheNetwork = (at: OpenHouse, allows?: Parameters<typeof doorsOf>[2]) => doorsOf({ desk: at.own.desk, page: { at: () => null } }, (error) => { at.own.failed.push(error); }, allows);
